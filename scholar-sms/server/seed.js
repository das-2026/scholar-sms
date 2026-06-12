import { db } from './db.js';
import { hashPassword } from './auth.js';

export async function seedIfEmpty() {
  if (await db.count('users') > 0) return;

  const now = new Date().toISOString();
  const _seed = {};
  const ins = (table, rows) => { (_seed[table] ||= []).push(...rows.map((r) => ({ ...r, createdAt: now }))); };

  ins('users', [
    { id: 'u_admin', role: 'admin', name: 'Ama Mensah', email: 'admin@scholar.edu', passwordHash: hashPassword('admin123') },
    { id: 'u_teacher', role: 'teacher', name: 'Kwesi Owusu', email: 'teacher@scholar.edu', passwordHash: hashPassword('teacher123') },
    { id: 'u_student', role: 'student', name: 'Efua Boateng', email: 'student@scholar.edu', passwordHash: hashPassword('student123') },
    { id: 'u_parent', role: 'parent', name: 'Yaa Asante', email: 'parent@scholar.edu', passwordHash: hashPassword('parent123'), studentId: 's1' },
  ]);

  ins('teachers', [
    { id: 't1', name: 'Kwesi Owusu', email: 'k.owusu@scholar.edu', subject: 'Mathematics', phone: '+233 24 111 2233' },
    { id: 't2', name: 'Adwoa Sarpong', email: 'a.sarpong@scholar.edu', subject: 'English Language', phone: '+233 24 222 3344' },
    { id: 't3', name: 'Yaw Antwi', email: 'y.antwi@scholar.edu', subject: 'Integrated Science', phone: '+233 24 333 4455' },
    { id: 't4', name: 'Akosua Frimpong', email: 'a.frimpong@scholar.edu', subject: 'Social Studies', phone: '+233 24 444 5566' },
  ]);

  const classes = [
    { id: 'c1', name: 'JHS 1 - Gold', grade: 'JHS 1', teacherId: 't1', room: 'Block A · 12', capacity: 40 },
    { id: 'c2', name: 'JHS 2 - Emerald', grade: 'JHS 2', teacherId: 't3', room: 'Block A · 14', capacity: 38 },
    { id: 'c3', name: 'JHS 3 - Sapphire', grade: 'JHS 3', teacherId: 't2', room: 'Block B · 03', capacity: 36 },
  ];
  ins('classes', classes);

  const firstNames = ['Kofi', 'Abena', 'Kojo', 'Esi', 'Yaw', 'Akua', 'Kwabena', 'Adjoa', 'Fiifi', 'Maame', 'Nana', 'Araba', 'Ebo', 'Afia', 'Kwame', 'Serwaa'];
  const lastNames = ['Asante', 'Mensah', 'Boateng', 'Owusu', 'Addai', 'Bediako', 'Agyeman', 'Darko', 'Appiah', 'Quaye', 'Tetteh', 'Amankwah'];
  const students = [];
  for (let i = 0; i < 24; i++) {
    const cls = classes[i % classes.length];
    students.push({
      id: `s${i + 1}`,
      name: `${firstNames[i % firstNames.length]} ${lastNames[(i * 3) % lastNames.length]}`,
      classId: cls.id,
      guardian: `${lastNames[(i + 4) % lastNames.length]} family`,
      gender: i % 2 === 0 ? 'Female' : 'Male',
      status: i % 7 === 0 ? 'On leave' : 'Active',
    });
  }
  ins('students', students);

  const feeRows = students.map((s, i) => {
    const total = 1200;
    const paid = i % 5 === 0 ? 0 : i % 3 === 0 ? 600 : 1200;
    return { id: `f${i + 1}`, studentId: s.id, term: 'Term 2, 2025/26', total, paid, status: paid >= total ? 'Paid' : paid > 0 ? 'Partial' : 'Unpaid' };
  });
  ins('fees', feeRows);

  // Issue a receipt for every fee that has already been (part-)paid.
  let rcp = 1;
  ins('payments', feeRows.filter((f) => f.paid > 0).map((f) => ({
    id: `p${rcp}`,
    receiptNo: `RCP-${String(rcp++).padStart(4, '0')}`,
    feeId: f.id,
    studentId: f.studentId,
    amount: f.paid,
    method: 'Cash',
    term: f.term,
    balanceAfter: f.total - f.paid,
  })));

  ins('announcements', [
    { id: 'a1', title: 'Mid-term reports are ready', body: 'Term 2 progress reports are now available for all classes. Guardians can collect printed copies from the front office.', authorId: 'u_admin', authorName: 'Ama Mensah', pinned: true },
    { id: 'a2', title: 'Inter-house athletics — Friday', body: 'The annual athletics meet takes place this Friday from 8am at the main field. Students should wear house colours.', authorId: 'u_teacher', authorName: 'Kwesi Owusu', pinned: false },
    { id: 'a3', title: 'Science fair registration open', body: 'JHS 2 and JHS 3 students may register project ideas for the science fair with Mr. Antwi by end of week.', authorId: 'u_admin', authorName: 'Ama Mensah', pinned: false },
  ]);

  // --- Grades: scores per subject for the first 9 students ---
  const subjects = ['Mathematics', 'English Language', 'Integrated Science', 'Social Studies'];
  const grades = [];
  let gi = 1;
  students.slice(0, 9).forEach((s, idx) => {
    subjects.forEach((subject, j) => {
      const score = 58 + ((idx * 7 + j * 11) % 38); // 58–95 spread
      grades.push({ id: `g${gi++}`, studentId: s.id, subject, score, term: 'Term 2, 2025/26' });
    });
  });
  ins('grades', grades);

  // --- Attendance: today's register for JHS 1 - Gold ---
  const today = new Date().toISOString().slice(0, 10);
  const c1Students = students.filter((s) => s.classId === 'c1');
  ins('attendance', c1Students.map((s, i) => ({
    id: `at${i + 1}`,
    studentId: s.id,
    classId: 'c1',
    date: today,
    status: i % 9 === 0 ? 'Absent' : i % 5 === 0 ? 'Late' : 'Present',
  })));

  // --- Timetable: a clash-free week (each subject maps to one teacher) ---
  const subjectTeacher = [
    { subject: 'Mathematics', teacherId: 't1' },
    { subject: 'English Language', teacherId: 't2' },
    { subject: 'Integrated Science', teacherId: 't3' },
    { subject: 'Social Studies', teacherId: 't4' },
  ];
  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
  const timetable = [];
  let tt = 1;
  days.forEach((day, di) => {
    for (let period = 1; period <= 6; period++) {
      const k = di * 6 + (period - 1);
      classes.forEach((cls, ci) => {
        // Rotate so the three classes never share a subject (or teacher) in the same slot.
        const st = subjectTeacher[(k + ci) % subjectTeacher.length];
        timetable.push({ id: `tt${tt++}`, classId: cls.id, day, period, subject: st.subject, teacherId: st.teacherId });
      });
    }
  });
  ins('timetable', timetable);

  // --- Exams: an end-of-term exam week (clash-free: each class in its own venue) ---
  const examSubjects = ['Mathematics', 'English Language', 'Integrated Science', 'Social Studies'];
  const examDates = ['2026-06-22', '2026-06-23', '2026-06-24', '2026-06-25'];
  const classVenue = { c1: 'Main Hall', c2: 'Block A Hall', c3: 'Science Lab' };
  const exams = [];
  let ex = 1;
  classes.forEach((cls) => {
    examSubjects.forEach((subject, sj) => {
      exams.push({
        id: `ex${ex++}`,
        classId: cls.id,
        subject,
        date: examDates[sj],
        startTime: '09:00',
        durationMins: 120,
        venue: classVenue[cls.id] || 'Main Hall',
      });
    });
  });
  ins('exams', exams);

  await db.init(_seed);
  console.log('Seeded database with demo data.');
}
