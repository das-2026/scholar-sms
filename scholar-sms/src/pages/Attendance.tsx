import { useEffect, useState } from 'react';
import { Check, X, Clock, Save, CalendarCheck } from 'lucide-react';
import { http } from '../api';
import { useAuth } from '../auth';
import { useToast, initials } from '../components/ui';

type Row = { id: string; name: string; status: string };
const OPTIONS = [
  { key: 'Present', icon: Check, tone: 'var(--emerald)', bg: 'var(--emerald-soft)' },
  { key: 'Late', icon: Clock, tone: 'var(--amber)', bg: 'var(--amber-soft)' },
  { key: 'Absent', icon: X, tone: 'var(--rose)', bg: 'var(--rose-soft)' },
];

export default function Attendance() {
  const { user } = useAuth();
  const toast = useToast();
  const canMark = user!.role === 'admin' || user!.role === 'teacher';

  const [classes, setClasses] = useState<any[]>([]);
  const [classId, setClassId] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [rows, setRows] = useState<Row[]>([]);
  const [summary, setSummary] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    http.get('/classes').then((c) => { setClasses(c); if (c[0]) setClassId(c[0].id); });
    http.get('/attendance/summary').then(setSummary).catch(() => {});
  }, []);

  const loadRoster = () => {
    if (!classId) return;
    setLoading(true);
    http.get(`/attendance/roster?classId=${classId}&date=${date}`)
      .then((d) => { setRows(d.students); setDirty(false); })
      .finally(() => setLoading(false));
  };
  useEffect(loadRoster, [classId, date]);

  const setStatus = (id: string, status: string) => {
    if (!canMark) return;
    setRows((r) => r.map((row) => (row.id === id ? { ...row, status } : row)));
    setDirty(true);
  };
  const markAll = (status: string) => {
    if (!canMark) return;
    setRows((r) => r.map((row) => ({ ...row, status })));
    setDirty(true);
  };

  const save = async () => {
    try {
      const records = rows.filter((r) => r.status !== 'Unmarked').map((r) => ({ studentId: r.id, status: r.status }));
      await http.post('/attendance', { classId, date, records });
      toast('Register saved.');
      setDirty(false);
      http.get('/attendance/summary').then(setSummary).catch(() => {});
    } catch (e: any) { toast(e.message, true); }
  };

  const counts = OPTIONS.map((o) => ({ ...o, n: rows.filter((r) => r.status === o.key).length }));

  return (
    <div>
      <div className="card card-pad" style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', gap: 16, alignItems: 'flex-end', flexWrap: 'wrap' }}>
          <div className="field" style={{ marginBottom: 0, minWidth: 200 }}>
            <label>Class</label>
            <select className="input" value={classId} onChange={(e) => setClassId(e.target.value)}>
              {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div className="field" style={{ marginBottom: 0 }}>
            <label>Date</label>
            <input className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <div style={{ flex: 1 }} />
          <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
            {counts.map((c) => (
              <span key={c.key} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: 'var(--muted)' }}>
                <span className="dot" style={{ background: c.tone }} /> {c.key} <strong className="mono" style={{ color: 'var(--ink)' }}>{c.n}</strong>
              </span>
            ))}
          </div>
        </div>
      </div>

      {canMark && rows.length > 0 && (
        <div className="section-head">
          <div style={{ display: 'flex', gap: 8 }}>
            <span style={{ fontSize: 13, color: 'var(--muted)', alignSelf: 'center' }}>Mark all:</span>
            {OPTIONS.map((o) => (
              <button key={o.key} className="btn btn-ghost btn-sm" onClick={() => markAll(o.key)}>{o.key}</button>
            ))}
          </div>
          <button className="btn btn-primary btn-sm" onClick={save} disabled={!dirty}><Save size={15} /> {dirty ? 'Save register' : 'Saved'}</button>
        </div>
      )}

      <div className="tbl-wrap cards">
        <table className="tbl">
          <thead><tr><th>Student</th><th style={{ textAlign: 'right' }}>Status</th></tr></thead>
          <tbody>
            {loading && <tr><td colSpan={2} className="empty">Loading register…</td></tr>}
            {!loading && rows.length === 0 && <tr><td colSpan={2} className="empty"><CalendarCheck size={22} style={{ opacity: 0.4 }} /><p>No students in this class yet.</p></td></tr>}
            {rows.map((r) => (
              <tr key={r.id}>
                <td>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div className="avatar">{initials(r.name)}</div>
                    <span className="row-name">{r.name}</span>
                  </div>
                </td>
                <td className="cell-actions">
                  <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                    {OPTIONS.map((o) => {
                      const active = r.status === o.key;
                      return (
                        <button
                          key={o.key}
                          onClick={() => setStatus(r.id, o.key)}
                          disabled={!canMark}
                          title={o.key}
                          style={{
                            display: 'flex', alignItems: 'center', gap: 5, padding: '5px 11px', borderRadius: 7,
                            border: `1px solid ${active ? o.tone : 'var(--line-strong)'}`,
                            background: active ? o.bg : 'transparent',
                            color: active ? o.tone : 'var(--faint)',
                            fontSize: 12.5, fontWeight: 500, cursor: canMark ? 'pointer' : 'default',
                          }}
                        >
                          <o.icon size={13} /> {o.key}
                        </button>
                      );
                    })}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {summary.length > 0 && (
        <div style={{ marginTop: 24 }}>
          <div className="section-head"><span className="section-title">Present rate by class</span></div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 14 }}>
            {summary.map((s) => (
              <div className="card card-pad" key={s.classId}>
                <div style={{ fontSize: 13.5, fontWeight: 500, marginBottom: 10 }}>{s.className}</div>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
                  <span className="serif" style={{ fontSize: 26, fontWeight: 600 }}>{s.rate == null ? '—' : `${s.rate}%`}</span>
                  <span style={{ fontSize: 12, color: 'var(--faint)' }}>{s.recorded} records</span>
                </div>
                <div className="progress" style={{ marginTop: 10 }}><span style={{ width: `${s.rate || 0}%` }} /></div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
