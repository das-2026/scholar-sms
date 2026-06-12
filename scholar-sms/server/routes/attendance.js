import { Router } from 'express';
import { db } from '../db.js';
import { authRequired, roleRequired } from '../auth.js';

const router = Router();
router.use(authRequired);
router.use(roleRequired('admin', 'teacher', 'student'));

const today = () => new Date().toISOString().slice(0, 10);

router.get('/roster', async (req, res) => {
  const classId = req.query.classId;
  const date = req.query.date || today();
  if (!classId) return res.status(400).json({ error: 'Choose a class to view the register.' });

  const students = await db.filter('students', (s) => s.classId === classId);
  const marks = await db.filter('attendance', (a) => a.classId === classId && a.date === date);
  const byStudent = Object.fromEntries(marks.map((m) => [m.studentId, m.status]));

  res.json({
    classId,
    date,
    students: students.map((s) => ({ id: s.id, name: s.name, status: byStudent[s.id] || 'Unmarked' })),
  });
});

router.post('/', roleRequired('admin', 'teacher'), async (req, res) => {
  const { classId, date, records } = req.body || {};
  if (!classId || !date || !Array.isArray(records)) {
    return res.status(400).json({ error: 'A class, date, and student records are required.' });
  }
  const existing = await db.filter('attendance', (a) => a.classId === classId && a.date === date);
  for (const a of existing) await db.remove('attendance', a.id);
  for (const r of records) {
    if (['Present', 'Absent', 'Late'].includes(r.status)) {
      await db.insert('attendance', { studentId: r.studentId, classId, date, status: r.status });
    }
  }
  res.json({ ok: true, saved: records.length });
});

router.get('/summary', async (_req, res) => {
  const [classes, all] = await Promise.all([db.all('classes'), db.all('attendance')]);
  res.json(classes.map((c) => {
    const marks = all.filter((a) => a.classId === c.id);
    const present = marks.filter((a) => a.status === 'Present').length;
    return { classId: c.id, className: c.name, recorded: marks.length, rate: marks.length ? Math.round((present / marks.length) * 100) : null };
  }));
});

export default router;
