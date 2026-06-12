import { Router } from 'express';
import { db } from '../db.js';
import { authRequired, roleRequired } from '../auth.js';

const router = Router();
router.use(authRequired);
router.use(roleRequired('admin', 'teacher', 'student'));

export const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
export const PERIODS = [
  { period: 1, label: '08:00 – 08:55' },
  { period: 2, label: '09:00 – 09:55' },
  { period: 3, label: '10:15 – 11:10' },
  { period: 4, label: '11:15 – 12:10' },
  { period: 5, label: '13:00 – 13:55' },
  { period: 6, label: '14:00 – 14:55' },
];

async function decorate(e) {
  const teacher = await db.get('teachers', e.teacherId);
  return { ...e, teacherName: teacher ? teacher.name : 'Unassigned' };
}

router.get('/meta', (_req, res) => res.json({ days: DAYS, periods: PERIODS }));

router.get('/', async (req, res) => {
  let list = await db.all('timetable');
  if (req.query.classId) list = list.filter((e) => e.classId === req.query.classId);
  res.json(await Promise.all(list.map(decorate)));
});

router.get('/teacher/:teacherId', async (req, res) => {
  const list = await db.filter('timetable', (e) => e.teacherId === req.params.teacherId);
  res.json(await Promise.all(list.map(async (e) => ({ ...e, className: (await db.get('classes', e.classId))?.name || '—' }))));
});

async function findClashes({ classId, day, period, teacherId }, excludeId) {
  const slotTaken = await db.find('timetable', (e) => e.id !== excludeId && e.classId === classId && e.day === day && e.period === period);
  let teacherClash = null;
  if (teacherId) {
    teacherClash = await db.find('timetable', (e) => e.id !== excludeId && e.teacherId === teacherId && e.day === day && e.period === period);
  }
  return { slotTaken, teacherClash };
}

router.post('/', roleRequired('admin'), async (req, res) => {
  const { classId, day, period, subject, teacherId } = req.body || {};
  if (!classId || !day || !period || !subject) {
    return res.status(400).json({ error: 'Class, day, period and subject are required.' });
  }
  const { slotTaken, teacherClash } = await findClashes({ classId, day, period: Number(period), teacherId });
  if (slotTaken) return res.status(409).json({ error: 'That slot already has a lesson for this class.' });
  if (teacherClash) {
    const where = (await db.get('classes', teacherClash.classId))?.name || 'another class';
    const who = (await db.get('teachers', teacherId))?.name || 'That teacher';
    return res.status(409).json({ error: `${who} is already teaching ${where} at that time.` });
  }
  const entry = await db.insert('timetable', { classId, day, period: Number(period), subject, teacherId: teacherId || null });
  res.status(201).json(await decorate(entry));
});

router.put('/:id', roleRequired('admin'), async (req, res) => {
  const existing = await db.get('timetable', req.params.id);
  if (!existing) return res.status(404).json({ error: 'Lesson not found.' });
  const merged = { ...existing, ...req.body, period: Number(req.body?.period ?? existing.period) };
  const { teacherClash } = await findClashes(merged, req.params.id);
  if (teacherClash) {
    const where = (await db.get('classes', teacherClash.classId))?.name || 'another class';
    const who = (await db.get('teachers', merged.teacherId))?.name || 'That teacher';
    return res.status(409).json({ error: `${who} is already teaching ${where} at that time.` });
  }
  res.json(await decorate(await db.update('timetable', req.params.id, merged)));
});

router.delete('/:id', roleRequired('admin'), async (req, res) => {
  const ok = await db.remove('timetable', req.params.id);
  if (!ok) return res.status(404).json({ error: 'Lesson not found.' });
  res.json({ ok: true });
});

export default router;
