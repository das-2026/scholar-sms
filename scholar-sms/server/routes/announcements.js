import { Router } from 'express';
import { db } from '../db.js';
import { authRequired, roleRequired } from '../auth.js';

const router = Router();
router.use(authRequired);

router.get('/', async (_req, res) => {
  const list = (await db.all('announcements')).sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
    return new Date(b.createdAt) - new Date(a.createdAt);
  });
  res.json(list);
});

router.post('/', roleRequired('admin', 'teacher'), async (req, res) => {
  const { title, body, pinned } = req.body || {};
  if (!title || !body) return res.status(400).json({ error: 'A title and message are required.' });
  res.status(201).json(await db.insert('announcements', {
    title, body, pinned: !!pinned, authorId: req.user.id, authorName: req.user.name,
  }));
});

router.delete('/:id', roleRequired('admin', 'teacher'), async (req, res) => {
  const ok = await db.remove('announcements', req.params.id);
  if (!ok) return res.status(404).json({ error: 'Announcement not found.' });
  res.json({ ok: true });
});

export default router;
