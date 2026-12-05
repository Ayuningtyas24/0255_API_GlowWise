const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const router = express.Router();
const {
    getMyScans,
    createSkinScan,
    updateScanNote,
    deleteSkinScan,
} = require('../controllers/skinScanController');
const { verifyToken } = require('../middleware/authMiddleware');

const uploadDir = path.join(__dirname, '../../uploads');
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, uploadDir),
    filename: (req, file, cb) => cb(null, `scan_${Date.now()}${path.extname(file.originalname)}`),
});

const upload = multer({
    storage,
    limits: { fileSize: 2 * 1024 * 1024 }, // Maks 2 MB sesuai SRS Appendix C
});

router.get('/', verifyToken, getMyScans);
router.post('/', verifyToken, upload.single('foto'), createSkinScan);
router.put('/:id', verifyToken, updateScanNote);
router.delete('/:id', verifyToken, deleteSkinScan);

module.exports = router;
