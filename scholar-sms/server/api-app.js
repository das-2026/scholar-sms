import express from 'express';
import { initDb } from './db.js';
import { seedIfEmpty } from './seed.js';
import authRoutes from './routes/auth.js';
import studentRoutes from './routes/students.js';
import teacherRoutes from './routes/teachers.js';
import classRoutes from './routes/classes.js';
import feeRoutes from './routes/fees.js';
import announcementRoutes from './routes/announcements.js';
import attendanceRoutes from './routes/attendance.js';
import gradeRoutes from './routes/grades.js';
import timetableRoutes from './routes/timetable.js';
import examRoutes from './routes/exams.js';
import portalRoutes from './routes/portal.js';
import dashboardRoutes from './routes/dashboard.js';

// Initialise schema + seed once, memoised. Safe for serverless cold starts.
let readyPromise;
export function ensureReady() {
  if (!readyPromise) {
    readyPromise = (async () => {
      await initDb();
      await seedIfEmpty();
    })();
  }
  return readyPromise;
}

// Mount the JSON parser, readiness gate, and all /api routes onto an app.
export function registerApi(app) {
  app.use(express.json());
  app.use(async (_req, _res, next) => {
    try { await ensureReady(); next(); } catch (e) { next(e); }
  });

  app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));
  app.use('/api/auth', authRoutes);
  app.use('/api/students', studentRoutes);
  app.use('/api/teachers', teacherRoutes);
  app.use('/api/classes', classRoutes);
  app.use('/api/fees', feeRoutes);
  app.use('/api/announcements', announcementRoutes);
  app.use('/api/attendance', attendanceRoutes);
  app.use('/api/grades', gradeRoutes);
  app.use('/api/timetable', timetableRoutes);
  app.use('/api/exams', examRoutes);
  app.use('/api/portal', portalRoutes);
  app.use('/api/dashboard', dashboardRoutes);
  app.use('/api', (_req, res) => res.status(404).json({ error: 'Unknown endpoint.' }));
  return app;
}

export function errorHandler(err, _req, res, _next) {
  console.error(err);
  res.status(500).json({ error: 'Something went wrong on the server.' });
}

export function createApiApp() {
  const app = registerApi(express());
  app.use(errorHandler);
  return app;
}
