const { validationResult } = require('express-validator');
const pool = require('../config/database');
const path = require('path');
const fs = require('fs');

const getAllFlowers = async (req, res) => {
  try {
    const [flowers] = await pool.execute(
      'SELECT * FROM flowers WHERE user_id = ? ORDER BY created_at DESC',
      [req.user.id]
    );

    res.json(flowers);
  } catch (error) {
    console.error('获取花卉列表错误:', error);
    res.status(500).json({ message: '获取花卉列表失败', error: error.message });
  }
};

const getFlowerById = async (req, res) => {
  try {
    const [flowers] = await pool.execute(
      'SELECT * FROM flowers WHERE id = ? AND user_id = ?',
      [req.params.id, req.user.id]
    );

    if (flowers.length === 0) {
      return res.status(404).json({ message: '花卉不存在' });
    }

    res.json(flowers[0]);
  } catch (error) {
    console.error('获取花卉信息错误:', error);
    res.status(500).json({ message: '获取花卉信息失败', error: error.message });
  }
};

const createFlower = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { name, variety, growth_habit, purchase_date, location, notes } = req.body;
    let photo = null;

    if (req.file) {
      photo = `/uploads/${req.file.filename}`;
    }

    const [result] = await pool.execute(
      `INSERT INTO flowers (user_id, name, variety, photo, growth_habit, purchase_date, location, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [req.user.id, name, variety, photo, growth_habit, purchase_date, location, notes]
    );

    res.status(201).json({
      message: '花卉创建成功',
      flower: {
        id: result.insertId,
        name,
        variety,
        photo,
        growth_habit,
        purchase_date,
        location,
        notes
      }
    });
  } catch (error) {
    console.error('创建花卉错误:', error);
    res.status(500).json({ message: '创建花卉失败', error: error.message });
  }
};

const updateFlower = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { name, variety, growth_habit, purchase_date, location, notes } = req.body;

    const [existingFlowers] = await pool.execute(
      'SELECT * FROM flowers WHERE id = ? AND user_id = ?',
      [req.params.id, req.user.id]
    );

    if (existingFlowers.length === 0) {
      return res.status(404).json({ message: '花卉不存在' });
    }

    let photo = existingFlowers[0].photo;

    if (req.file) {
      if (photo) {
        const oldPhotoPath = path.join(__dirname, '..', photo);
        if (fs.existsSync(oldPhotoPath)) {
          fs.unlinkSync(oldPhotoPath);
        }
      }
      photo = `/uploads/${req.file.filename}`;
    }

    await pool.execute(
      `UPDATE flowers 
       SET name = ?, variety = ?, photo = ?, growth_habit = ?, purchase_date = ?, location = ?, notes = ?
       WHERE id = ? AND user_id = ?`,
      [name, variety, photo, growth_habit, purchase_date, location, notes, req.params.id, req.user.id]
    );

    const [updatedFlowers] = await pool.execute(
      'SELECT * FROM flowers WHERE id = ?',
      [req.params.id]
    );

    res.json({
      message: '花卉更新成功',
      flower: updatedFlowers[0]
    });
  } catch (error) {
    console.error('更新花卉错误:', error);
    res.status(500).json({ message: '更新花卉失败', error: error.message });
  }
};

const deleteFlower = async (req, res) => {
  try {
    const [flowers] = await pool.execute(
      'SELECT * FROM flowers WHERE id = ? AND user_id = ?',
      [req.params.id, req.user.id]
    );

    if (flowers.length === 0) {
      return res.status(404).json({ message: '花卉不存在' });
    }

    const flower = flowers[0];

    if (flower.photo) {
      const photoPath = path.join(__dirname, '..', flower.photo);
      if (fs.existsSync(photoPath)) {
        fs.unlinkSync(photoPath);
      }
    }

    await pool.execute('DELETE FROM flowers WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);

    res.json({ message: '花卉删除成功' });
  } catch (error) {
    console.error('删除花卉错误:', error);
    res.status(500).json({ message: '删除花卉失败', error: error.message });
  }
};

module.exports = {
  getAllFlowers,
  getFlowerById,
  createFlower,
  updateFlower,
  deleteFlower
};
