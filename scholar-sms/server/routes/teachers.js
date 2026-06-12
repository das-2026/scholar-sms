import { Router } from 'express';
import { db } from '../db.js';
import { authRequired, roleRequired } from '../auth.js';

const router = Router();
router.use(authRequired);
router.use(roleRequired('admin', 'teacher', 'student'));

router.get('/', async (_req, res) => {
  res.json(await db.all('teachers'));
});

router.post('/', roleRequired('admin'), async (req, res) => {
  const { name, email, subject, phone } = req.body || {};
  if (!name) return res.status(400).json({ error: 'A teacher name is required.' });
  res.status(201).json(await db.insert('teachers', { name, email: email || '', subject: subject || '', phone: phone || '' }));
});

router.put('/:id', roleRequired('admin'), async (req, res) => {
  const updated = await db.update('teachers', req.params.id, req.body || {});
  if (!updated) return res.status(404).json({ error: 'Teacher not found.' });
  res.json(updated);
});

router.delete('/:id', roleRequired('admin'), async (req, res) => {
  const ok = await db.remove('teachers', req.params.id);
  if (!ok) return res.status(404).json({ error: 'Teacher not found.' });
  res.json({ ok: true });
});

export default router;
