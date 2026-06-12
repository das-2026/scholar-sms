import { Router } from 'express';
import { db } from '../db.js';
import { authRequired } from '../auth.js';

const router = Router();
router.use(authRequired);

function parentRequired(req, res, next) {
  if (req.user.role !== 'parent') return res.status(403).json({ error: 'This area is for guardians.' });
  if (!req.user.studentId) return res.status(400).json({ error: 'No child is linked to your account yet.' });
  next();
}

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

router.get('/overview', parentRequired, async (req, res) => {
  const student = await db.get('students', req.user.studentId);
  if (!student) return res.status(404).json({ error: 'Your child’s record could not be found.' });
  const cls = await db.get('classes', student.classId);

  const gradeItems = (await db.filter('grades', (g) => g.studentId === student.id)).map((g) => ({ ...g, ...letter(g.score) }));
  const average = gradeItems.length ? Math.round(gradeItems.reduce((s, g) => s + g.score, 0) / gradeItems.length) : null;

  const marks = await db.filter('attendance', (a) => a.studentId === student.id);
  const present = marks.filter((a) => a.status === 'Present').length;
  const attendance = {
    present,
    late: marks.filter((a) => a.status === 'Late').length,
    absent: marks.filter((a) => a.status === 'Absent').length,
    total: marks.length,
    rate: marks.length ? Math.round((present / marks.length) * 100) : null,
    recent: marks.sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 6).map((a) => ({ date: a.date, status: a.status })),
  };

  const fees = (await db.filter('fees', (f) => f.studentId === student.id)).map((f) => ({ ...f, balance: Math.max(0, f.total - f.paid) }));

  res.json({
    child: { id: student.id, name: student.name, className: cls ? cls.name : '—', status: student.status },
    grades: { items: gradeItems, average, overall: average != null ? letter(average) : null },
    attendance,
    fees,
  });
});

export default router;
