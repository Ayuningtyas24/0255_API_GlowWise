const express = require('express');
const router = express.Router();
const {
    getReviewsByProduct,
    createReview,
    updateReview,
    deleteReview,
} = require('../controllers/reviewController');
const { verifyToken } = require('../middleware/authMiddleware');

router.get('/product/:product_id', verifyToken, getReviewsByProduct);
router.post('/', verifyToken, createReview);
router.put('/:id', verifyToken, updateReview);
router.delete('/:id', verifyToken, deleteReview);

module.exports = router;
