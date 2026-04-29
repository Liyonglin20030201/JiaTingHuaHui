const { validationResult } = require('express-validator');
const pool = require('../config/database');

const getMaterialName = (material) => {
  const materials = {
    ceramic: '陶瓷',
    plastic: '塑料',
    clay: '红陶',
    wood: '木质',
    metal: '金属',
    glass: '玻璃',
    other: '其他'
  };
  return materials[material] || material;
};

const getSizeTypeName = (sizeType) => {
  const sizes = {
    small: '小号',
    medium: '中号',
    large: '大号',
    extra_large: '特大号'
  };
  return sizes[sizeType] || sizeType;
};

const getAllPots = async (req, res) => {
  try {
    const { material, status } = req.query;

    let query = `
      SELECT p.*, 
             (SELECT COUNT(*) FROM flowers f WHERE f.pot_id = p.id) as flower_count,
             (SELECT f.name FROM flowers f WHERE f.pot_id = p.id LIMIT 1) as current_flower
      FROM pots p 
      WHERE p.user_id = ?
    `;
    const params = [req.user.id];

    if (material) {
      query += ' AND p.material = ?';
      params.push(material);
    }

    query += ' ORDER BY p.created_at DESC';

    const [pots] = await pool.execute(query, params);

    const result = pots.map(pot => ({
      ...pot,
      material_name: getMaterialName(pot.material),
      size_type_name: getSizeTypeName(pot.size_type),
      is_used: pot.flower_count > 0
    }));

    res.json(result);
  } catch (error) {
    console.error('获取花盆列表错误:', error);
    res.status(500).json({ message: '获取花盆列表失败', error: error.message });
  }
};

const getPotById = async (req, res) => {
  try {
    const [pots] = await pool.execute(`
      SELECT p.*, 
             (SELECT COUNT(*) FROM flowers f WHERE f.pot_id = p.id) as flower_count
      FROM pots p 
      WHERE p.id = ? AND p.user_id = ?
    `, [req.params.id, req.user.id]);

    if (pots.length === 0) {
      return res.status(404).json({ message: '花盆不存在' });
    }

    const pot = {
      ...pots[0],
      material_name: getMaterialName(pots[0].material),
      size_type_name: getSizeTypeName(pots[0].size_type)
    };

    const [flowers] = await pool.execute(`
      SELECT f.id, f.name, f.variety, f.photo, f.status
      FROM flowers f 
      WHERE f.pot_id = ? AND f.user_id = ?
    `, [req.params.id, req.user.id]);

    res.json({
      ...pot,
      flowers: flowers
    });
  } catch (error) {
    console.error('获取花盆详情错误:', error);
    res.status(500).json({ message: '获取花盆详情失败', error: error.message });
  }
};

