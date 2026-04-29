CREATE DATABASE IF NOT EXISTS family_flower_management DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE family_flower_management;

CREATE TABLE IF NOT EXISTS users (
  id INT PRIMARY KEY AUTO_INCREMENT,
  username VARCHAR(50) NOT NULL UNIQUE,
  email VARCHAR(100) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  city VARCHAR(100) COMMENT '用户所在城市，用于天气预测',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS locations (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL,
  name VARCHAR(100) NOT NULL COMMENT '位置名称，如：阳台、客厅、书房',
  type ENUM('balcony', 'living_room', 'bedroom', 'study', 'kitchen', 'bathroom', 'other') DEFAULT 'other' COMMENT '位置类型',
  light_condition ENUM('full_sun', 'partial_sun', 'partial_shade', 'full_shade') DEFAULT 'partial_sun' COMMENT '光照条件',
  window_direction ENUM('east', 'south', 'west', 'north', 'none') DEFAULT 'none' COMMENT '窗户朝向',
  description TEXT COMMENT '位置描述',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS pots (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL,
  name VARCHAR(100) COMMENT '花盆名称/编号',
  material ENUM('ceramic', 'plastic', 'clay', 'wood', 'metal', 'glass', 'other') DEFAULT 'ceramic' COMMENT '花盆材质',
  size_type ENUM('small', 'medium', 'large', 'extra_large') DEFAULT 'medium' COMMENT '尺寸类型',
  diameter DECIMAL(10,2) COMMENT '口径(cm)',
  height DECIMAL(10,2) COMMENT '高度(cm)',
  color VARCHAR(50) COMMENT '颜色',
  has_drainage BOOLEAN DEFAULT TRUE COMMENT '是否有排水孔',
  description TEXT COMMENT '备注',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS flowers (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL,
  name VARCHAR(100) NOT NULL,
  variety VARCHAR(100),
  photo VARCHAR(255),
  growth_habit TEXT,
  purchase_date DATE,
  location_id INT COMMENT '当前位置ID',
  location VARCHAR(100) COMMENT '位置名称（冗余字段）',
  pot_id INT COMMENT '花盆ID',
  status ENUM('growing', 'flowering', 'dormant', 'sick', 'healthy') DEFAULT 'healthy',
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (location_id) REFERENCES locations(id) ON DELETE SET NULL,
  FOREIGN KEY (pot_id) REFERENCES pots(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS tasks (
  id INT PRIMARY KEY AUTO_INCREMENT,
  flower_id INT NOT NULL,
  user_id INT NOT NULL,
  task_type ENUM('water', 'fertilize', 'prune', 'repot') NOT NULL,
  description TEXT,
  scheduled_date DATE NOT NULL,
  is_recurring BOOLEAN DEFAULT FALSE,
  recurrence_days INT DEFAULT 0,
  status ENUM('pending', 'completed', 'cancelled') DEFAULT 'pending',
  completed_at TIMESTAMP NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (flower_id) REFERENCES flowers(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS task_logs (
  id INT PRIMARY KEY AUTO_INCREMENT,
  task_id INT NOT NULL,
  executed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  notes TEXT,
  FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS growth_logs (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL,
  flower_id INT NOT NULL,
  record_date DATE NOT NULL COMMENT '记录日期',
  plant_height DECIMAL(10,2) COMMENT '株高(cm)',
  leaf_count INT COMMENT '叶片数量',
  bud_count INT COMMENT '花苞数量',
  flower_count INT COMMENT '开花数量',
  flowering_status ENUM('not_budding', 'budding', 'flowering', 'fading', 'dormant') DEFAULT 'not_budding' COMMENT '开花状态',
  photo VARCHAR(255) COMMENT '照片',
  notes TEXT COMMENT '备注',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (flower_id) REFERENCES flowers(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS flower_move_history (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL,
  flower_id INT NOT NULL,
  from_location_id INT COMMENT '移动前位置ID',
  to_location_id INT NOT NULL COMMENT '移动后位置ID',
  from_location_name VARCHAR(100) COMMENT '移动前位置名称',
  to_location_name VARCHAR(100) COMMENT '移动后位置名称',
  move_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '移动时间',
  avg_temperature DECIMAL(5,2) COMMENT '移动时平均温度',
  avg_humidity DECIMAL(5,2) COMMENT '移动时平均湿度',
  reason TEXT COMMENT '移动原因',
  notes TEXT COMMENT '备注',
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (flower_id) REFERENCES flowers(id) ON DELETE CASCADE,
  FOREIGN KEY (from_location_id) REFERENCES locations(id) ON DELETE SET NULL,
  FOREIGN KEY (to_location_id) REFERENCES locations(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS sensor_data (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL,
  location_id INT COMMENT '关联位置ID',
  temperature DECIMAL(5,2),
  humidity DECIMAL(5,2),
  recorded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (location_id) REFERENCES locations(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS notifications (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL,
  task_id INT,
  message TEXT NOT NULL,
  is_read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS pest_diseases (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL,
  flower_id INT,
  photo VARCHAR(255) NOT NULL,
  detected_type VARCHAR(100),
  confidence DECIMAL(5,2),
  severity ENUM('mild', 'moderate', 'severe') DEFAULT 'mild',
  symptoms TEXT,
  prevention_methods TEXT,
  treatment_methods TEXT,
  status ENUM('identified', 'treating', 'recovered', 'persistent') DEFAULT 'identified',
  identified_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  treated_at TIMESTAMP NULL,
  recovered_at TIMESTAMP NULL,
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (flower_id) REFERENCES flowers(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS soil_sensor_data (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL,
  flower_id INT,
  moisture_level DECIMAL(5,2) COMMENT '土壤湿度百分比 0-100',
  temperature DECIMAL(5,2),
  recorded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (flower_id) REFERENCES flowers(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS watering_suggestions (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL,
  flower_id INT NOT NULL,
  suggested_water_time TIMESTAMP NOT NULL,
  suggested_amount VARCHAR(50) COMMENT '建议浇水量，如：适量、充足等',
  reason TEXT COMMENT '建议浇水的原因，如：土壤湿度过低、天气干燥等',
  confidence_score DECIMAL(5,2) COMMENT '建议的置信度 0-100',
  weather_info JSON COMMENT '天气预测信息',
  status ENUM('pending', 'notified', 'executed', 'ignored') DEFAULT 'pending',
  executed_at TIMESTAMP NULL,
  executed_feedback ENUM('just_right', 'too_less', 'too_much') NULL,
  user_notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (flower_id) REFERENCES flowers(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
