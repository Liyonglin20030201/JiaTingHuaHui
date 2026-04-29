const { validationResult } = require('express-validator');
const pool = require('../config/database');

const getTypeName = (type) => {
  const types = {
    balcony: '阳台',
    living_room: '客厅',
    bedroom: '卧室',
    study: '书房',
    kitchen: '厨房',
    bathroom: '卫生间',
    other: '其他'
  };
  return types[type] || type;
};

const getLightConditionName = (condition) => {
  const conditions = {
    full_sun: '全日照',
    partial_sun: '半日照',
    partial_shade: '半阴',
    full_shade: '全阴'
  };
  return conditions[condition] || condition;
};

const getDirectionName = (direction) => {
  const directions = {
    east: '东向',
    south: '南向',
    west: '西向',
    north: '北向',
    none: '无'
  };
  return directions[direction] || direction;
};

const getAllLocations = async (req, res) => {
  try {
    const [locations] = await pool.execute(`
      SELECT l.*, 
             (SELECT COUNT(*) FROM flowers f WHERE f.location_id = l.id) as flower_count
      FROM locations l 
      WHERE l.user_id = ?
      ORDER BY l.created_at DESC
    `, [req.user.id]);

    const result = locations.map(loc => ({
      ...loc,
      type_name: getTypeName(loc.type),
      light_condition_name: getLightConditionName(loc.light_condition),
      window_direction_name: getDirectionName(loc.window_direction)
    }));

    res.json(result);
  } catch (error) {
    console.error('获取位置列表错误:', error);
    res.status(500).json({ message: '获取位置列表失败', error: error.message });
  }
};

const getLocationById = async (req, res) => {
  try {
    const [locations] = await pool.execute(`
      SELECT l.*, 
             (SELECT COUNT(*) FROM flowers f WHERE f.location_id = l.id) as flower_count
      FROM locations l 
      WHERE l.id = ? AND l.user_id = ?
    `, [req.params.id, req.user.id]);

    if (locations.length === 0) {
      return res.status(404).json({ message: '位置不存在' });
    }

    const location = {
      ...locations[0],
      type_name: getTypeName(locations[0].type),
      light_condition_name: getLightConditionName(locations[0].light_condition),
      window_direction_name: getDirectionName(locations[0].window_direction)
    };

    const [flowers] = await pool.execute(`
      SELECT f.id, f.name, f.variety, f.photo, f.status, f.growth_habit
      FROM flowers f 
      WHERE f.location_id = ? AND f.user_id = ?
    `, [req.params.id, req.user.id]);

    const [sensorData] = await pool.execute(`
      SELECT AVG(temperature) as avg_temp, 
             AVG(humidity) as avg_humidity,
             COUNT(*) as record_count
      FROM sensor_data 
      WHERE location_id = ? AND user_id = ?
    `, [req.params.id, req.user.id]);

    res.json({
      ...location,
      flowers: flowers,
      environment_stats: sensorData[0]
    });
  } catch (error) {
    console.error('获取位置详情错误:', error);
    res.status(500).json({ message: '获取位置详情失败', error: error.message });
  }
};

const createLocation = async (req, res) => {
  try {
    const { name, type, light_condition, window_direction, description } = req.body;

    if (!name) {
      return res.status(400).json({ message: '请输入位置名称' });
    }

    const [result] = await pool.execute(`
      INSERT INTO locations (user_id, name, type, light_condition, window_direction, description)
      VALUES (?, ?, ?, ?, ?, ?)
    `, [
      req.user.id,
      name,
      type || 'other',
      light_condition || 'partial_sun',
      window_direction || 'none',
      description || null
    ]);

    res.json({ message: '位置已添加', id: result.insertId });
  } catch (error) {
    console.error('创建位置错误:', error);
    res.status(500).json({ message: '创建位置失败', error: error.message });
  }
};

