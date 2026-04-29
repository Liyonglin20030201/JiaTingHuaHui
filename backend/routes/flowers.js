const express = require('express');
const { body, param } = require('express-validator');
const flowerController = require('../controllers/flowerController');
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
    cb(null, 'flower-' + uniqueSuffix + path.extname(file.originalname));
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

router.get('/', flowerController.getAllFlowers);

router.get('/:id', [
  param('id').isInt().withMessage('有效的花卉ID')
], flowerController.getFlowerById);

router.post('/', upload.single('photo'), [
  body('name').notEmpty().withMessage('花卉名称不能为空')
], flowerController.createFlower);

router.put('/:id', upload.single('photo'), [
  param('id').isInt().withMessage('有效的花卉ID'),
  body('name').notEmpty().withMessage('花卉名称不能为空')
], flowerController.updateFlower);

router.delete('/:id', [
  param('id').isInt().withMessage('有效的花卉ID')
], flowerController.deleteFlower);

module.exports = router;
