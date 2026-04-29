ALTER TABLE users ADD COLUMN IF NOT EXISTS city VARCHAR(100) COMMENT '用户所在城市，用于天气预测';

ALTER TABLE watering_suggestions ADD COLUMN IF NOT EXISTS weather_info JSON COMMENT '天气预测信息';
