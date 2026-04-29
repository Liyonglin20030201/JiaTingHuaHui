const { validationResult } = require('express-validator');
const pool = require('../config/database');
const baiduAIService = require('../services/baiduAIService');
const path = require('path');
const fs = require('fs');

const getAllRecords = async (req, res) => {
  try {
    const { status, flower_id } = req.query;
    let query = `
      SELECT pd.*, f.name as flower_name 
      FROM pest_diseases pd 
      LEFT JOIN flowers f ON pd.flower_id = f.id 
      WHERE pd.user_id = ?
    `;
    const params = [req.user.id];

    if (status) {
      query += ' AND pd.status = ?';
      params.push(status);
    }
    if (flower_id) {
      query += ' AND pd.flower_id = ?';
      params.push(flower_id);
    }

    query += ' ORDER BY pd.identified_at DESC';

    const [records] = await pool.execute(query, params);
    res.json(records);
  } catch (error) {
    console.error('获取病虫害记录错误:', error);
    res.status(500).json({ message: '获取记录失败', error: error.message });
  }
};

const getRecordById = async (req, res) => {
  try {
    const [records] = await pool.execute(`
      SELECT pd.*, f.name as flower_name 
      FROM pest_diseases pd 
      LEFT JOIN flowers f ON pd.flower_id = f.id 
      WHERE pd.id = ? AND pd.user_id = ?
    `, [req.params.id, req.user.id]);

    if (records.length === 0) {
      return res.status(404).json({ message: '记录不存在' });
    }

    res.json(records[0]);
  } catch (error) {
    console.error('获取病虫害记录详情错误:', error);
    res.status(500).json({ message: '获取记录失败', error: error.message });
  }
};

const identify = async (req, res) => {
  try {
    const { flower_id } = req.body;

    if (!req.file) {
      return res.status(400).json({ message: '请上传图片' });
    }

    const imagePath = path.join(__dirname, '..', req.file.path);
    const imageBuffer = fs.readFileSync(imagePath);
    const imageBase64 = imageBuffer.toString('base64');

    const result = await baiduAIService.identifyPestDisease(imageBase64);

    if (!result.success) {
      if (fs.existsSync(imagePath)) {
        fs.unlinkSync(imagePath);
      }
      return res.status(400).json({ 
        message: result.error || '识别失败，请重试',
        success: false
      });
    }

    const photoPath = `/uploads/${req.file.filename}`;

    const [dbResult] = await pool.execute(
      `INSERT INTO pest_diseases 
       (user_id, flower_id, photo, detected_type, confidence, severity, symptoms, prevention_methods, treatment_methods, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        req.user.id,
        flower_id || null,
        photoPath,
        result.detected_type,
        result.confidence,
        result.severity,
        result.symptoms,
        result.prevention_methods,
        result.treatment_methods,
        'identified'
      ]
    );

    res.json({
      message: '识别成功',
      record_id: dbResult.insertId,
      success: true,
      result: {
        ...result,
        photo: photoPath
      }
    });
  } catch (error) {
    console.error('病虫害识别错误:', error);
    if (req.file) {
      const imagePath = path.join(__dirname, '..', req.file.path);
      if (fs.existsSync(imagePath)) {
        fs.unlinkSync(imagePath);
      }
    }
    res.status(500).json({ message: '识别失败', error: error.message });
  }
};

const updateRecord = async (req, res) => {
  try {
    const { status, severity, notes, treated_at, recovered_at } = req.body;

    const [records] = await pool.execute(
      'SELECT * FROM pest_diseases WHERE id = ? AND user_id = ?',
      [req.params.id, req.user.id]
    );

    if (records.length === 0) {
      return res.status(404).json({ message: '记录不存在' });
    }

    const updateFields = [];
    const updateValues = [];

    if (status) {
      updateFields.push('status = ?');
      updateValues.push(status);
    }
    if (severity) {
      updateFields.push('severity = ?');
      updateValues.push(severity);
    }
    if (notes !== undefined) {
      updateFields.push('notes = ?');
      updateValues.push(notes);
    }
    if (treated_at) {
      updateFields.push('treated_at = ?');
      updateValues.push(treated_at);
    }
    if (recovered_at) {
      updateFields.push('recovered_at = ?');
      updateValues.push(recovered_at);
    }

    if (updateFields.length === 0) {
      return res.status(400).json({ message: '没有需要更新的字段' });
    }

    updateValues.push(req.params.id, req.user.id);

    await pool.execute(
      `UPDATE pest_diseases SET ${updateFields.join(', ')} WHERE id = ? AND user_id = ?`,
      updateValues
    );

    const [updatedRecords] = await pool.execute(
      'SELECT * FROM pest_diseases WHERE id = ?',
      [req.params.id]
    );

    res.json({
      message: '更新成功',
      record: updatedRecords[0]
    });
  } catch (error) {
    console.error('更新病虫害记录错误:', error);
    res.status(500).json({ message: '更新失败', error: error.message });
  }
};

const deleteRecord = async (req, res) => {
  try {
    const [records] = await pool.execute(
      'SELECT * FROM pest_diseases WHERE id = ? AND user_id = ?',
      [req.params.id, req.user.id]
    );

    if (records.length === 0) {
      return res.status(404).json({ message: '记录不存在' });
    }

    const record = records[0];

    if (record.photo) {
      const photoPath = path.join(__dirname, '..', record.photo);
      if (fs.existsSync(photoPath)) {
        fs.unlinkSync(photoPath);
      }
    }

    await pool.execute(
      'DELETE FROM pest_diseases WHERE id = ? AND user_id = ?',
      [req.params.id, req.user.id]
    );

    res.json({ message: '删除成功' });
  } catch (error) {
    console.error('删除病虫害记录错误:', error);
    res.status(500).json({ message: '删除失败', error: error.message });
  }
};

const getStatistics = async (req, res) => {
  try {
    const [byStatus] = await pool.execute(`
      SELECT status, COUNT(*) as count 
      FROM pest_diseases 
      WHERE user_id = ? 
      GROUP BY status
    `, [req.user.id]);

    const [byType] = await pool.execute(`
      SELECT detected_type, COUNT(*) as count 
      FROM pest_diseases 
      WHERE user_id = ? 
      GROUP BY detected_type
      ORDER BY count DESC
      LIMIT 10
    `, [req.user.id]);

    const [thisMonth] = await pool.execute(`
      SELECT COUNT(*) as count 
      FROM pest_diseases 
      WHERE user_id = ? 
        AND YEAR(identified_at) = YEAR(CURDATE())
        AND MONTH(identified_at) = MONTH(CURDATE())
    `, [req.user.id]);

    res.json({
      by_status: byStatus,
      by_type: byType,
      this_month_count: thisMonth[0].count
    });
  } catch (error) {
    console.error('获取病虫害统计错误:', error);
    res.status(500).json({ message: '获取统计失败', error: error.message });
  }
};

module.exports = {
  getAllRecords,
  getRecordById,
  identify,
  updateRecord,
  deleteRecord,
  getStatistics
};
