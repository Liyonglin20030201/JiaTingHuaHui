const { validationResult } = require('express-validator');
const pool = require('../config/database');
const weatherService = require('../services/weatherService');

const waterPreferenceMap = {
  '喜湿': { min_moisture: 50, max_moisture: 80, water_amount: '充足' },
  '适中': { min_moisture: 30, max_moisture: 60, water_amount: '适量' },
  '耐旱': { min_moisture: 10, max_moisture: 40, water_amount: '少量' },
  '喜干': { min_moisture: 5, max_moisture: 25, water_amount: '极少' }
};

const getWaterPreference = (growthHabit) => {
  if (!growthHabit) return waterPreferenceMap['适中'];
  
  const habit = growthHabit.toLowerCase();
  
  if (habit.includes('喜湿') || habit.includes('喜水') || habit.includes('湿润')) {
    return waterPreferenceMap['喜湿'];
  }
  if (habit.includes('耐旱') || habit.includes('抗旱')) {
    return waterPreferenceMap['耐旱'];
  }
  if (habit.includes('喜干') || habit.includes('干燥')) {
    return waterPreferenceMap['喜干'];
  }
  
  return waterPreferenceMap['适中'];
};

const calculateWateringSuggestion = async (userId, flowerId, weatherPrediction = null) => {
  try {
    const [flowers] = await pool.execute(`
      SELECT f.*, 
             (SELECT soil.moisture_level 
              FROM soil_sensor_data soil 
              WHERE soil.flower_id = f.id 
              ORDER BY soil.recorded_at DESC 
              LIMIT 1) as current_moisture,
             (SELECT env.temperature 
              FROM sensor_data env 
              WHERE env.user_id = f.user_id 
              ORDER BY env.recorded_at DESC 
              LIMIT 1) as current_temp,
             (SELECT env.humidity 
              FROM sensor_data env 
              WHERE env.user_id = f.user_id 
              ORDER BY env.recorded_at DESC 
              LIMIT 1) as current_humidity,
             (SELECT t.scheduled_date 
              FROM tasks t 
              WHERE t.flower_id = f.id 
                AND t.task_type = 'water' 
                AND t.status = 'completed'
              ORDER BY t.completed_at DESC 
              LIMIT 1) as last_water_date
      FROM flowers f 
      WHERE f.id = ? AND f.user_id = ?
    `, [flowerId, userId]);

    if (flowers.length === 0) {
      return null;
    }

    const flower = flowers[0];
    const preference = getWaterPreference(flower.growth_habit);
    
    let reasons = [];
    let confidenceScore = 50;
    let weatherFactors = [];

    if (flower.current_moisture !== null) {
      if (flower.current_moisture < preference.min_moisture) {
        reasons.push(`土壤湿度低（当前: ${flower.current_moisture}%，建议最低: ${preference.min_moisture}%）`);
        confidenceScore += 25;
      } else if (flower.current_moisture < preference.min_moisture + 10) {
        confidenceScore += 15;
      }
    } else {
      confidenceScore -= 10;
    }

    if (flower.current_temp !== null) {
      if (flower.current_temp > 30) {
        reasons.push('环境温度较高，水分蒸发快');
        confidenceScore += 15;
      } else if (flower.current_temp > 25) {
        confidenceScore += 5;
      }
    }

    if (flower.current_humidity !== null) {
      if (flower.current_humidity < 30) {
        reasons.push('环境湿度较低，空气干燥');
        confidenceScore += 10;
      } else if (flower.current_humidity < 40) {
        confidenceScore += 5;
      }
    }

    if (flower.last_water_date) {
      const daysSinceLastWater = Math.floor((new Date() - new Date(flower.last_water_date)) / (1000 * 60 * 60 * 24));
      const typicalInterval = preference.min_moisture > 40 ? 3 : 7;
      
      if (daysSinceLastWater >= typicalInterval) {
        reasons.push(`距离上次浇水已经${daysSinceLastWater}天`);
        confidenceScore += 15;
      } else if (daysSinceLastWater >= typicalInterval - 1) {
        confidenceScore += 5;
      }
    }

    if (weatherPrediction) {
      if (weatherPrediction.isDry) {
        weatherFactors.push(`未来24小时天气干燥（平均湿度: ${weatherPrediction.avgHumidity}%，最低湿度: ${weatherPrediction.minHumidity}%）`);
        confidenceScore += 20;
      }

      if (weatherPrediction.willRain) {
        if (weatherPrediction.maxPrecipitation > 5) {
          weatherFactors.push(`未来24小时可能有较大降雨，可推迟浇水（降水概率: ${weatherPrediction.avgPop}%）`);
          confidenceScore -= 20;
        } else {
          weatherFactors.push(`未来24小时可能有小雨（降水概率: ${weatherPrediction.avgPop}%）`);
          confidenceScore -= 10;
        }
      }

      if (weatherPrediction.highTempPeriods && weatherPrediction.highTempPeriods.length > 0) {
        const highTempTimes = weatherPrediction.highTempPeriods.map(p => `${p.hour}:00(约${p.temperature}°C)`).join('、');
        weatherFactors.push(`未来高温时段: ${highTempTimes}，水分蒸发加快`);
        confidenceScore += 10;
      }

      if (weatherPrediction.needsWatering) {
        weatherFactors.push('综合天气预测，建议提前浇水');
        confidenceScore += 10;
      }
    }

    reasons = [...reasons, ...weatherFactors];
    confidenceScore = Math.min(100, Math.max(0, confidenceScore));

    const suggestion = {
      flower_id: flowerId,
      user_id: userId,
      suggested_water_time: new Date(),
      suggested_amount: preference.water_amount,
      reason: reasons.length > 0 ? reasons.join('；') : '根据花卉习性建议浇水',
      confidence_score: confidenceScore,
      status: 'pending',
      flower_name: flower.name,
      current_moisture: flower.current_moisture,
      current_temp: flower.current_temp,
      current_humidity: flower.current_humidity,
      weather_info: weatherPrediction ? {
        city: weatherPrediction.city,
        is_dry: weatherPrediction.isDry,
        will_rain: weatherPrediction.willRain,
        avg_temp: weatherPrediction.avgTemp,
        avg_humidity: weatherPrediction.avgHumidity,
        min_humidity: weatherPrediction.minHumidity
      } : null
    };

    return suggestion;
  } catch (error) {
    console.error('计算浇水建议错误:', error);
    return null;
  }
};

