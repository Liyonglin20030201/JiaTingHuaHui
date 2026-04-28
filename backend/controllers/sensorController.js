const { validationResult } = require('express-validator');
const pool = require('../config/database');

const getLatestData = async (req, res) => {
  try {
    const [data] = await pool.execute(
      `SELECT * FROM sensor_data 
       WHERE user_id = ? 
       ORDER BY recorded_at DESC 
       LIMIT 1`,
      [req.user.id]
    );

    if (data.length === 0) {
      return res.json(null);
    }

    res.json(data[0]);
  } catch (error) {
    console.error('获取最新传感器数据错误:', error);
    res.status(500).json({ message: '获取传感器数据失败', error: error.message });
  }
};

const getHistoryData = async (req, res) => {
  try {
    const { start_date, end_date, limit = 100 } = req.query;
    let query = `
      SELECT * FROM sensor_data 
      WHERE user_id = ?
    `;
    const params = [req.user.id];

    if (start_date) {
      query += ' AND recorded_at >= ?';
      params.push(start_date);
    }
    if (end_date) {
      query += ' AND recorded_at <= ?';
      params.push(end_date);
    }

    query += ' ORDER BY recorded_at DESC LIMIT ?';
    params.push(parseInt(limit));

    const [data] = await pool.execute(query, params);
    res.json(data.reverse());
  } catch (error) {
    console.error('获取传感器历史数据错误:', error);
    res.status(500).json({ message: '获取历史数据失败', error: error.message });
  }
};

const addSensorData = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { temperature, humidity } = req.body;

    const [result] = await pool.execute(
      'INSERT INTO sensor_data (user_id, temperature, humidity) VALUES (?, ?, ?)',
      [req.user.id, temperature, humidity]
    );

    res.status(201).json({
      message: '传感器数据添加成功',
      data: {
        id: result.insertId,
        temperature,
        humidity,
        recorded_at: new Date()
      }
    });
  } catch (error) {
    console.error('添加传感器数据错误:', error);
    res.status(500).json({ message: '添加传感器数据失败', error: error.message });
  }
};

const generateMockData = async (req, res) => {
  try {
    const { days = 7 } = req.query;
    const mockData = [];
    const now = new Date();

    for (let i = days * 24; i >= 0; i--) {
      const time = new Date(now.getTime() - i * 60 * 60 * 1000);
      const temperature = (18 + Math.random() * 10).toFixed(2);
      const humidity = (40 + Math.random() * 40).toFixed(2);

      mockData.push({
        user_id: req.user.id,
        temperature,
        humidity,
        recorded_at: time
      });
    }

    const placeholders = mockData.map(() => '(?, ?, ?, ?)').join(',');
    const values = mockData.flatMap(d => [d.user_id, d.temperature, d.humidity, d.recorded_at]);

    await pool.execute(
      `INSERT INTO sensor_data (user_id, temperature, humidity, recorded_at) VALUES ${placeholders}`,
      values
    );

    res.json({
      message: `成功生成 ${mockData.length} 条模拟数据`,
      count: mockData.length
    });
  } catch (error) {
    console.error('生成模拟数据错误:', error);
    res.status(500).json({ message: '生成模拟数据失败', error: error.message });
  }
};

module.exports = {
  getLatestData,
  getHistoryData,
  addSensorData,
  generateMockData
};