const createPot = async (req, res) => {
  try {
    const { name, material, size_type, diameter, height, color, has_drainage, description } = req.body;

    const [result] = await pool.execute(`
      INSERT INTO pots (user_id, name, material, size_type, diameter, height, color, has_drainage, description)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      req.user.id,
      name || null,
      material || 'ceramic',
      size_type || 'medium',
      diameter || null,
      height || null,
      color || null,
      has_drainage !== undefined ? has_drainage : true,
      description || null
    ]);

    res.json({ message: '花盆已添加', id: result.insertId });
  } catch (error) {
    console.error('创建花盆错误:', error);
    res.status(500).json({ message: '创建花盆失败', error: error.message });
  }
};

const updatePot = async (req, res) => {
  try {
    const { name, material, size_type, diameter, height, color, has_drainage, description } = req.body;

    const [pots] = await pool.execute(
      'SELECT * FROM pots WHERE id = ? AND user_id = ?',
      [req.params.id, req.user.id]
    );

    if (pots.length === 0) {
      return res.status(404).json({ message: '花盆不存在' });
    }

    const updateFields = [];
    const updateValues = [];

    if (name !== undefined) {
      updateFields.push('name = ?');
      updateValues.push(name);
    }
    if (material) {
      updateFields.push('material = ?');
      updateValues.push(material);
    }
    if (size_type) {
      updateFields.push('size_type = ?');
      updateValues.push(size_type);
    }
    if (diameter !== undefined) {
      updateFields.push('diameter = ?');
      updateValues.push(diameter);
    }
    if (height !== undefined) {
      updateFields.push('height = ?');
      updateValues.push(height);
    }
    if (color !== undefined) {
      updateFields.push('color = ?');
      updateValues.push(color);
    }
    if (has_drainage !== undefined) {
      updateFields.push('has_drainage = ?');
      updateValues.push(has_drainage);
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
      `UPDATE pots SET ${updateFields.join(', ')} WHERE id = ? AND user_id = ?`,
      updateValues
    );

    res.json({ message: '更新成功' });
  } catch (error) {
    console.error('更新花盆错误:', error);
    res.status(500).json({ message: '更新花盆失败', error: error.message });
  }
};

const deletePot = async (req, res) => {
  try {
    const [pots] = await pool.execute(
      'SELECT * FROM pots WHERE id = ? AND user_id = ?',
      [req.params.id, req.user.id]
    );

    if (pots.length === 0) {
      return res.status(404).json({ message: '花盆不存在' });
    }

    const [flowerCount] = await pool.execute(
      'SELECT COUNT(*) as count FROM flowers WHERE pot_id = ?',
      [req.params.id]
    );

    if (flowerCount[0].count > 0) {
      return res.status(400).json({ 
        message: `该花盆正在被 ${flowerCount[0].count} 盆花卉使用，请先移出这些花卉` 
      });
    }

    await pool.execute(
      'DELETE FROM pots WHERE id = ? AND user_id = ?',
      [req.params.id, req.user.id]
    );

    res.json({ message: '删除成功' });
  } catch (error) {
    console.error('删除花盆错误:', error);
    res.status(500).json({ message: '删除花盆失败', error: error.message });
  }
};

const getPotStats = async (req, res) => {
  try {
    const [byMaterial] = await pool.execute(`
      SELECT material, COUNT(*) as count 
      FROM pots 
      WHERE user_id = ? 
      GROUP BY material
    `, [req.user.id]);

    const [bySize] = await pool.execute(`
      SELECT size_type, COUNT(*) as count 
      FROM pots 
      WHERE user_id = ? 
      GROUP BY size_type
    `, [req.user.id]);

    const [total] = await pool.execute(`
      SELECT COUNT(*) as total,
             COUNT(CASE WHEN p.flower_count > 0 THEN 1 END) as in_use,
             COUNT(CASE WHEN p.flower_count = 0 THEN 1 END) as available
      FROM (
        SELECT p.id, COUNT(f.id) as flower_count
        FROM pots p
        LEFT JOIN flowers f ON p.id = f.pot_id
        WHERE p.user_id = ?
        GROUP BY p.id
      ) p
    `, [req.user.id]);

    const [drainageStats] = await pool.execute(`
      SELECT has_drainage, COUNT(*) as count 
      FROM pots 
      WHERE user_id = ? 
      GROUP BY has_drainage
    `, [req.user.id]);

    res.json({
      by_material: byMaterial.map(m => ({ ...m, material_name: getMaterialName(m.material) })),
      by_size: bySize.map(s => ({ ...s, size_type_name: getSizeTypeName(s.size_type) })),
      total: total[0].total || 0,
      in_use: total[0].in_use || 0,
      available: total[0].available || 0,
      drainage_stats: drainageStats
    });
  } catch (error) {
    console.error('获取花盆统计错误:', error);
    res.status(500).json({ message: '获取花盆统计失败', error: error.message });
  }
};

module.exports = {
  getAllPots,
  getPotById,
  createPot,
  updatePot,
  deletePot,
  getPotStats
};
