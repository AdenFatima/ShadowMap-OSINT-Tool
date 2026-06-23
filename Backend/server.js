const express  = require('express');
const mongoose = require('mongoose');
const dotenv   = require('dotenv');
const cors     = require('cors');
const cookieParser = require('cookie-parser');
const helmet = require('helmet');

// Load environment variables
dotenv.config({ path: require('path').resolve(__dirname, './.env') });

const app = express();

// ─── Middleware ───────────────────────────────────────────────────────────────
app.use(helmet());

const allowedOrigins = process.env.ALLOWED_ORIGINS
  ? process.env.ALLOWED_ORIGINS.split(',').map((origin) => origin.trim())
  : ['http://localhost:3000', 'http://localhost:5173'];
const allowAllOrigins = process.env.CORS_ALLOW_ALL === 'true' && process.env.NODE_ENV !== 'production';

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowAllOrigins || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error(`Not allowed by CORS: ${origin}`));
    }
  },
  credentials: true 
}));
app.use(express.json());
app.use(cookieParser()); // For parsing cookies in requests

// ─── Routes ───────────────────────────────────────────────────────────────────
app.use('/api/auth',          require('./routes/auth'));
app.use('/api/recon/username', require('./routes/username'));   // Username OSINT route
app.use('/api/recon/email',    require('./routes/emailRecon')); // Email OSINT route
app.use('/api/recon/image',    require('./routes/imageRecon')); // Image OSINT route
app.use('/api/history', require('./routes/history')); // History route for fetching user recon history
app.use('/api/contact', require('./routes/contact')); // Contact form route for both guests and authenticated users

const PORT      = process.env.PORT     || 5000;
const MONGO_URI = process.env.MONGO_URI;

// ─── Database ─────────────────────────────────────────────────────────────────
mongoose.connect(MONGO_URI)
    .then(() => console.log('Connected to MongoDB Atlas Successfully!'))
    .catch((err) => {
        console.error('MongoDB Connection Error:', err)
        process.exit(1);
    });

// ─── API Health Check ────────────────────────────────────────────────────────
app.get('/', (req, res) => {
    res.json({
        name: 'ShadowMap Backend API',
        status: 'running',
        frontend: 'http://localhost:3000',
        apiBaseUrl: `http://localhost:${PORT}/api`
    });
});

// ─── Start Server ─────────────────────────────────────────────────────────────
app.listen(PORT, () => {
    const { WORKER_COUNT, TOTAL_CORES } = require('./threadPool');
    console.log(`\nShadowMap backend running on http://localhost:${PORT}`);
    console.log(`Thread pool ready — ${WORKER_COUNT} worker(s) allocated (${TOTAL_CORES} cores detected, 2 reserved for OS)\n`);
});
