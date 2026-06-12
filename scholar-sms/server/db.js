import { createClient } from '@libsql/client';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// In production (Vercel) set TURSO_DATABASE_URL + TURSO_AUTH_TOKEN.
// In dev/test it falls back to a local SQLite file (or DB_PATH).
const url =
  process.env.TURSO_DATABASE_URL ||
  (process.env.DB_PATH ? `file:${process.env.DB_PATH}` : `file:${path.join(__dirname, 'scholar.db')}`);
const authToken = process.env.TURSO_AUTH_TOKEN;

const client = createClient(authToken ? { url, authToken } : { url });

const SCHEMA = {
  users: { cols: ['id', 'role', 'name', 'email', 'passwordHash', 'studentId', 'createdAt'], ints: [], bools: [] },
  teachers: { cols: ['id', 'name', 'email', 'subject', 'phone', 'createdAt'], ints: [], bools: [] },
  classes: { cols: ['id', 'name', 'grade', 'teacherId', 'room', 'capacity', 'createdAt'], ints: ['capacity'], bools: [] },
  students: { cols: ['id', 'name', 'classId', 'guardian', 'gender', 'status', 'createdAt'], ints: [], bools: [] },
  fees: { cols: ['id', 'studentId', 'term', 'total', 'paid', 'status', 'createdAt'], ints: ['total', 'paid'], bools: [] },
  announcements: { cols: ['id', 'title', 'body', 'authorId', 'authorName', 'pinned', 'createdAt'], ints: [], bools: ['pinned'] },
  attendance: { cols: ['id', 'studentId', 'classId', 'date', 'status', 'createdAt'], ints: [], bools: [] },
  grades: { cols: ['id', 'studentId', 'classId', 'subject', 'score', 'term', 'createdAt'], ints: ['score'], bools: [] },
  timetable: { cols: ['id', 'classId', 'day', 'period', 'subject', 'teacherId', 'createdAt'], ints: ['period'], bools: [] },
  exams: { cols: ['id', 'classId', 'subject', 'date', 'startTime', 'durationMins', 'venue', 'createdAt'], ints: ['durationMins'], bools: [] },
  payments: { cols: ['id', 'receiptNo', 'feeId', 'studentId', 'amount', 'method', 'term', 'balanceAfter', 'createdAt'], ints: ['amount', 'balanceAfter'], bools: [] },
};

export async function initDb() {
  for (const [table, def] of Object.entries(SCHEMA)) {
    const colDefs = def.cols.map((c) => {
      if (c === 'id') return 'id TEXT PRIMARY KEY';
      if (def.ints.includes(c) || def.bools.includes(c)) return `${c} INTEGER`;
      return `${c} TEXT`;
    });
    await client.execute(`CREATE TABLE IF NOT EXISTS ${table} (${colDefs.join(', ')})`);
  }
}

function genId() {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
}

function deserialize(table, row) {
  if (!row) return null;
  const def = SCHEMA[table];
  const out = {};
  for (const c of def.cols) {
    if (def.bools.includes(c)) out[c] = !!row[c];
    else out[c] = row[c];
  }
  return out;
}

function serialize(table, record) {
  const def = SCHEMA[table];
  const cols = [];
  const values = [];
  for (const c of def.cols) {
    if (!(c in record)) continue;
    cols.push(c);
    let v = record[c];
    if (def.bools.includes(c)) v = v ? 1 : 0;
    else if (def.ints.includes(c)) v = Number(v) || 0;
    if (v === undefined) v = null;
    values.push(v);
  }
  return { cols, values };
}

export const db = {
  raw: client,

  async exists() {
    const r = await client.execute('SELECT COUNT(*) AS n FROM users');
    return Number(r.rows[0].n) > 0;
  },
  async count(table) {
    const r = await client.execute(`SELECT COUNT(*) AS n FROM ${table}`);
    return Number(r.rows[0].n);
  },
  async init(seedData) {
    const stmts = [];
    for (const [table, rows] of Object.entries(seedData)) {
      for (const record of rows) {
        const { cols, values } = serialize(table, record);
        const placeholders = cols.map(() => '?').join(', ');
        stmts.push({ sql: `INSERT INTO ${table} (${cols.join(', ')}) VALUES (${placeholders})`, args: values });
      }
    }
    if (stmts.length) await client.batch(stmts, 'write');
  },
  async all(table) {
    const r = await client.execute(`SELECT * FROM ${table}`);
    return r.rows.map((row) => deserialize(table, row));
  },
  async find(table, predicate) {
    return (await this.all(table)).find(predicate);
  },
  async filter(table, predicate) {
    return (await this.all(table)).filter(predicate);
  },
  async get(table, id) {
    const r = await client.execute({ sql: `SELECT * FROM ${table} WHERE id = ?`, args: [id] });
    return deserialize(table, r.rows[0]);
  },
  async insert(table, record) {
    const row = { id: genId(), createdAt: new Date().toISOString(), ...record };
    const { cols, values } = serialize(table, row);
    const placeholders = cols.map(() => '?').join(', ');
    await client.execute({ sql: `INSERT INTO ${table} (${cols.join(', ')}) VALUES (${placeholders})`, args: values });
    return this.get(table, row.id);
  },
  async update(table, id, patch) {
    const existing = await this.get(table, id);
    if (!existing) return null;
    const { cols, values } = serialize(table, { ...patch });
    const editable = cols.map((c, i) => [c, values[i]]).filter(([c]) => c !== 'id');
    if (editable.length === 0) return existing;
    const set = editable.map(([c]) => `${c} = ?`).join(', ');
    await client.execute({ sql: `UPDATE ${table} SET ${set} WHERE id = ?`, args: [...editable.map(([, v]) => v), id] });
    return this.get(table, id);
  },
  async remove(table, id) {
    const r = await client.execute({ sql: `DELETE FROM ${table} WHERE id = ?`, args: [id] });
    return Number(r.rowsAffected) > 0;
  },
};
