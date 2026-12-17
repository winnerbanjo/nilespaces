import express from 'express';
import db from '../db.js';
import { hashPassword, comparePassword, generateToken, requireAuth } from '../auth.js';

const router = express.Router();

// Register a new customer without needing a Nile store
router.post('/register', async (req, res) => {
  try {
    const { email, password, full_name, phone, company_name, address, city, state, postal_code } = req.body;

    if (!email || !password || !full_name) {
      return res.status(400).json({ error: 'Email, password, and full name are required.' });
    }

    const cleanEmail = email.trim().toLowerCase();
    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(cleanEmail);
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists. Please sign in.' });
    }

    const password_hash = await hashPassword(password);

    const result = db.prepare(`
      INSERT INTO users (email, password_hash, full_name, phone, company_name, address, city, state, postal_code, country, role)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'NG', 'customer')
    `).run(
      cleanEmail,
      password_hash,
      full_name.trim(),
      phone || '',
      company_name || '',
      address || '',
      city || 'Lagos',
      state || 'Lagos',
      postal_code || '100001'
    );

    const user = db.prepare('SELECT id, email, full_name, phone, company_name, address, city, state, postal_code, country, role, created_at FROM users WHERE id = ?').get(result.lastInsertRowid);
    const token = generateToken(user);

    // Audit log
    db.prepare('INSERT INTO audit_logs (event_type, reference, details) VALUES (?, ?, ?)')
      .run('USER_REGISTERED', cleanEmail, JSON.stringify({ userId: user.id, role: user.role }));

    res.status(201).json({
      success: true,
      user,
      token,
      message: 'Account created successfully.'
    });
  } catch (err) {
    console.error('[AUTH_REGISTER_ERROR]:', err);
    res.status(500).json({ error: 'Failed to create account.' });
  }
});

// Login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const cleanEmail = email.trim().toLowerCase();
    const user = db.prepare('SELECT * FROM users WHERE email = ?').get(cleanEmail);
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const isValid = await comparePassword(password, user.password_hash);
    if (!isValid) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const token = generateToken(user);
    const safeUser = {
      id: user.id,
      email: user.email,
      full_name: user.full_name,
      phone: user.phone,
      company_name: user.company_name,
      address: user.address,
      city: user.city,
      state: user.state,
      postal_code: user.postal_code,
      country: user.country,
      role: user.role,
      created_at: user.created_at,
    };

    res.json({
      success: true,
      user: safeUser,
      token,
      message: 'Signed in successfully.'
    });
  } catch (err) {
    console.error('[AUTH_LOGIN_ERROR]:', err);
    res.status(500).json({ error: 'Login failed.' });
  }
});

// Get current profile
router.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});

// Update profile
router.put('/profile', requireAuth, (req, res) => {
  try {
    const { full_name, phone, company_name, address, city, state, postal_code } = req.body;

    db.prepare(`
      UPDATE users
      SET full_name = COALESCE(?, full_name),
          phone = COALESCE(?, phone),
          company_name = COALESCE(?, company_name),
          address = COALESCE(?, address),
          city = COALESCE(?, city),
          state = COALESCE(?, state),
          postal_code = COALESCE(?, postal_code),
          updated_at = datetime('now')
      WHERE id = ?
    `).run(full_name, phone, company_name, address, city, state, postal_code, req.user.id);

    const updatedUser = db.prepare('SELECT id, email, full_name, phone, company_name, address, city, state, postal_code, country, role FROM users WHERE id = ?').get(req.user.id);
    res.json({ success: true, user: updatedUser });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update profile.' });
  }
});

export default router;
