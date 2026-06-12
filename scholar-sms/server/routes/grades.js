import { Router } from 'express';
import { db } from '../db.js';
import { authRequired, roleRequired } from '../auth.js';

const router = Router();
router.use(authRequired);
router.use(roleRequired('admin', 'teacher', 'student'));

function letter(score) {
  if (score >= 90) return { grade: 'A1', remark: 'Excellent' };
  if (score >= 80) return { grade: 'B2', remark: 'Very good' };
  if (score >= 70) return { grade: 'B3', remark: 'Good' };
  if (score >= 65) return { grade: 'C4', remark: 'Credit' };
  if (score >= 60) return { grade: 'C5', remark: 'Credit' };
  if (score >= 55) return { grade: 'C6', remark: 'Credit' };
  if (score >= 50) return { grade: 'D7', remark: 'Pass' };
  if (score >= 45) return { grade: 'E8', remark: 'Pass' };
  return { grade: 'F9', remark: 'Needs support' };
}

router.get('/', async (req, res) => {
  let list = await db.all('grades');
  if (req.query.studentId) list = list.filter((g) => g.studentId === req.query.studentId);
  res.json(list.map((g) => ({ ...g, ...letter(g.score) })));
});

router.post('/', roleRequired('admin', 'teacher'), async (req, res) => {
  const { studentId, subject, score, term } = req.body || {};
  if (!studentId || !subject) return res.status(400).json({ error: 'A student and subject are required.' });
  const value = Number(score);
  if (Number.isNaN(value) || value < 0 || value > 100) return res.status(400).json({ error: 'Score must be between 0 and 100.' });
  const g = await db.insert('grades', { studentId, subject, score: value, term: term || 'Term 2, 2025/26' });
  res.status(201).json({ ...g, ...letter(g.score) });
});

router.delete('/:id', roleRequired('admin', 'teacher'), async (req, res) => {
  const ok = await db.remove('grades', req.params.id);
  if (!ok) return res.status(404).json({ error: 'Grade not found.' });
  res.json({ ok: true });
});

router.get('/report/:studentId', async (req, res) => {
  const student = await db.get('students', req.params.studentId);
  if (!student) return res.status(404).json({ error: 'Student not found.' });
  const cls = await db.get('classes', student.classId);
  const items = (await db.filter('grades', (g) => g.studentId === student.id)).map((g) => ({ ...g, ...letter(g.score) }));
  const average = items.length ? Math.round(items.reduce((s, g) => s + g.score, 0) / items.length) : null;
  res.json({
    student: { id: student.id, name: student.name, className: cls ? cls.name : '—' },
    items, average, overall: average != null ? letter(average) : null, term: items[0]?.term || 'Term 2, 2025/26',
  });
});

export default router;
