const { validationResult } = require('express-validator');
const pool = require('../config/database');
const path = require('path');
const fs = require('fs');

const getAllLogs = async (req, res) => {
  try {
    const { flower_id, start_date, end_date, limit = 100 } = req.query;
    let query = `
      SELECT gl.*, f.name as flower_name 
      FROM growth_logs gl 
      LEFT JOIN flowers f ON gl.flower_id = f.id 
      WHERE gl.user_id = ?
    `;
    const params = [req.user.id];

    if (flower_id) {
      query += ' AND gl.flower_id = ?';
      params.push(flower_id);
    }
    if (start_date) {
      query += ' AND gl.record_date >= ?';
      params.push(start_date);
    }
    if (end_date) {
      query += ' AND gl.record_date <= ?';
      params.push(end_date);
    }

    query += ' ORDER BY gl.record_date DESC LIMIT ?';
    params.push(parseInt(limit));

    const [logs] = await pool.execute(query, params);
    res.json(logs);
  } catch (error) {
    console.error('获取生长日志错误:', error);
    res.status(500).json({ message: '获取日志失败', error: error.message });
  }
};

const getLogById = async (req, res) => {
  try {
    const [logs] = await pool.execute(`
      SELECT gl.*, f.name as flower_name 
      FROM growth_logs gl 
      LEFT JOIN flowers f ON gl.flower_id = f.id 
      WHERE gl.id = ? AND gl.user_id = ?
    `, [req.params.id, req.user.id]);

    if (logs.length === 0) {
      return res.status(404).json({ message: '记录不存在' });
    }

    res.json(logs[0]);
  } catch (error) {
    console.error('获取生长日志详情错误:', error);
    res.status(500).json({ message: '获取记录失败', error: error.message });
  }
};

