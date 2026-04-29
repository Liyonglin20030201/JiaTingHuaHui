ALTER TABLE users ADD COLUMN IF NOT EXISTS city VARCHAR(100) COMMENT '用户所在城市，用于天气预测';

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

ALTER TABLE flowers ADD COLUMN IF NOT EXISTS location_id INT COMMENT '当前位置ID';
ALTER TABLE flowers ADD COLUMN IF NOT EXISTS pot_id INT COMMENT '花盆ID';
ALTER TABLE flowers ADD FOREIGN KEY (location_id) REFERENCES locations(id) ON DELETE SET NULL;
ALTER TABLE flowers ADD FOREIGN KEY (pot_id) REFERENCES pots(id) ON DELETE SET NULL;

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

ALTER TABLE sensor_data ADD COLUMN IF NOT EXISTS location_id INT COMMENT '关联位置ID';
ALTER TABLE sensor_data ADD FOREIGN KEY (location_id) REFERENCES locations(id) ON DELETE SET NULL;

ALTER TABLE watering_suggestions ADD COLUMN IF NOT EXISTS weather_info JSON COMMENT '天气预测信息';
