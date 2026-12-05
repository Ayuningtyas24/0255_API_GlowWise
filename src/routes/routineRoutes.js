const express = require('express');
const router = express.Router();
const {
    getMyRoutines,
    createRoutine,
    toggleRoutineStatus,
    deleteRoutine,
} = require('../controllers/routineController');
const { verifyToken } = require('../middleware/authMiddleware');

router.get('/', verifyToken, getMyRoutines);
router.post('/', verifyToken, createRoutine);
router.patch('/:id/toggle', verifyToken, toggleRoutineStatus);
router.delete('/:id', verifyToken, deleteRoutine);

module.exports = router;