const updateLocation = async (req, res) => {
  try {
    const { name, type, light_condition, window_direction, description } = req.body;

    const [locations] = await pool.execute(
      'SELECT * FROM locations WHERE id = ? AND user_id = ?',
      [req.params.id, req.user.id]
    );

    if (locations.length === 0) {
      return res.status(404).json({ message: '位置不存在' });
    }

    const updateFields = [];
    const updateValues = [];

    if (name) {
      updateFields.push('name = ?');
      updateValues.push(name);
    }
    if (type) {
      updateFields.push('type = ?');
      updateValues.push(type);
    }
    if (light_condition) {
      updateFields.push('light_condition = ?');
      updateValues.push(light_condition);
    }
    if (window_direction !== undefined) {
      updateFields.push('window_direction = ?');
      updateValues.push(window_direction);
    }
    if (description !== undefined) {
      updateFields.push('description = ?');
      updateValues.push(description);
    }

    if (updateFields.length === 0) {
      return res.status(400).json({ message: '没有需要更新的字段' });
    }

    updateValues.push(req.params.id, req.user.id);

    await pool.execute(
      `UPDATE locations SET ${updateFields.join(', ')} WHERE id = ? AND user_id = ?`,
      updateValues
    );

    res.json({ message: '更新成功' });
  } catch (error) {
    console.error('更新位置错误:', error);
    res.status(500).json({ message: '更新位置失败', error: error.message });
  }
};

const deleteLocation = async (req, res) => {
  try {
    const [locations] = await pool.execute(
      'SELECT * FROM locations WHERE id = ? AND user_id = ?',
      [req.params.id, req.user.id]
    );

    if (locations.length === 0) {
      return res.status(404).json({ message: '位置不存在' });
    }

    const [flowerCount] = await pool.execute(
      'SELECT COUNT(*) as count FROM flowers WHERE location_id = ?',
      [req.params.id]
    );

    if (flowerCount[0].count > 0) {
      return res.status(400).json({ 
        message: `该位置下还有 ${flowerCount[0].count} 盆花卉，请先移动或删除这些花卉` 
      });
    }

    await pool.execute(
      'DELETE FROM locations WHERE id = ? AND user_id = ?',
      [req.params.id, req.user.id]
    );

    res.json({ message: '删除成功' });
  } catch (error) {
    console.error('删除位置错误:', error);
    res.status(500).json({ message: '删除位置失败', error: error.message });
  }
};

const getMoveHistory = async (req, res) => {
  try {
    const { flower_id, location_id, limit = 100 } = req.query;

    let query = `
      SELECT mh.*, 
             f.name as flower_name,
             fl.photo as flower_photo
      FROM flower_move_history mh 
      LEFT JOIN flowers f ON mh.flower_id = f.id 
      LEFT JOIN flowers fl ON mh.flower_id = fl.id 
      WHERE mh.user_id = ?
    `;
    const params = [req.user.id];

    if (flower_id) {
      query += ' AND mh.flower_id = ?';
      params.push(flower_id);
    }
    if (location_id) {
      query += ' AND (mh.from_location_id = ? OR mh.to_location_id = ?)';
      params.push(location_id, location_id);
    }

    query += ' ORDER BY mh.move_date DESC LIMIT ?';
    params.push(parseInt(limit));

    const [history] = await pool.execute(query, params);

    res.json(history);
  } catch (error) {
    console.error('获取移动历史错误:', error);
    res.status(500).json({ message: '获取移动历史失败', error: error.message });
  }
};

