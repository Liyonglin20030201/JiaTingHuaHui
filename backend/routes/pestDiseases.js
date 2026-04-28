const express = require('express');
const { body, param } = require('express-validator');
const pestDiseaseController = require('../controllers/pestDiseaseController');
const authMiddleware = require('../middleware/auth');
const multer = require('multer');
const path = require('path');

const router = express.Router();

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, '..', 'uploads'));
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'pest-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|webp/;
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

router.get('/', pestDiseaseController.getAllRecords);

router.get('/stats', pestDiseaseController.getStatistics);

router.get('/:id', [
  param('id').isInt().withMessage('有效的记录ID')
], pestDiseaseController.getRecordById);

router.post('/identify', upload.single('image'), pestDiseaseController.identify);

router.put('/:id', [
  param('id').isInt().withMessage('有效的记录ID'),
  body('status').optional().isIn(['identified', 'treating', 'recovered', 'persistent']).withMessage('无效的状态'),
  body('severity').optional().isIn(['mild', 'moderate', 'severe']).withMessage('无效的严重程度')
], pestDiseaseController.updateRecord);

router.delete('/:id', [
  param('id').isInt().withMessage('有效的记录ID')
], pestDiseaseController.deleteRecord);

module.exports = router;
