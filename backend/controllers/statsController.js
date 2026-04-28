const pool = require('../config/database');

const getMonthlyCompletionRate = async (req, res) => {
  try {
    const { year = new Date().getFullYear() } = req.query;

    const [stats] = await pool.execute(`
      SELECT 
        MONTH(scheduled_date) as month,
        COUNT(*) as total_tasks,
        SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed_tasks
      FROM tasks
      WHERE user_id = ? AND YEAR(scheduled_date) = ?
      GROUP BY MONTH(scheduled_date)
      ORDER BY month
    `, [req.user.id, year]);

    const monthlyData = Array(12).fill(0).map((_, i) => ({
      month: i + 1,
      monthName: ['一月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '十一月', '十二月'][i],
      total_tasks: 0,
      completed_tasks: 0,
      completion_rate: 0
    }));

    stats.forEach(s => {
      const index = s.month - 1;
      monthlyData[index].total_tasks = s.total_tasks;
      monthlyData[index].completed_tasks = s.completed_tasks;
      monthlyData[index].completion_rate = s.total_tasks > 0 
        ? Math.round((s.completed_tasks / s.total_tasks) * 100) 
        : 0;
    });

    res.json(monthlyData);
  } catch (error) {
    console.error('获取月度完成率错误:', error);
    res.status(500).json({ message: '获取统计数据失败', error: error.message });
  }
};

const getTaskTypeDistribution = async (req, res) => {
  try {
    const [stats] = await pool.execute(`
      SELECT 
        task_type,
        COUNT(*) as count
      FROM tasks
      WHERE user_id = ?
      GROUP BY task_type
    `, [req.user.id]);

    const typeNames = {
      water: '浇水',
      fertilize: '施肥',
      prune: '修剪',
      repot: '换盆'
    };

    const distribution = stats.map(s => ({
      type: s.task_type,
      name: typeNames[s.task_type] || s.task_type,
      count: s.count
    }));

    res.json(distribution);
  } catch (error) {
    console.error('获取任务类型分布错误:', error);
    res.status(500).json({ message: '获取统计数据失败', error: error.message });
  }
};

const getFlowerStats = async (req, res) => {
  try {
    const [totalFlowers] = await pool.execute(
      'SELECT COUNT(*) as count FROM flowers WHERE user_id = ?',
      [req.user.id]
    );

    const [totalTasks] = await pool.execute(
      'SELECT COUNT(*) as count FROM tasks WHERE user_id = ?',
      [req.user.id]
    );

    const [completedTasks] = await pool.execute(
      'SELECT COUNT(*) as count FROM tasks WHERE user_id = ? AND status = "completed"',
      [req.user.id]
    );

    const [pendingTasks] = await pool.execute(
      'SELECT COUNT(*) as count FROM tasks WHERE user_id = ? AND status = "pending" AND scheduled_date >= CURDATE()',
      [req.user.id]
    );

    const [overdueTasks] = await pool.execute(
      'SELECT COUNT(*) as count FROM tasks WHERE user_id = ? AND status = "pending" AND scheduled_date < CURDATE()',
      [req.user.id]
    );

    res.json({
      total_flowers: totalFlowers[0].count,
      total_tasks: totalTasks[0].count,
      completed_tasks: completedTasks[0].count,
      pending_tasks: pendingTasks[0].count,
      overdue_tasks: overdueTasks[0].count,
      completion_rate: totalTasks[0].count > 0 
        ? Math.round((completedTasks[0].count / totalTasks[0].count) * 100) 
        : 0
    });
  } catch (error) {
    console.error('获取花卉统计错误:', error);
    res.status(500).json({ message: '获取统计数据失败', error: error.message });
  }
};

const getFlowerStatsByStatus = async (req, res) => {
  try {
    const [stats] = await pool.execute(`
      SELECT 
        status,
        COUNT(*) as count
      FROM flowers
      WHERE user_id = ?
      GROUP BY status
    `, [req.user.id]);

    const statusNames = {
      growing: '生长中',
      flowering: '开花中',
      dormant: '休眠中',
      sick: '生病',
      healthy: '健康'
    };

    const distribution = stats.map(s => ({
      status: s.status,
      name: statusNames[s.status] || s.status,
      count: s.count
    }));

    res.json(distribution);
  } catch (error) {
    console.error('获取花卉状态分布错误:', error);
    res.status(500).json({ message: '获取统计数据失败', error: error.message });
  }
};

const getTodayPendingTasks = async (req, res) => {
  try {
    const [tasks] = await pool.execute(`
      SELECT 
        t.id,
        t.task_type,
        t.description,
        t.scheduled_date,
        f.name as flower_name
      FROM tasks t
      JOIN flowers f ON t.flower_id = f.id
      WHERE t.user_id = ? 
        AND t.status = 'pending' 
        AND t.scheduled_date = CURDATE()
      ORDER BY t.scheduled_date
    `, [req.user.id]);

    res.json(tasks);
  } catch (error) {
    console.error('获取今日待处理任务错误:', error);
    res.status(500).json({ message: '获取任务失败', error: error.message });
  }
};

module.exports = {
  getMonthlyCompletionRate,
  getTaskTypeDistribution,
  getFlowerStats,
  getFlowerStatsByStatus,
  getTodayPendingTasks
};
