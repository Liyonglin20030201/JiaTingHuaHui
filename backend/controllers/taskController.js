const { validationResult } = require('express-validator');
const pool = require('../config/database');

const getAllTasks = async (req, res) => {
  try {
    const { status, task_type, flower_id } = req.query;
    let query = `
      SELECT t.*, f.name as flower_name 
      FROM tasks t 
      JOIN flowers f ON t.flower_id = f.id 
      WHERE t.user_id = ?
    `;
    const params = [req.user.id];

    if (status) {
      query += ' AND t.status = ?';
      params.push(status);
    }
    if (task_type) {
      query += ' AND t.task_type = ?';
      params.push(task_type);
    }
    if (flower_id) {
      query += ' AND t.flower_id = ?';
      params.push(flower_id);
    }

    query += ' ORDER BY t.scheduled_date DESC';

    const [tasks] = await pool.execute(query, params);
    res.json(tasks);
  } catch (error) {
    console.error('获取任务列表错误:', error);
    res.status(500).json({ message: '获取任务列表失败', error: error.message });
  }
};

const getTaskById = async (req, res) => {
  try {
    const [tasks] = await pool.execute(
      `SELECT t.*, f.name as flower_name 
       FROM tasks t 
       JOIN flowers f ON t.flower_id = f.id 
       WHERE t.id = ? AND t.user_id = ?`,
      [req.params.id, req.user.id]
    );

    if (tasks.length === 0) {
      return res.status(404).json({ message: '任务不存在' });
    }

    const [logs] = await pool.execute(
      'SELECT * FROM task_logs WHERE task_id = ? ORDER BY executed_at DESC',
      [req.params.id]
    );

    res.json({ ...tasks[0], logs });
  } catch (error) {
    console.error('获取任务信息错误:', error);
    res.status(500).json({ message: '获取任务信息失败', error: error.message });
  }
};

const createTask = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { flower_id, task_type, description, scheduled_date, is_recurring, recurrence_days } = req.body;

    const [flowers] = await pool.execute(
      'SELECT * FROM flowers WHERE id = ? AND user_id = ?',
      [flower_id, req.user.id]
    );

    if (flowers.length === 0) {
      return res.status(404).json({ message: '花卉不存在' });
    }

    const [result] = await pool.execute(
      `INSERT INTO tasks (flower_id, user_id, task_type, description, scheduled_date, is_recurring, recurrence_days)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [flower_id, req.user.id, task_type, description, scheduled_date, is_recurring || false, recurrence_days || 0]
    );

    res.status(201).json({
      message: '任务创建成功',
      task: {
        id: result.insertId,
        flower_id,
        task_type,
        description,
        scheduled_date,
        is_recurring,
        recurrence_days,
        status: 'pending'
      }
    });
  } catch (error) {
    console.error('创建任务错误:', error);
    res.status(500).json({ message: '创建任务失败', error: error.message });
  }
};

const updateTask = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { flower_id, task_type, description, scheduled_date, is_recurring, recurrence_days, status } = req.body;

    const [existingTasks] = await pool.execute(
      'SELECT * FROM tasks WHERE id = ? AND user_id = ?',
      [req.params.id, req.user.id]
    );

    if (existingTasks.length === 0) {
      return res.status(404).json({ message: '任务不存在' });
    }

    await pool.execute(
      `UPDATE tasks 
       SET flower_id = ?, task_type = ?, description = ?, scheduled_date = ?, 
           is_recurring = ?, recurrence_days = ?, status = ?
       WHERE id = ? AND user_id = ?`,
      [flower_id, task_type, description, scheduled_date, is_recurring, recurrence_days, status, req.params.id, req.user.id]
    );

    const [updatedTasks] = await pool.execute(
      'SELECT * FROM tasks WHERE id = ?',
      [req.params.id]
    );

    res.json({
      message: '任务更新成功',
      task: updatedTasks[0]
    });
  } catch (error) {
    console.error('更新任务错误:', error);
    res.status(500).json({ message: '更新任务失败', error: error.message });
  }
};

const completeTask = async (req, res) => {
  try {
    const { notes } = req.body;

    const [tasks] = await pool.execute(
      'SELECT * FROM tasks WHERE id = ? AND user_id = ?',
      [req.params.id, req.user.id]
    );

    if (tasks.length === 0) {
      return res.status(404).json({ message: '任务不存在' });
    }

    const task = tasks[0];

    await pool.execute(
      'UPDATE tasks SET status = ?, completed_at = NOW() WHERE id = ?',
      ['completed', req.params.id]
    );

    await pool.execute(
      'INSERT INTO task_logs (task_id, notes) VALUES (?, ?)',
      [req.params.id, notes]
    );

    if (task.is_recurring && task.recurrence_days > 0) {
      const nextDate = new Date(task.scheduled_date);
      nextDate.setDate(nextDate.getDate() + task.recurrence_days);

      await pool.execute(
        `INSERT INTO tasks (flower_id, user_id, task_type, description, scheduled_date, is_recurring, recurrence_days)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [task.flower_id, task.user_id, task.task_type, task.description, nextDate, true, task.recurrence_days]
      );
    }

    res.json({ message: '任务完成成功' });
  } catch (error) {
    console.error('完成任务错误:', error);
    res.status(500).json({ message: '完成任务失败', error: error.message });
  }
};

const deleteTask = async (req, res) => {
  try {
    const [tasks] = await pool.execute(
      'SELECT * FROM tasks WHERE id = ? AND user_id = ?',
      [req.params.id, req.user.id]
    );

    if (tasks.length === 0) {
      return res.status(404).json({ message: '任务不存在' });
    }

    await pool.execute('DELETE FROM tasks WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);

    res.json({ message: '任务删除成功' });
  } catch (error) {
    console.error('删除任务错误:', error);
    res.status(500).json({ message: '删除任务失败', error: error.message });
  }
};

module.exports = {
  getAllTasks,
  getTaskById,
  createTask,
  updateTask,
  completeTask,
  deleteTask
};