const generateWateringSuggestions = async () => {
  try {
    const [users] = await pool.execute('SELECT id, city FROM users');

    for (const user of users) {
      const weatherPrediction = await weatherService.getWeatherPrediction(user.city);
      console.log(`获取用户 ${user.id} 的天气预测: ${JSON.stringify(weatherPrediction)}`);

      const [flowers] = await pool.execute(
        'SELECT id FROM flowers WHERE user_id = ?',
        [user.id]
      );

      for (const flower of flowers) {
        const suggestion = await calculateWateringSuggestion(user.id, flower.id, weatherPrediction);

        if (suggestion && suggestion.confidence_score >= 60) {
          const [existing] = await pool.execute(`
            SELECT id FROM watering_suggestions 
            WHERE flower_id = ? 
              AND status = 'pending'
              AND DATE(created_at) = CURDATE()
          `, [flower.id]);

          if (existing.length === 0) {
            const weatherJson = suggestion.weather_info ? JSON.stringify(suggestion.weather_info) : null;
            
            await pool.execute(`
              INSERT INTO watering_suggestions 
              (user_id, flower_id, suggested_water_time, suggested_amount, reason, confidence_score, status, weather_info)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            `, [
              user.id,
              flower.id,
              suggestion.suggested_water_time,
              suggestion.suggested_amount,
              suggestion.reason,
              suggestion.confidence_score,
              'pending',
              weatherJson
            ]);
          }
        }
      }
    }

    console.log('浇水建议生成完成:', new Date().toISOString());
  } catch (error) {
    console.error('生成浇水建议错误:', error);
  }
};

const getSuggestions = async (req, res) => {
  try {
    const { status, flower_id } = req.query;
    let query = `
      SELECT ws.*, f.name as flower_name 
      FROM watering_suggestions ws 
      JOIN flowers f ON ws.flower_id = f.id 
      WHERE ws.user_id = ?
    `;
    const params = [req.user.id];

    if (status) {
      query += ' AND ws.status = ?';
      params.push(status);
    }
    if (flower_id) {
      query += ' AND ws.flower_id = ?';
      params.push(flower_id);
    }

    query += ' ORDER BY ws.created_at DESC';

    const [suggestions] = await pool.execute(query, params);
    res.json(suggestions);
  } catch (error) {
    console.error('获取浇水建议错误:', error);
    res.status(500).json({ message: '获取建议失败', error: error.message });
  }
};

const getPendingSuggestions = async (req, res) => {
  try {
    const [suggestions] = await pool.execute(`
      SELECT ws.*, f.name as flower_name 
      FROM watering_suggestions ws 
      JOIN flowers f ON ws.flower_id = f.id 
      WHERE ws.user_id = ? AND ws.status = 'pending'
      ORDER BY ws.created_at DESC
    `, [req.user.id]);

    res.json(suggestions);
  } catch (error) {
    console.error('获取待处理浇水建议错误:', error);
    res.status(500).json({ message: '获取建议失败', error: error.message });
  }
};

const getSuggestionById = async (req, res) => {
  try {
    const [suggestions] = await pool.execute(`
      SELECT ws.*, f.name as flower_name 
      FROM watering_suggestions ws 
      JOIN flowers f ON ws.flower_id = f.id 
      WHERE ws.id = ? AND ws.user_id = ?
    `, [req.params.id, req.user.id]);

    if (suggestions.length === 0) {
      return res.status(404).json({ message: '建议不存在' });
    }

    res.json(suggestions[0]);
  } catch (error) {
    console.error('获取浇水建议详情错误:', error);
    res.status(500).json({ message: '获取建议失败', error: error.message });
  }
};