const moveFlower = async (req, res) => {
  try {
    const { flower_id, to_location_id, reason, notes } = req.body;

    if (!flower_id || !to_location_id) {
      return res.status(400).json({ message: '请选择花卉和目标位置' });
    }

    const [flowers] = await pool.execute(`
      SELECT f.*, l.name as current_location_name 
      FROM flowers f 
      LEFT JOIN locations l ON f.location_id = l.id 
      WHERE f.id = ? AND f.user_id = ?
    `, [flower_id, req.user.id]);

    if (flowers.length === 0) {
      return res.status(404).json({ message: '花卉不存在' });
    }

    const [toLocations] = await pool.execute(
      'SELECT * FROM locations WHERE id = ? AND user_id = ?',
      [to_location_id, req.user.id]
    );

    if (toLocations.length === 0) {
      return res.status(404).json({ message: '目标位置不存在' });
    }

    if (flowers[0].location_id === parseInt(to_location_id)) {
      return res.status(400).json({ message: '花卉已在该位置' });
    }

    const [sensorData] = await pool.execute(`
      SELECT temperature as avg_temp, humidity as avg_humidity
      FROM sensor_data 
      WHERE user_id = ? 
      ORDER BY recorded_at DESC 
      LIMIT 1
    `, [req.user.id]);

    const fromLocationId = flowers[0].location_id;
    const fromLocationName = flowers[0].current_location_name || '未知位置';
    const toLocationName = toLocations[0].name;

    await pool.execute(`
      INSERT INTO flower_move_history 
      (user_id, flower_id, from_location_id, to_location_id, from_location_name, to_location_name, avg_temperature, avg_humidity, reason, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      req.user.id,
      flower_id,
      fromLocationId,
      to_location_id,
      fromLocationName,
      toLocationName,
      sensorData[0].avg_temp || null,
      sensorData[0].avg_humidity || null,
      reason || null,
      notes || null
    ]);

    await pool.execute(`
      UPDATE flowers SET location_id = ?, location = ? WHERE id = ? AND user_id = ?
    `, [to_location_id, toLocationName, flower_id, req.user.id]);

    res.json({ message: '移动成功' });
  } catch (error) {
    console.error('移动花卉错误:', error);
    res.status(500).json({ message: '移动花卉失败', error: error.message });
  }
};

const getLocationAnalysis = async (req, res) => {
  try {
    const [locations] = await pool.execute(`
      SELECT l.id, l.name, l.type, l.light_condition,
             COUNT(DISTINCT f.id) as flower_count,
             AVG(gl.plant_height) as avg_height,
             AVG(gl.leaf_count) as avg_leaf_count
      FROM locations l
      LEFT JOIN flowers f ON l.id = f.location_id AND f.user_id = l.user_id
      LEFT JOIN growth_logs gl ON f.id = gl.flower_id
      WHERE l.user_id = ?
      GROUP BY l.id, l.name, l.type, l.light_condition
    `, [req.user.id]);

    const [envStats] = await pool.execute(`
      SELECT l.id, l.name,
             AVG(sd.temperature) as avg_temp,
             AVG(sd.humidity) as avg_humidity,
             COUNT(sd.id) as sensor_record_count
      FROM locations l
      LEFT JOIN sensor_data sd ON l.id = sd.location_id
      WHERE l.user_id = ?
      GROUP BY l.id, l.name
    `, [req.user.id]);

    const [flowerStatus] = await pool.execute(`
      SELECT l.id, l.name, f.status, COUNT(*) as count
      FROM locations l
      LEFT JOIN flowers f ON l.id = f.location_id
      WHERE l.user_id = ?
      GROUP BY l.id, l.name, f.status
    `, [req.user.id]);

    const [moveHistory] = await pool.execute(`
      SELECT mh.*, f.name as flower_name, f.photo as flower_photo
      FROM flower_move_history mh
      LEFT JOIN flowers f ON mh.flower_id = f.id
      WHERE mh.user_id = ?
      ORDER BY mh.move_date DESC
    `, [req.user.id]);

    const movedFlowerIds = [...new Set(moveHistory.map(m => m.flower_id))];
    
    const moveGrowthAnalysis = [];
    for (const flowerId of movedFlowerIds) {
      const flowerMoves = moveHistory.filter(m => m.flower_id === flowerId);
      if (flowerMoves.length === 0) continue;
      
      const flowerMove = flowerMoves[0];
      
      const [beforeLogs] = await pool.execute(`
        SELECT gl.* FROM growth_logs gl
        WHERE gl.flower_id = ? AND gl.record_date <= DATE(?)
        ORDER BY gl.record_date DESC
        LIMIT 5
      `, [flowerId, flowerMove.move_date]);

      const [afterLogs] = await pool.execute(`
        SELECT gl.* FROM growth_logs gl
        WHERE gl.flower_id = ? AND gl.record_date >= DATE(?)
        ORDER BY gl.record_date ASC
        LIMIT 5
      `, [flowerId, flowerMove.move_date]);

      const beforeMetrics = {
        avg_height: beforeLogs.length > 0 ? 
          beforeLogs.reduce((sum, l) => sum + (l.plant_height || 0), 0) / beforeLogs.length : null,
        avg_leaf_count: beforeLogs.length > 0 ? 
          beforeLogs.reduce((sum, l) => sum + (l.leaf_count || 0), 0) / beforeLogs.length : null,
        avg_bud_count: beforeLogs.length > 0 ? 
          beforeLogs.reduce((sum, l) => sum + (l.bud_count || 0), 0) / beforeLogs.length : null,
        sample_count: beforeLogs.length
      };

      const afterMetrics = {
        avg_height: afterLogs.length > 0 ? 
          afterLogs.reduce((sum, l) => sum + (l.plant_height || 0), 0) / afterLogs.length : null,
        avg_leaf_count: afterLogs.length > 0 ? 
          afterLogs.reduce((sum, l) => sum + (l.leaf_count || 0), 0) / afterLogs.length : null,
        avg_bud_count: afterLogs.length > 0 ? 
          afterLogs.reduce((sum, l) => sum + (l.bud_count || 0), 0) / afterLogs.length : null,
        sample_count: afterLogs.length
      };

      const heightChange = beforeMetrics.avg_height !== null && afterMetrics.avg_height !== null ?
        afterMetrics.avg_height - beforeMetrics.avg_height : null;
      const leafChange = beforeMetrics.avg_leaf_count !== null && afterMetrics.avg_leaf_count !== null ?
        afterMetrics.avg_leaf_count - beforeMetrics.avg_leaf_count : null;

      moveGrowthAnalysis.push({
        flower_id: flowerId,
        flower_name: flowerMove.flower_name,
        flower_photo: flowerMove.flower_photo,
        move_date: flowerMove.move_date,
        from_location_id: flowerMove.from_location_id,
        from_location_name: flowerMove.from_location_name,
        to_location_id: flowerMove.to_location_id,
        to_location_name: flowerMove.to_location_name,
        move_temperature: flowerMove.avg_temperature,
        move_humidity: flowerMove.avg_humidity,
        before_metrics: beforeMetrics,
        after_metrics: afterMetrics,
        height_change: heightChange,
        leaf_change: leafChange
      });
    }

    const [allGrowthLogs] = await pool.execute(`
      SELECT gl.*, f.name as flower_name, l.name as location_name, l.id as location_id
      FROM growth_logs gl
      LEFT JOIN flowers f ON gl.flower_id = f.id
      LEFT JOIN locations l ON f.location_id = l.id
      WHERE gl.user_id = ?
      ORDER BY gl.record_date ASC
    `, [req.user.id]);

    const analysis = locations.map(loc => {
      const env = envStats.find(e => e.id === loc.id) || {};
      const statuses = flowerStatus.filter(s => s.id === loc.id);
      
      return {
        ...loc,
        type_name: getTypeName(loc.type),
        light_condition_name: getLightConditionName(loc.light_condition),
        environment: {
          avg_temp: env.avg_temp,
          avg_humidity: env.avg_humidity,
          sensor_record_count: env.sensor_record_count || 0
        },
        growth_metrics: {
          avg_height: loc.avg_height,
          avg_leaf_count: loc.avg_leaf_count
        },
        status_distribution: statuses.map(s => ({
          status: s.status,
          count: s.count
        }))
      };
    });

    const comparison = {
      locations: analysis,
      summary: {
        total_locations: locations.length,
        total_flowers: locations.reduce((sum, l) => sum + (l.flower_count || 0), 0),
        avg_temp_all: envStats.length > 0 ? 
          envStats.reduce((sum, e) => sum + (e.avg_temp || 0), 0) / envStats.length : null,
        avg_humidity_all: envStats.length > 0 ?
          envStats.reduce((sum, e) => sum + (e.avg_humidity || 0), 0) / envStats.length : null
      },
      move_growth_analysis: moveGrowthAnalysis,
      all_growth_logs: allGrowthLogs
    };

    res.json(comparison);
  } catch (error) {
    console.error('获取位置分析错误:', error);
    res.status(500).json({ message: '获取位置分析失败', error: error.message });
  }
};

module.exports = {
  getAllLocations,
  getLocationById,
  createLocation,
  updateLocation,
  deleteLocation,
  getMoveHistory,
  moveFlower,
  getLocationAnalysis
};
