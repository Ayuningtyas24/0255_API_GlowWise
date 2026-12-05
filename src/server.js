const express = require('express');
const cors = require('cors');
require('dotenv').config();

const authRoutes = require('./routes/authRoutes');
const ingredientRoutes = require('./routes/ingredientRoutes');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

app.get('/', (req, res) => {
    res.json({
        success: true,
        message: 'GlowWise REST API berjalan dengan baik',
        version: '1.0.0',
    });
});

app.use('/api/auth', authRoutes);
app.use('/api/ingredients', ingredientRoutes);

app.listen(PORT, () => {
    console.log(`Server GlowWise API berjalan di http://localhost:${PORT}`);
});
