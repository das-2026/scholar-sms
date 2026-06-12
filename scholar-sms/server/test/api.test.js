import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';
import os from 'node:os';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const serverEntry = path.resolve(__dirname, '../index.js');
const PORT = 4319;
const BASE = `http://localhost:${PORT}/api`;
const DB_PATH = path.join(os.tmpdir(), `scholar-test-${Date.now()}.db`);

let proc;

function api(p, { token, method = 'GET', body } = {}) {
  return fetch(`${BASE}${p}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
}
async function login(email, password) {
  const res = await api('/auth/login', { method: 'POST', body: { email, password } });
  const data = await res.json();
  return data.token;
}

before(async () => {
  proc = spawn('node', ['--disable-warning=ExperimentalWarning', serverEntry], {
    env: { ...process.env, NODE_ENV: 'production', PORT: String(PORT), DB_PATH, JWT_SECRET: 'test-secret' },
    stdio: 'ignore',
  });
  // Wait for health
  for (let i = 0; i < 50; i++) {
    try {
      const r = await fetch(`${BASE}/health`);
      if (r.ok) return;
    } catch { /* not up yet */ }
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error('Server did not start in time');
});

after(() => {
  if (proc) proc.kill();
  for (const f of [DB_PATH, `${DB_PATH}-shm`, `${DB_PATH}-wal`]) {
    try { fs.unlinkSync(f); } catch { /* ignore */ }
  }
});

test('health check responds', async () => {
  const res = await fetch(`${BASE}/health`);
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { status: 'ok' });
});

test('all four demo roles can log in', async () => {
  for (const [email, password] of [
    ['admin@scholar.edu', 'admin123'],
    ['teacher@scholar.edu', 'teacher123'],
    ['student@scholar.edu', 'student123'],
    ['parent@scholar.edu', 'parent123'],
  ]) {
    const token = await login(email, password);
    assert.ok(token, `expected a token for ${email}`);
  }
});

test('bad credentials are rejected with 401', async () => {
  const res = await api('/auth/login', { method: 'POST', body: { email: 'admin@scholar.edu', password: 'wrong' } });
  assert.equal(res.status, 401);
});

test('protected routes require a token (401)', async () => {
  const res = await api('/dashboard');
  assert.equal(res.status, 401);
});

test('admin can create, update and delete a student', async () => {
  const token = await login('admin@scholar.edu', 'admin123');
  const created = await (await api('/students', { token, method: 'POST', body: { name: 'Test Pupil', classId: 'c1' } })).json();
  assert.ok(created.id);
  assert.equal(created.className, 'JHS 1 - Gold');

  const updated = await (await api(`/students/${created.id}`, { token, method: 'PUT', body: { status: 'On leave' } })).json();
  assert.equal(updated.status, 'On leave');

  const del = await api(`/students/${created.id}`, { token, method: 'DELETE' });
  assert.equal(del.status, 200);
});

test('students cannot delete (403)', async () => {
  const token = await login('student@scholar.edu', 'student123');
  const res = await api('/students/s2', { token, method: 'DELETE' });
  assert.equal(res.status, 403);
});

test('parents are blocked from staff data but see their own portal', async () => {
  const token = await login('parent@scholar.edu', 'parent123');
  for (const p of ['/students', '/dashboard', '/timetable', '/exams', '/fees']) {
    assert.equal((await api(p, { token })).status, 403, `parent should be 403 on ${p}`);
  }
  const overview = await api('/portal/overview', { token });
  assert.equal(overview.status, 200);
  const data = await overview.json();
  assert.equal(data.child.name, 'Kofi Asante');
  assert.ok(Array.isArray(data.grades.items));

  // Guardians may still read announcements.
  assert.equal((await api('/announcements', { token })).status, 200);
});

test('non-parents cannot use the guardian portal (403)', async () => {
  const token = await login('teacher@scholar.edu', 'teacher123');
  assert.equal((await api('/portal/overview', { token })).status, 403);
});

test('report card computes a WAEC grade and average', async () => {
  const token = await login('admin@scholar.edu', 'admin123');
  const report = await (await api('/grades/report/s1', { token })).json();
  assert.ok(report.average > 0 && report.average <= 100);
  assert.ok(report.overall.grade);
  assert.ok(report.items.every((g) => g.grade && g.remark));
});

test('timetable blocks teacher double-booking (409)', async () => {
  const token = await login('admin@scholar.edu', 'admin123');
  // t1 teaches c1 on Monday period 1 in the seed. Free c3 Mon P1, then try to book t1 there.
  const c3 = await (await api('/timetable?classId=c3', { token })).json();
  const slot = c3.find((e) => e.day === 'Monday' && e.period === 1);
  if (slot) await api(`/timetable/${slot.id}`, { token, method: 'DELETE' });
  const res = await api('/timetable', { token, method: 'POST', body: { classId: 'c3', day: 'Monday', period: 1, subject: 'Mathematics', teacherId: 't1' } });
  assert.equal(res.status, 409);
});

test('exams block a venue double-booking (409)', async () => {
  const token = await login('admin@scholar.edu', 'admin123');
  // Seed: c1 sits Mathematics on 2026-06-22 09:00 in Main Hall. Booking Main Hall again, same time, overlapping → clash.
  const res = await api('/exams', { token, method: 'POST', body: { classId: 'c2', subject: 'English Language', date: '2026-06-22', startTime: '09:30', durationMins: 60, venue: 'Main Hall' } });
  assert.equal(res.status, 409);
});

test('exams allow a non-conflicting booking (201)', async () => {
  const token = await login('admin@scholar.edu', 'admin123');
  const res = await api('/exams', { token, method: 'POST', body: { classId: 'c2', subject: 'ICT', date: '2026-06-26', startTime: '09:00', durationMins: 90, venue: 'Library' } });
  assert.equal(res.status, 201);
});

test('bulk CSV import creates students and maps class by name', async () => {
  const token = await login('admin@scholar.edu', 'admin123');
  const before = (await (await api('/students', { token })).json()).length;
  const rows = [
    { name: 'Imported One', class: 'JHS 1 - Gold', gender: 'Female', guardian: 'Test family', status: 'Active' },
    { name: 'Imported Two', class: 'JHS 2 - Emerald' },
    { name: '', class: 'JHS 1 - Gold' }, // skipped: no name
  ];
  const res = await api('/students/import', { token, method: 'POST', body: { rows } });
  assert.equal(res.status, 200);
  const { imported, skipped } = await res.json();
  assert.equal(imported, 2);
  assert.equal(skipped.length, 1);

  const after = await (await api('/students', { token })).json();
  assert.equal(after.length, before + 2);
  const one = after.find((s) => s.name === 'Imported One');
  assert.equal(one.className, 'JHS 1 - Gold');
});

test('non-admins cannot bulk import (403)', async () => {
  const token = await login('teacher@scholar.edu', 'teacher123');
  const res = await api('/students/import', { token, method: 'POST', body: { rows: [{ name: 'X' }] } });
  assert.equal(res.status, 403);
});

test('recording a payment issues a receipt and reduces the balance', async () => {
  const token = await login('admin@scholar.edu', 'admin123');
  const fees = await (await api('/fees', { token })).json();
  const target = fees.find((f) => f.balance > 0);
  assert.ok(target, 'expected at least one fee with a balance');

  const res = await api(`/fees/${target.id}/pay`, { token, method: 'POST', body: { amount: 100, method: 'Mobile Money' } });
  assert.equal(res.status, 200);
  const { fee, receipt } = await res.json();
  assert.match(receipt.receiptNo, /^RCP-\d{4}$/);
  assert.equal(receipt.amount, 100);
  assert.equal(receipt.method, 'Mobile Money');
  assert.equal(fee.balance, target.balance - 100);

  // The receipt is retrievable and listed.
  const single = await (await api(`/fees/payments/${receipt.id}`, { token })).json();
  assert.equal(single.receiptNo, receipt.receiptNo);
  const list = await (await api('/fees/payments', { token })).json();
  assert.ok(list.some((p) => p.id === receipt.id));
});

