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

    const { name, variety, growth_habit, purchase_date, location, location_id, pot_id, notes } = req.body;
    
    if (!pot_id) {
      return res.status(400).json({ message: '请选择花盆' });
    }

    const [existingPots] = await pool.execute(
      'SELECT * FROM pots WHERE id = ? AND user_id = ?',
      [pot_id, req.user.id]
    );

    if (existingPots.length === 0) {
      return res.status(400).json({ message: '花盆不存在' });
    }

    const [usedPots] = await pool.execute(
      'SELECT * FROM flowers WHERE pot_id = ? AND user_id = ?',
      [pot_id, req.user.id]
    );

    if (usedPots.length > 0) {
      return res.status(400).json({ message: '该花盆已被使用' });
    }

    let photo = null;

    if (req.file) {
      photo = `/uploads/${req.file.filename}`;
    }

    let locationName = location;
    if (location_id) {
      const [locations] = await pool.execute(
        'SELECT name FROM locations WHERE id = ? AND user_id = ?',
        [location_id, req.user.id]
      );
      if (locations.length > 0) {
        locationName = locations[0].name;
      }
    }

    const [result] = await pool.execute(
      `INSERT INTO flowers (user_id, name, variety, photo, growth_habit, purchase_date, location, location_id, pot_id, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [req.user.id, name, variety, photo, growth_habit, purchase_date, locationName, location_id || null, pot_id, notes]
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
        location: locationName,
        location_id,
        pot_id,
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

    const { name, variety, growth_habit, purchase_date, location, location_id, pot_id, notes } = req.body;

    const [existingFlowers] = await pool.execute(
      'SELECT * FROM flowers WHERE id = ? AND user_id = ?',
      [req.params.id, req.user.id]
    );

    if (existingFlowers.length === 0) {
      return res.status(404).json({ message: '花卉不存在' });
    }

    if (pot_id && pot_id !== existingFlowers[0].pot_id) {
      const [existingPots] = await pool.execute(
        'SELECT * FROM pots WHERE id = ? AND user_id = ?',
        [pot_id, req.user.id]
      );

      if (existingPots.length === 0) {
        return res.status(400).json({ message: '花盆不存在' });
      }

      const [usedPots] = await pool.execute(
        'SELECT * FROM flowers WHERE pot_id = ? AND user_id = ? AND id != ?',
        [pot_id, req.user.id, req.params.id]
      );

      if (usedPots.length > 0) {
        return res.status(400).json({ message: '该花盆已被使用' });
      }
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

    let locationName = location;
    if (location_id) {
      const [locations] = await pool.execute(
        'SELECT name FROM locations WHERE id = ? AND user_id = ?',
        [location_id, req.user.id]
      );
      if (locations.length > 0) {
        locationName = locations[0].name;
      }
    }

    const updateFields = ['name = ?', 'variety = ?', 'photo = ?', 'growth_habit = ?', 'purchase_date = ?', 'notes = ?'];
    const updateValues = [name, variety, photo, growth_habit, purchase_date, notes];

    if (locationName !== undefined) {
      updateFields.push('location = ?');
      updateValues.push(locationName);
    }
    if (location_id !== undefined) {
      updateFields.push('location_id = ?');
      updateValues.push(location_id);
    }
    if (pot_id !== undefined) {
      updateFields.push('pot_id = ?');
      updateValues.push(pot_id);
    }

    updateValues.push(req.params.id, req.user.id);

    await pool.execute(
      `UPDATE flowers SET ${updateFields.join(', ')} WHERE id = ? AND user_id = ?`,
      updateValues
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
