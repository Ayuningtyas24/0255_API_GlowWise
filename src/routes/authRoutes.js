const express = require('express');
const router = express.Router();
const { register, login, refreshToken, getProfile, updateProfile, getAllUsers } = require('../controllers/authController');
const { verifyToken, requireRole } = require('../middleware/authMiddleware');

router.post('/register', register);
router.post('/login', login);
router.post('/refresh', refreshToken);
router.get('/me', verifyToken, getProfile);
router.put('/profile', verifyToken, updateProfile);
router.get('/users', verifyToken, requireRole('admin'), getAllUsers);

module.exports = router;