const executeSuggestion = async (req, res) => {
  try {
    const { feedback, notes } = req.body;

    const [suggestions] = await pool.execute(
      'SELECT * FROM watering_suggestions WHERE id = ? AND user_id = ?',
      [req.params.id, req.user.id]
    );

    if (suggestions.length === 0) {
      return res.status(404).json({ message: '建议不存在' });
    }

    await pool.execute(`
      UPDATE watering_suggestions 
      SET status = ?, executed_at = NOW(), executed_feedback = ?, user_notes = ?
      WHERE id = ? AND user_id = ?
    `, ['executed', feedback || null, notes || null, req.params.id, req.user.id]);

    res.json({ message: '浇水执行已记录' });
  } catch (error) {
    console.error('记录浇水执行错误:', error);
    res.status(500).json({ message: '记录失败', error: error.message });
  }
};

const ignoreSuggestion = async (req, res) => {
  try {
    const [suggestions] = await pool.execute(
      'SELECT * FROM watering_suggestions WHERE id = ? AND user_id = ?',
      [req.params.id, req.user.id]
    );

    if (suggestions.length === 0) {
      return res.status(404).json({ message: '建议不存在' });
    }

    await pool.execute(`
      UPDATE watering_suggestions 
      SET status = ?
      WHERE id = ? AND user_id = ?
    `, ['ignored', req.params.id, req.user.id]);

    res.json({ message: '已忽略该建议' });
  } catch (error) {
    console.error('忽略浇水建议错误:', error);
    res.status(500).json({ message: '操作失败', error: error.message });
  }
};

const addSoilSensorData = async (req, res) => {
  try {
    const { flower_id, moisture_level, temperature } = req.body;

    if (moisture_level === undefined || moisture_level === null) {
      return res.status(400).json({ message: '土壤湿度数据不能为空' });
    }

    await pool.execute(`
      INSERT INTO soil_sensor_data (user_id, flower_id, moisture_level, temperature)
      VALUES (?, ?, ?, ?)
    `, [req.user.id, flower_id || null, moisture_level, temperature || null]);

    res.json({ message: '土壤数据已记录' });
  } catch (error) {
    console.error('记录土壤数据错误:', error);
    res.status(500).json({ message: '记录失败', error: error.message });
  }
};

const getHistory = async (req, res) => {
  try {
    const { start_date, end_date, limit = 100 } = req.query;
    let query = `
      SELECT ws.*, f.name as flower_name 
      FROM watering_suggestions ws 
      JOIN flowers f ON ws.flower_id = f.id 
      WHERE ws.user_id = ? AND ws.status IN ('executed', 'ignored')
    `;
    const params = [req.user.id];

    if (start_date) {
      query += ' AND DATE(ws.created_at) >= ?';
      params.push(start_date);
    }
    if (end_date) {
      query += ' AND DATE(ws.created_at) <= ?';
      params.push(end_date);
    }

    query += ' ORDER BY ws.created_at DESC LIMIT ?';
    params.push(parseInt(limit));

    const [history] = await pool.execute(query, params);
    res.json(history);
  } catch (error) {
    console.error('获取浇水历史错误:', error);
    res.status(500).json({ message: '获取历史失败', error: error.message });
  }
};

const getStatistics = async (req, res) => {
  try {
    const [byStatus] = await pool.execute(`
      SELECT status, COUNT(*) as count 
      FROM watering_suggestions 
      WHERE user_id = ? 
      GROUP BY status
    `, [req.user.id]);

    const [byFeedback] = await pool.execute(`
      SELECT executed_feedback, COUNT(*) as count 
      FROM watering_suggestions 
      WHERE user_id = ? AND executed_feedback IS NOT NULL
      GROUP BY executed_feedback
    `, [req.user.id]);

    const [thisMonth] = await pool.execute(`
      SELECT COUNT(*) as count 
      FROM watering_suggestions 
      WHERE user_id = ? 
        AND YEAR(created_at) = YEAR(CURDATE())
        AND MONTH(created_at) = MONTH(CURDATE())
        AND status = 'executed'
    `, [req.user.id]);

    res.json({
      by_status: byStatus,
      by_feedback: byFeedback,
      this_month_executed: thisMonth[0].count
    });
  } catch (error) {
    console.error('获取浇水统计错误:', error);
    res.status(500).json({ message: '获取统计失败', error: error.message });
  }
};

module.exports = {
  generateWateringSuggestions,
  calculateWateringSuggestion,
  getSuggestions,
  getPendingSuggestions,
  getSuggestionById,
  executeSuggestion,
  ignoreSuggestion,
  addSoilSensorData,
  getHistory,
  getStatistics
};
