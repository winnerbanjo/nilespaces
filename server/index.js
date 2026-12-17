import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

import authRoutes from './routes/auth.js';
import domainRoutes from './routes/domains.js';
import paymentRoutes from './routes/payments.js';
import staffRoutes from './routes/staff.js';
import testProofRoutes from './routes/testProof.js';
import hostingRoutes from './routes/hosting.js';
import emailRoutes from './routes/email.js';
import supportRoutes from './routes/support.js';
import billingRoutes from './routes/billing.js';
import pricingRoutes from './routes/pricing.js';
import db from './db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5055;

// Enable CORS
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'x-paystack-signature'],
}));

// Webhook endpoint uses raw body, others use json
app.use((req, res, next) => {
  if (req.originalUrl === '/api/payments/webhook') {
    next();
  } else {
    express.json({ limit: '5mb' })(req, res, next);
  }
});
app.use(express.urlencoded({ extended: true }));

// Serve static assets (like logos and uploaded icons)
const publicDir = path.join(__dirname, '../client/public');
if (fs.existsSync(publicDir)) {
  app.use(express.static(publicDir));
}

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'healthy',
    app: 'Nile Space',
    owner: 'Nile Africa Technologies Ltd',
    timestamp: new Date().toISOString(),
  });
});

// Price Book
app.get('/api/price-book', (req, res) => {
  try {
    const rows = db.prepare('SELECT * FROM price_book').all();
    res.json({ priceBook: rows });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch price book.' });
  }
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/domains', domainRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/hosting', hostingRoutes);
app.use('/api/email', emailRoutes);
app.use('/api/support', supportRoutes);
app.use('/api/billing', billingRoutes);
app.use('/api/pricing', pricingRoutes);
app.use('/api/staff', staffRoutes);
app.use('/api/test', testProofRoutes);

// If in production, serve built frontend
const distDir = path.join(__dirname, '../dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.use((req, res, next) => {
    if (req.method === 'GET' && !req.path.startsWith('/api')) {
      return res.sendFile(path.join(distDir, 'index.html'));
    }
    next();
  });
}

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('[UNHANDLED_ERROR]:', err);
  res.status(500).json({ error: err.message || 'An internal server error occurred.' });
});

app.listen(PORT, () => {
  console.log(`===============================================`);
  console.log(`  🚀 Nile Space Backend running on port ${PORT}`);
  console.log(`  🏢 Nile Africa Technologies Ltd`);
  console.log(`  🌐 API Base: http://localhost:${PORT}/api`);
  console.log(`===============================================`);
});

export default app;
