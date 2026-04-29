const express = require('express');
const cors = require('cors');
const path = require('path');
const cron = require('node-cron');
require('dotenv').config();

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

const authRoutes = require('./routes/auth');
const flowerRoutes = require('./routes/flowers');
const taskRoutes = require('./routes/tasks');
const sensorRoutes = require('./routes/sensors');
const statsRoutes = require('./routes/stats');
const exportRoutes = require('./routes/export');
const pestDiseaseRoutes = require('./routes/pestDiseases');
const wateringRoutes = require('./routes/watering');
const growthLogRoutes = require('./routes/growthLogs');
const locationRoutes = require('./routes/locations');
const potRoutes = require('./routes/pots');

const wateringController = require('./controllers/wateringController');

app.use('/api/auth', authRoutes);
app.use('/api/flowers', flowerRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/sensors', sensorRoutes);
app.use('/api/stats', statsRoutes);
app.use('/api/export', exportRoutes);
app.use('/api/pest-diseases', pestDiseaseRoutes);
app.use('/api/watering', wateringRoutes);
app.use('/api/growth-logs', growthLogRoutes);
app.use('/api/locations', locationRoutes);
app.use('/api/pots', potRoutes);

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ message: '服务器内部错误', error: err.message });
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`服务器运行在端口 ${PORT}`);
  
  cron.schedule('0 * * * *', () => {
    console.log('开始定时生成浇水建议...');
    wateringController.generateWateringSuggestions();
  });
  
  setTimeout(() => {
    wateringController.generateWateringSuggestions();
  }, 5000);
});
