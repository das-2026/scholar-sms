import { Router } from 'express';
import { db } from '../db.js';
import { authRequired, roleRequired } from '../auth.js';

const router = Router();
router.use(authRequired);
router.use(roleRequired('admin', 'teacher', 'student'));

export const VENUES = ['Main Hall', 'Block A Hall', 'Science Lab', 'Library'];

const toMins = (t) => { const [h, m] = String(t).split(':').map(Number); return h * 60 + (m || 0); };
const overlaps = (aStart, aDur, bStart, bDur) => aStart < bStart + bDur && bStart < aStart + aDur;
function minsToTime(m) { const h = Math.floor(m / 60); const mm = m % 60; return `${String(h).padStart(2, '0')}:${String(mm).padStart(2, '0')}`; }

async function decorate(e) {
  const cls = await db.get('classes', e.classId);
  return { ...e, className: cls ? cls.name : '—', endTime: minsToTime(toMins(e.startTime) + e.durationMins) };
}

router.get('/meta', (_req, res) => res.json({ venues: VENUES }));

router.get('/', async (req, res) => {
  let list = await db.all('exams');
  if (req.query.classId) list = list.filter((e) => e.classId === req.query.classId);
  list.sort((a, b) => (a.date === b.date ? toMins(a.startTime) - toMins(b.startTime) : a.date < b.date ? -1 : 1));
  res.json(await Promise.all(list.map(decorate)));
});

async function findClash({ date, startTime, durationMins, venue, classId }, excludeId) {
  const start = toMins(startTime);
  const dur = Number(durationMins) || 0;
  return db.find('exams', (e) => {
    if (e.id === excludeId || e.date !== date) return false;
    if (!overlaps(start, dur, toMins(e.startTime), e.durationMins)) return false;
    return e.venue === venue || e.classId === classId;
  });
}

router.post('/', roleRequired('admin'), async (req, res) => {
  const { classId, subject, date, startTime, durationMins, venue } = req.body || {};
  if (!classId || !subject || !date || !startTime || !venue) {
    return res.status(400).json({ error: 'Class, subject, date, start time and venue are required.' });
  }
  const dur = Number(durationMins) || 60;
  const clash = await findClash({ date, startTime, durationMins: dur, venue, classId });
  if (clash) {
    const reason = clash.venue === venue ? `${venue} is already booked for ${clash.subject} at that time.` : `${(await decorate(clash)).className} already has ${clash.subject} scheduled then.`;
    return res.status(409).json({ error: reason });
  }
  const exam = await db.insert('exams', { classId, subject, date, startTime, durationMins: dur, venue });
  res.status(201).json(await decorate(exam));
});

router.put('/:id', roleRequired('admin'), async (req, res) => {
  const existing = await db.get('exams', req.params.id);
  if (!existing) return res.status(404).json({ error: 'Exam not found.' });
  const merged = { ...existing, ...req.body, durationMins: Number(req.body?.durationMins ?? existing.durationMins) };
  const clash = await findClash(merged, req.params.id);
  if (clash) {
    const reason = clash.venue === merged.venue ? `${merged.venue} is already booked for ${clash.subject} at that time.` : `${(await decorate(clash)).className} already has ${clash.subject} scheduled then.`;
    return res.status(409).json({ error: reason });
  }
  res.json(await decorate(await db.update('exams', req.params.id, merged)));
});

router.delete('/:id', roleRequired('admin'), async (req, res) => {
  const ok = await db.remove('exams', req.params.id);
  if (!ok) return res.status(404).json({ error: 'Exam not found.' });
  res.json({ ok: true });
});

export default router;