const createLog = async (req, res) => {
  try {
    const { flower_id, record_date, plant_height, leaf_count, bud_count, flower_count, flowering_status, notes } = req.body;

    if (!flower_id) {
      return res.status(400).json({ message: '请选择花卉' });
    }

    let photoPath = null;
    if (req.file) {
      photoPath = `/uploads/${req.file.filename}`;
    }

    const [result] = await pool.execute(`
      INSERT INTO growth_logs 
      (user_id, flower_id, record_date, plant_height, leaf_count, bud_count, flower_count, flowering_status, photo, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      req.user.id,
      flower_id,
      record_date || new Date(),
      plant_height || null,
      leaf_count || null,
      bud_count || null,
      flower_count || null,
      flowering_status || 'not_budding',
      photoPath,
      notes || null
    ]);

    res.json({ message: '记录已添加', id: result.insertId });
  } catch (error) {
    console.error('创建生长日志错误:', error);
    res.status(500).json({ message: '创建失败', error: error.message });
  }
};

const updateLog = async (req, res) => {
  try {
    const { record_date, plant_height, leaf_count, bud_count, flower_count, flowering_status, notes } = req.body;

    const [logs] = await pool.execute(
      'SELECT * FROM growth_logs WHERE id = ? AND user_id = ?',
      [req.params.id, req.user.id]
    );

    if (logs.length === 0) {
      return res.status(404).json({ message: '记录不存在' });
    }

    const updateFields = [];
    const updateValues = [];

    if (record_date) {
      updateFields.push('record_date = ?');
      updateValues.push(record_date);
    }
    if (plant_height !== undefined) {
      updateFields.push('plant_height = ?');
      updateValues.push(plant_height);
    }
    if (leaf_count !== undefined) {
      updateFields.push('leaf_count = ?');
      updateValues.push(leaf_count);
    }
    if (bud_count !== undefined) {
      updateFields.push('bud_count = ?');
      updateValues.push(bud_count);
    }
    if (flower_count !== undefined) {
      updateFields.push('flower_count = ?');
      updateValues.push(flower_count);
    }
    if (flowering_status) {
      updateFields.push('flowering_status = ?');
      updateValues.push(flowering_status);
    }
    if (notes !== undefined) {
      updateFields.push('notes = ?');
      updateValues.push(notes);
    }

    if (req.file) {
      if (logs[0].photo) {
        const oldPath = path.join(__dirname, '..', logs[0].photo);
        if (fs.existsSync(oldPath)) {
          fs.unlinkSync(oldPath);
        }
      }
      updateFields.push('photo = ?');
      updateValues.push(`/uploads/${req.file.filename}`);
    }

    if (updateFields.length === 0) {
      return res.status(400).json({ message: '没有需要更新的字段' });
    }

    updateValues.push(req.params.id, req.user.id);

    await pool.execute(
      `UPDATE growth_logs SET ${updateFields.join(', ')} WHERE id = ? AND user_id = ?`,
      updateValues
    );

    const [updatedLogs] = await pool.execute(
      'SELECT * FROM growth_logs WHERE id = ?',
      [req.params.id]
    );

    res.json({ message: '更新成功', record: updatedLogs[0] });
  } catch (error) {
    console.error('更新生长日志错误:', error);
    res.status(500).json({ message: '更新失败', error: error.message });
  }
};

const deleteLog = async (req, res) => {
  try {
    const [logs] = await pool.execute(
      'SELECT * FROM growth_logs WHERE id = ? AND user_id = ?',
      [req.params.id, req.user.id]
    );

    if (logs.length === 0) {
      return res.status(404).json({ message: '记录不存在' });
    }

    const log = logs[0];

    if (log.photo) {
      const photoPath = path.join(__dirname, '..', log.photo);
      if (fs.existsSync(photoPath)) {
        fs.unlinkSync(photoPath);
      }
    }

    await pool.execute(
      'DELETE FROM growth_logs WHERE id = ? AND user_id = ?',
      [req.params.id, req.user.id]
    );

    res.json({ message: '删除成功' });
  } catch (error) {
    console.error('删除生长日志错误:', error);
    res.status(500).json({ message: '删除失败', error: error.message });
  }
};

const getTrendData = async (req, res) => {
  try {
    const { flower_id, start_date, end_date, metric } = req.query;
    
    if (!flower_id) {
      return res.status(400).json({ message: '请选择花卉' });
    }

    const [flowers] = await pool.execute(
      'SELECT * FROM flowers WHERE id = ? AND user_id = ?',
      [flower_id, req.user.id]
    );

    if (flowers.length === 0) {
      return res.status(404).json({ message: '花卉不存在' });
    }

    let query = `
      SELECT id, record_date, plant_height, leaf_count, bud_count, flower_count, flowering_status, photo, notes
      FROM growth_logs 
      WHERE user_id = ? AND flower_id = ?
    `;
    const params = [req.user.id, flower_id];

    if (start_date) {
      query += ' AND record_date >= ?';
      params.push(start_date);
    }
    if (end_date) {
      query += ' AND record_date <= ?';
      params.push(end_date);
    }

    query += ' ORDER BY record_date ASC';

    const [logs] = await pool.execute(query, params);

    const taskQuery = `
      SELECT id, task_type, scheduled_date, completed_at, status, description
      FROM tasks 
      WHERE user_id = ? AND flower_id = ? AND status = 'completed'
    `;
    const [tasks] = await pool.execute(taskQuery, [req.user.id, flower_id]);

    const metrics = ['plant_height', 'leaf_count', 'bud_count', 'flower_count'];
    const availableMetrics = metrics.filter(m => {
      return logs.some(log => log[m] !== null);
    });

    const chartData = {
      flower_info: flowers[0],
      logs: logs.map(log => ({
        id: log.id,
        record_date: log.record_date,
        plant_height: log.plant_height,
        leaf_count: log.leaf_count,
        bud_count: log.bud_count,
        flower_count: log.flower_count,
        flowering_status: log.flowering_status,
        photo: log.photo,
        notes: log.notes
      })),
      tasks: tasks.map(task => ({
        id: task.id,
        task_type: task.task_type,
        date: task.completed_at || task.scheduled_date,
        status: task.status,
        description: task.description
      })),
      available_metrics: availableMetrics,
      summary: {
        total_records: logs.length,
        first_record: logs.length > 0 ? logs[0].record_date : null,
        last_record: logs.length > 0 ? logs[logs.length - 1].record_date : null,
        avg_growth_rate: calculateGrowthRate(logs)
      }
    };

    res.json(chartData);
  } catch (error) {
    console.error('获取趋势数据错误:', error);
    res.status(500).json({ message: '获取数据失败', error: error.message });
  }
};

const calculateGrowthRate = (logs) => {
  if (logs.length < 2) return null;

  const heightLogs = logs.filter(l => l.plant_height !== null);
  if (heightLogs.length < 2) return null;

  const sorted = heightLogs.sort((a, b) => new Date(a.record_date) - new Date(b.record_date));
  const first = sorted[0];
  const last = sorted[sorted.length - 1];

  const days = Math.ceil((new Date(last.record_date) - new Date(first.record_date)) / (1000 * 60 * 60 * 24));
  if (days === 0) return 0;

  const growth = last.plant_height - first.plant_height;
  return parseFloat((growth / days * 7).toFixed(2));
};

const getSummary = async (req, res) => {
  try {
    const { flower_id } = req.query;

    let flowerCondition = '';
    const params = [req.user.id];

    if (flower_id) {
      flowerCondition = ' AND flower_id = ?';
      params.push(flower_id);
    }

    const [byStatus] = await pool.execute(`
      SELECT flowering_status, COUNT(*) as count 
      FROM growth_logs 
      WHERE user_id = ? ${flowerCondition}
      GROUP BY flowering_status
    `, params);

    const [latestLogs] = await pool.execute(`
      SELECT gl.*, f.name as flower_name 
      FROM growth_logs gl 
      LEFT JOIN flowers f ON gl.flower_id = f.id 
      WHERE gl.user_id = ? ${flowerCondition}
      ORDER BY gl.record_date DESC 
      LIMIT 5
    `, params);

    const [recordCount] = await pool.execute(`
      SELECT COUNT(*) as count 
      FROM growth_logs 
      WHERE user_id = ? ${flowerCondition}
    `, params);

    res.json({
      by_flowering_status: byStatus,
      latest_records: latestLogs,
      total_records: recordCount[0].count
    });
  } catch (error) {
    console.error('获取生长日志统计错误:', error);
    res.status(500).json({ message: '获取统计失败', error: error.message });
  }
};

module.exports = {
  getAllLogs,
  getLogById,
  createLog,
  updateLog,
  deleteLog,
  getTrendData,
  getSummary
};
