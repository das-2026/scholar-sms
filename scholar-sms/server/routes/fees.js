import { Router } from 'express';
import { db } from '../db.js';
import { authRequired, roleRequired } from '../auth.js';

const router = Router();
router.use(authRequired);
router.use(roleRequired('admin', 'teacher', 'student'));

async function decorate(fee) {
  const student = await db.get('students', fee.studentId);
  return { ...fee, studentName: student ? student.name : '—', balance: Math.max(0, fee.total - fee.paid) };
}

async function decoratePayment(p) {
  const student = await db.get('students', p.studentId);
  const cls = student ? await db.get('classes', student.classId) : null;
  return { ...p, studentName: student ? student.name : '—', className: cls ? cls.name : '—' };
}

async function nextReceiptNo() {
  const n = (await db.count('payments')) + 1;
  return `RCP-${String(n).padStart(4, '0')}`;
}

router.get('/', async (_req, res) => {
  res.json(await Promise.all((await db.all('fees')).map(decorate)));
});

router.get('/payments', async (_req, res) => {
  const list = (await db.all('payments')).sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  res.json(await Promise.all(list.map(decoratePayment)));
});

router.get('/payments/:id', async (req, res) => {
  const p = await db.get('payments', req.params.id);
  if (!p) return res.status(404).json({ error: 'Receipt not found.' });
  res.json(await decoratePayment(p));
});

router.post('/:id/pay', roleRequired('admin'), async (req, res) => {
  const fee = await db.get('fees', req.params.id);
  if (!fee) return res.status(404).json({ error: 'Fee record not found.' });
  const amount = Number(req.body?.amount);
  if (!amount || amount <= 0) return res.status(400).json({ error: 'Enter a payment amount greater than zero.' });

  const paid = Math.min(fee.total, fee.paid + amount);
  const applied = paid - fee.paid;
  const status = paid >= fee.total ? 'Paid' : paid > 0 ? 'Partial' : 'Unpaid';
  const updated = await db.update('fees', fee.id, { paid, status });

  const receipt = await db.insert('payments', {
    receiptNo: await nextReceiptNo(),
    feeId: fee.id,
    studentId: fee.studentId,
    amount: applied,
    method: req.body?.method || 'Cash',
    term: fee.term,
    balanceAfter: Math.max(0, fee.total - paid),
  });

  res.json({ fee: await decorate(updated), receipt: await decoratePayment(receipt) });
});

export default router;
