import { Router } from 'express';
import { db } from '../db.js';
import { authRequired, roleRequired } from '../auth.js';

const router = Router();
router.use(authRequired);
router.use(roleRequired('admin', 'teacher', 'student'));

async function withClass(student) {
  const cls = await db.get('classes', student.classId);
  return { ...student, className: cls ? cls.name : '—' };
}

router.get('/', async (req, res) => {
  let list = await db.all('students');
  if (req.query.classId) list = list.filter((s) => s.classId === req.query.classId);
  res.json(await Promise.all(list.map(withClass)));
});

router.post('/import', roleRequired('admin'), async (req, res) => {
  const rows = Array.isArray(req.body?.rows) ? req.body.rows : null;
  if (!rows) return res.status(400).json({ error: 'Expected a list of rows to import.' });
  const classes = await db.all('classes');
  let imported = 0;
  const skipped = [];
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const name = (row.name || '').trim();
    if (!name) { skipped.push({ row: i + 1, reason: 'missing name' }); continue; }
    const className = (row.class || row.className || '').trim().toLowerCase();
    const cls = className ? classes.find((c) => c.name.toLowerCase() === className) : null;
    await db.insert('students', {
      name,
      classId: cls ? cls.id : null,
      guardian: (row.guardian || '').trim(),
      gender: (row.gender || '').trim(),
      status: (row.status || 'Active').trim() || 'Active',
    });
    imported += 1;
  }
  res.json({ imported, skipped });
});

router.get('/:id', async (req, res) => {
  const s = await db.get('students', req.params.id);
  if (!s) return res.status(404).json({ error: 'Student not found.' });
  res.json(await withClass(s));
});

router.post('/', roleRequired('admin', 'teacher'), async (req, res) => {
  const { name, classId, guardian, gender, status } = req.body || {};
  if (!name) return res.status(400).json({ error: 'A student name is required.' });
  const s = await db.insert('students', { name, classId: classId || null, guardian: guardian || '', gender: gender || '', status: status || 'Active' });
  res.status(201).json(await withClass(s));
});

router.put('/:id', roleRequired('admin', 'teacher'), async (req, res) => {
  const updated = await db.update('students', req.params.id, req.body || {});
  if (!updated) return res.status(404).json({ error: 'Student not found.' });
  res.json(await withClass(updated));
});

router.delete('/:id', roleRequired('admin'), async (req, res) => {
  const ok = await db.remove('students', req.params.id);
  if (!ok) return res.status(404).json({ error: 'Student not found.' });
  res.json({ ok: true });
});

export default router;
