import { Router } from 'express';
import { db } from '../db.js';
import { hashPassword, verifyPassword, signToken, publicUser, authRequired } from '../auth.js';

const router = Router();

router.post('/register', async (req, res) => {
  const { name, email, password, role } = req.body || {};
  if (!name || !email || !password) {
    return res.status(400).json({ error: 'Name, email, and password are required.' });
  }
  if (await db.find('users', (u) => u.email.toLowerCase() === email.toLowerCase())) {
    return res.status(409).json({ error: 'An account with that email already exists.' });
  }
  const allowed = ['admin', 'teacher', 'student', 'parent'];
  const user = await db.insert('users', {
    name,
    email,
    role: allowed.includes(role) ? role : 'student',
    passwordHash: hashPassword(password),
  });
  return res.status(201).json({ token: signToken(user), user: publicUser(user) });
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body || {};
  const user = await db.find('users', (u) => u.email.toLowerCase() === (email || '').toLowerCase());
  if (!user || !verifyPassword(password || '', user.passwordHash)) {
    return res.status(401).json({ error: 'Email or password is incorrect.' });
  }
  return res.json({ token: signToken(user), user: publicUser(user) });
});

router.get('/me', authRequired, (req, res) => {
  res.json({ user: publicUser(req.user) });
});

export default router;
