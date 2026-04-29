const axios = require('axios');
require('dotenv').config();

const QWEATHER_API_KEY = process.env.QWEATHER_API_KEY;
const DEFAULT_LOCATION = '101010100';
const DEFAULT_CITY = '北京';

const isWeatherApiConfigured = () => {
  return QWEATHER_API_KEY && QWEATHER_API_KEY !== 'your_qweather_api_key' && QWEATHER_API_KEY.trim() !== '';
};

const getLocationByCityName = async (cityName) => {
  if (!isWeatherApiConfigured()) {
    return { location: DEFAULT_LOCATION, city: DEFAULT_CITY };
  }

  try {
    const response = await axios.get('https://geoapi.qweather.com/v2/city/lookup', {
      params: {
        location: cityName || DEFAULT_CITY,
        key: QWEATHER_API_KEY
      }
    });

    if (response.data.code === '200' && response.data.location && response.data.location.length > 0) {
      return {
        location: response.data.location[0].id,
        city: response.data.location[0].name
      };
    }

    return { location: DEFAULT_LOCATION, city: DEFAULT_CITY };
  } catch (error) {
    console.error('获取城市位置失败:', error.message);
    return { location: DEFAULT_LOCATION, city: DEFAULT_CITY };
  }
};

const getHourlyForecast = async (location = DEFAULT_LOCATION) => {
  if (!isWeatherApiConfigured()) {
    console.log('未配置和风天气API，使用默认天气数据');
    return generateDefaultWeatherData();
  }

  try {
    const response = await axios.get('https://devapi.qweather.com/v7/weather/24h', {
      params: {
        location: location,
        key: QWEATHER_API_KEY
      }
    });

    if (response.data.code === '200' && response.data.hourly) {
      return parseWeatherData(response.data.hourly);
    }

    console.error('获取天气数据失败:', response.data);
    return generateDefaultWeatherData();
  } catch (error) {
    console.error('获取天气预测失败:', error.message);
    return generateDefaultWeatherData();
  }
};

const parseWeatherData = (hourlyData) => {
  const now = new Date();
  const next24Hours = [];

  for (let i = 0; i < Math.min(24, hourlyData.length); i++) {
    const hour = hourlyData[i];
    const forecastTime = new Date(hour.fxTime);
    
    if (forecastTime >= now) {
      next24Hours.push({
        time: forecastTime,
        temperature: parseFloat(hour.temp),
        humidity: parseFloat(hour.humidity),
        precipitation: parseFloat(hour.precip || 0),
        pop: parseFloat(hour.pop || 0),
        weather: hour.text,
        windSpeed: parseFloat(hour.windSpeed || 0)
      });
    }
  }

  return calculateWeatherMetrics(next24Hours);
};

const calculateWeatherMetrics = (hourlyData) => {
  if (hourlyData.length === 0) {
    return {
      avgTemp: 25,
      avgHumidity: 50,
      minHumidity: 50,
      maxPrecipitation: 0,
      avgPop: 0,
      dryPeriods: [],
      highTempPeriods: [],
      isDry: false,
      willRain: false,
      needsWatering: false,
      hoursUntilDry: 24
    };
  }

  const temps = hourlyData.map(h => h.temperature);
  const humidities = hourlyData.map(h => h.humidity);
  const precips = hourlyData.map(h => h.precipitation);
  const pops = hourlyData.map(h => h.pop);

  const avgTemp = temps.reduce((a, b) => a + b, 0) / temps.length;
  const avgHumidity = humidities.reduce((a, b) => a + b, 0) / humidities.length;
  const minHumidity = Math.min(...humidities);
  const maxPrecipitation = Math.max(...precips);
  const avgPop = pops.reduce((a, b) => a + b, 0) / pops.length;

  const dryPeriods = [];
  const highTempPeriods = [];
  let hoursUntilDry = null;

  for (let i = 0; i < hourlyData.length; i++) {
    const hour = hourlyData[i];
    
    if (hour.humidity < 40) {
      dryPeriods.push({
        hour: hour.time.getHours(),
        humidity: hour.humidity,
        temperature: hour.temperature
      });
      if (hoursUntilDry === null) {
        hoursUntilDry = Math.ceil((hour.time - new Date()) / (1000 * 60 * 60));
      }
    }

    if (hour.temperature > 30) {
      highTempPeriods.push({
        hour: hour.time.getHours(),
        temperature: hour.temperature,
        humidity: hour.humidity
      });
    }
  }

  const isDry = minHumidity < 40 || avgHumidity < 50;
  const willRain = maxPrecipitation > 0 || avgPop > 30;
  const needsWatering = isDry && !willRain;

  return {
    avgTemp: parseFloat(avgTemp.toFixed(1)),
    avgHumidity: parseFloat(avgHumidity.toFixed(1)),
    minHumidity: parseFloat(minHumidity.toFixed(1)),
    maxPrecipitation: parseFloat(maxPrecipitation.toFixed(2)),
    avgPop: parseFloat(avgPop.toFixed(1)),
    dryPeriods,
    highTempPeriods,
    isDry,
    willRain,
    needsWatering,
    hoursUntilDry: hoursUntilDry || 24
  };
};

const generateDefaultWeatherData = () => {
  const now = new Date();
  const isDaytime = now.getHours() >= 6 && now.getHours() < 18;
  
  const baseTemp = isDaytime ? 26 : 20;
  const baseHumidity = isDaytime ? 45 : 60;

  return {
    avgTemp: baseTemp,
    avgHumidity: baseHumidity,
    minHumidity: baseHumidity - 10,
    maxPrecipitation: 0,
    avgPop: 0,
    dryPeriods: isDaytime ? [
      { hour: 12, humidity: 35, temperature: 32 },
      { hour: 13, humidity: 33, temperature: 33 },
      { hour: 14, humidity: 35, temperature: 32 }
    ] : [],
    highTempPeriods: isDaytime ? [
      { hour: 12, temperature: 32, humidity: 35 },
      { hour: 13, temperature: 33, humidity: 33 },
      { hour: 14, temperature: 32, humidity: 35 }
    ] : [],
    isDry: isDaytime,
    willRain: false,
    needsWatering: isDaytime,
    hoursUntilDry: isDaytime ? 0 : 6,
    isSimulated: true
  };
};

const getWeatherPrediction = async (cityName) => {
  const { location, city } = await getLocationByCityName(cityName);
  const weatherMetrics = await getHourlyForecast(location);

  return {
    city,
    location,
    ...weatherMetrics,
    timestamp: new Date().toISOString()
  };
};

module.exports = {
  isWeatherApiConfigured,
  getWeatherPrediction,
  getHourlyForecast,
  getLocationByCityName
};
