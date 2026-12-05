const express = require('express');
const router = express.Router();
const {
    getAllIngredients,
    createIngredient,
    updateIngredient,
    deleteIngredient,
    checkConflict,
} = require('../controllers/ingredientController');
const { verifyToken, requireRole } = require('../middleware/authMiddleware');

router.get('/', verifyToken, getAllIngredients);
router.post('/check-conflict', verifyToken, checkConflict);
router.post('/', verifyToken, requireRole('admin'), createIngredient);
router.put('/:id', verifyToken, requireRole('admin'), updateIngredient);
router.delete('/:id', verifyToken, requireRole('admin'), deleteIngredient);

module.exports = router;
