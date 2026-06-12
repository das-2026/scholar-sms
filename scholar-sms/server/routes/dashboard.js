import { Router } from 'express';
import { db } from '../db.js';
import { authRequired, roleRequired } from '../auth.js';

const router = Router();
router.use(authRequired);
router.use(roleRequired('admin', 'teacher', 'student'));

router.get('/', async (_req, res) => {
  const [students, teachers, classes, fees, announcements] = await Promise.all([
    db.all('students'), db.all('teachers'), db.all('classes'), db.all('fees'), db.all('announcements'),
  ]);

  const collected = fees.reduce((sum, f) => sum + f.paid, 0);
  const billed = fees.reduce((sum, f) => sum + f.total, 0);

  res.json({
    counts: {
      students: students.length,
      teachers: teachers.length,
      classes: classes.length,
      activeStudents: students.filter((s) => s.status === 'Active').length,
    },
    finance: { collected, billed, outstanding: billed - collected, collectionRate: billed ? Math.round((collected / billed) * 100) : 0 },
    byClass: classes.map((c) => ({ name: c.grade || c.name, students: students.filter((s) => s.classId === c.id).length })),
    feeStatus: ['Paid', 'Partial', 'Unpaid'].map((status) => ({ name: status, value: fees.filter((f) => f.status === status).length })),
    recentAnnouncements: announcements.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 3),
  });
});

export default router;
