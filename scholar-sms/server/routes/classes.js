import { Router } from 'express';
import { db } from '../db.js';
import { authRequired, roleRequired } from '../auth.js';

const router = Router();
router.use(authRequired);
router.use(roleRequired('admin', 'teacher', 'student'));

async function decorate(cls) {
  const teacher = await db.get('teachers', cls.teacherId);
  const enrolled = (await db.filter('students', (s) => s.classId === cls.id)).length;
  return { ...cls, teacherName: teacher ? teacher.name : 'Unassigned', enrolled };
}

router.get('/', async (_req, res) => {
  res.json(await Promise.all((await db.all('classes')).map(decorate)));
});

router.post('/', roleRequired('admin'), async (req, res) => {
  const { name, grade, teacherId, room, capacity } = req.body || {};
  if (!name) return res.status(400).json({ error: 'A class name is required.' });
  const cls = await db.insert('classes', {
    name, grade: grade || '', teacherId: teacherId || null, room: room || '', capacity: Number(capacity) || 40,
  });
  res.status(201).json(await decorate(cls));
});

router.put('/:id', roleRequired('admin'), async (req, res) => {
  const patch = { ...req.body };
  if (patch.capacity !== undefined) patch.capacity = Number(patch.capacity) || 0;
  const updated = await db.update('classes', req.params.id, patch);
  if (!updated) return res.status(404).json({ error: 'Class not found.' });
  res.json(await decorate(updated));
});

router.delete('/:id', roleRequired('admin'), async (req, res) => {
  const ok = await db.remove('classes', req.params.id);
  if (!ok) return res.status(404).json({ error: 'Class not found.' });
  res.json({ ok: true });
});

export default router;
