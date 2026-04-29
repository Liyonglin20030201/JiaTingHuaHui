const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const authMiddleware = require('../middleware/auth');
const growthLogController = require('../controllers/growthLogController');

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, '../uploads/'));
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'growth-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);

    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('只允许上传图片文件'));
    }
  }
});

router.use(authMiddleware);

router.get('/', growthLogController.getAllLogs);
router.get('/trend', growthLogController.getTrendData);
router.get('/summary', growthLogController.getSummary);
router.get('/:id', growthLogController.getLogById);
router.post('/', upload.single('photo'), growthLogController.createLog);
router.put('/:id', upload.single('photo'), growthLogController.updateLog);
router.delete('/:id', growthLogController.deleteLog);

module.exports = router;
