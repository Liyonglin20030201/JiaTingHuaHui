const XLSX = require('xlsx');
const pool = require('../config/database');
const path = require('path');
const fs = require('fs');

const exportFlowers = async (req, res) => {
  try {
    const [flowers] = await pool.execute(`
      SELECT 
        id,
        name as '花卉名称',
        variety as '品种',
        growth_habit as '生长习性',
        purchase_date as '购买日期',
        location as '摆放位置',
        notes as '备注',
        created_at as '创建时间'
      FROM flowers 
      WHERE user_id = ?
      ORDER BY created_at DESC
    `, [req.user.id]);

    if (flowers.length === 0) {
      return res.status(404).json({ message: '没有花卉数据可导出' });
    }

    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(flowers);

    ws['!cols'] = [
      { wch: 8 },
      { wch: 20 },
      { wch: 20 },
      { wch: 40 },
      { wch: 15 },
      { wch: 20 },
      { wch: 40 },
      { wch: 20 }
    ];

    XLSX.utils.book_append_sheet(wb, ws, '花卉清单');

    const exportDir = path.join(__dirname, '..', 'exports');
    if (!fs.existsSync(exportDir)) {
      fs.mkdirSync(exportDir, { recursive: true });
    }

    const filename = `花卉清单_${Date.now()}.xlsx`;
    const filepath = path.join(exportDir, filename);

    XLSX.writeFile(wb, filepath);

    res.download(filepath, filename, (err) => {
      if (err) {
        console.error('下载文件错误:', err);
        res.status(500).json({ message: '导出失败' });
      }
      fs.unlinkSync(filepath);
    });
  } catch (error) {
    console.error('导出花卉清单错误:', error);
    res.status(500).json({ message: '导出失败', error: error.message });
  }
};

const exportTaskLogs = async (req, res) => {
  try {
    const { start_date, end_date } = req.query;
    let query = `
      SELECT 
        t.id as '任务ID',
        f.name as '花卉名称',
        CASE t.task_type 
          WHEN 'water' THEN '浇水'
          WHEN 'fertilize' THEN '施肥'
          WHEN 'prune' THEN '修剪'
          WHEN 'repot' THEN '换盆'
          ELSE t.task_type
        END as '任务类型',
        t.description as '任务描述',
        t.scheduled_date as '计划日期',
        CASE t.status 
          WHEN 'pending' THEN '待执行'
          WHEN 'completed' THEN '已完成'
          WHEN 'cancelled' THEN '已取消'
          ELSE t.status
        END as '状态',
        t.completed_at as '完成时间',
        tl.notes as '执行备注'
      FROM tasks t
      JOIN flowers f ON t.flower_id = f.id
      LEFT JOIN task_logs tl ON t.id = tl.task_id
      WHERE t.user_id = ?
    `;
    const params = [req.user.id];

    if (start_date) {
      query += ' AND t.scheduled_date >= ?';
      params.push(start_date);
    }
    if (end_date) {
      query += ' AND t.scheduled_date <= ?';
      params.push(end_date);
    }

    query += ' ORDER BY t.scheduled_date DESC';

    const [tasks] = await pool.execute(query, params);

    if (tasks.length === 0) {
      return res.status(404).json({ message: '没有养护记录可导出' });
    }

    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(tasks);

    ws['!cols'] = [
      { wch: 8 },
      { wch: 20 },
      { wch: 10 },
      { wch: 30 },
      { wch: 15 },
      { wch: 10 },
      { wch: 20 },
      { wch: 30 }
    ];

    XLSX.utils.book_append_sheet(wb, ws, '养护记录');

    const exportDir = path.join(__dirname, '..', 'exports');
    if (!fs.existsSync(exportDir)) {
      fs.mkdirSync(exportDir, { recursive: true });
    }

    const filename = `养护记录_${Date.now()}.xlsx`;
    const filepath = path.join(exportDir, filename);

    XLSX.writeFile(wb, filepath);

    res.download(filepath, filename, (err) => {
      if (err) {
        console.error('下载文件错误:', err);
        res.status(500).json({ message: '导出失败' });
      }
      fs.unlinkSync(filepath);
    });
  } catch (error) {
    console.error('导出养护记录错误:', error);
    res.status(500).json({ message: '导出失败', error: error.message });
  }
};

module.exports = {
  exportFlowers,
  exportTaskLogs
};
