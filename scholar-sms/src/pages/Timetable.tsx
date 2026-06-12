import { useEffect, useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import { http } from '../api';
import { useAuth } from '../auth';
import { Modal, useToast } from '../components/ui';

type Entry = { id: string; classId: string; day: string; period: number; subject: string; teacherId: string; teacherName: string };

// Stable tint per subject so the grid reads at a glance.
const TINTS = [
  { bg: '#e1f2ec', fg: '#0a5343' },
  { bg: '#e4eef6', fg: '#2c5d8a' },
  { bg: '#f7eed9', fg: '#946012' },
  { bg: '#efe6f4', fg: '#6b3f86' },
  { bg: '#f6e3e1', fg: '#a8403d' },
  { bg: '#e7f0e0', fg: '#4a6b2f' },
];
function tint(subject: string) {
  let h = 0;
  for (let i = 0; i < subject.length; i++) h = (h * 31 + subject.charCodeAt(i)) >>> 0;
  return TINTS[h % TINTS.length];
}

export default function Timetable() {
  const { user } = useAuth();
  const toast = useToast();
  const isAdmin = user!.role === 'admin';

  const [meta, setMeta] = useState<{ days: string[]; periods: { period: number; label: string }[] }>({ days: [], periods: [] });
  const [classes, setClasses] = useState<any[]>([]);
  const [teachers, setTeachers] = useState<any[]>([]);
  const [classId, setClassId] = useState('');
  const [entries, setEntries] = useState<Entry[]>([]);
  const [modal, setModal] = useState<{ day: string; period: number; entry?: Entry } | null>(null);
  const [form, setForm] = useState({ subject: '', teacherId: '' });

  useEffect(() => {
    http.get('/timetable/meta').then(setMeta);
    http.get('/classes').then((c) => { setClasses(c); if (c[0]) setClassId(c[0].id); });
    http.get('/teachers').then(setTeachers).catch(() => {});
  }, []);

  const load = () => { if (classId) http.get(`/timetable?classId=${classId}`).then(setEntries); };
  useEffect(load, [classId]);

  const cell = (day: string, period: number) => entries.find((e) => e.day === day && e.period === period);

  const openCell = (day: string, period: number) => {
    if (!isAdmin) return;
    const entry = cell(day, period);
    setForm({ subject: entry?.subject || '', teacherId: entry?.teacherId || teachers[0]?.id || '' });
    setModal({ day, period, entry });
  };

  const save = async () => {
    if (!form.subject.trim()) return toast('Enter a subject.', true);
    try {
      if (modal!.entry) {
        await http.put(`/timetable/${modal!.entry.id}`, { subject: form.subject, teacherId: form.teacherId, day: modal!.day, period: modal!.period });
        toast('Lesson updated.');
      } else {
        await http.post('/timetable', { classId, day: modal!.day, period: modal!.period, subject: form.subject, teacherId: form.teacherId });
        toast('Lesson added.');
      }
      setModal(null); load();
    } catch (e: any) { toast(e.message, true); }
  };

  const removeEntry = async () => {
    if (!modal?.entry) return;
    try { await http.del(`/timetable/${modal.entry.id}`); toast('Lesson removed.'); setModal(null); load(); }
    catch (e: any) { toast(e.message, true); }
  };

  const subjectOptions = Array.from(new Set([...teachers.map((t) => t.subject).filter(Boolean), 'Library', 'Physical Education', 'ICT']));

  return (
    <div>
      <div className="section-head">
        <div className="field" style={{ marginBottom: 0, minWidth: 240 }}>
          <label>Class</label>
          <select className="input" value={classId} onChange={(e) => setClassId(e.target.value)}>
            {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        {isAdmin && <span style={{ fontSize: 12.5, color: 'var(--faint)', alignSelf: 'flex-end' }}>Tap any slot to add or edit a lesson</span>}
      </div>

      <div className="card" style={{ overflow: 'hidden', overflowX: 'auto' }}>
        <div style={{ display: 'grid', gridTemplateColumns: `120px repeat(${meta.days.length}, minmax(130px, 1fr))`, minWidth: 720 }}>
          {/* header row */}
          <div style={{ padding: '12px 14px', background: '#fcfbf8', borderBottom: '1px solid var(--line)', fontSize: 11, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--faint)' }}>Time</div>
          {meta.days.map((d) => (
            <div key={d} style={{ padding: '12px 14px', background: '#fcfbf8', borderBottom: '1px solid var(--line)', borderLeft: '1px solid var(--line)', fontSize: 12.5, fontWeight: 600 }}>{d}</div>
          ))}

          {/* body rows */}
          {meta.periods.map((p) => (
            <div key={p.period} style={{ display: 'contents' }}>
              <div style={{ padding: '12px 14px', borderBottom: '1px solid var(--line)', fontSize: 12, color: 'var(--muted)' }} className="mono">{p.label}</div>
              {meta.days.map((d) => {
                const e = cell(d, p.period);
                const t = e ? tint(e.subject) : null;
                return (
                  <div
                    key={d + p.period}
                    onClick={() => openCell(d, p.period)}
                    style={{
                      borderBottom: '1px solid var(--line)', borderLeft: '1px solid var(--line)',
                      padding: 6, minHeight: 58, cursor: isAdmin ? 'pointer' : 'default',
                    }}
                  >
                    {e ? (
                      <div style={{ background: t!.bg, color: t!.fg, borderRadius: 7, padding: '8px 10px', height: '100%' }}>
                        <div style={{ fontWeight: 600, fontSize: 12.5, lineHeight: 1.25 }}>{e.subject}</div>
                        <div style={{ fontSize: 11, opacity: 0.85, marginTop: 2 }}>{e.teacherName}</div>
                      </div>
                    ) : isAdmin ? (
                      <div style={{ height: '100%', display: 'grid', placeItems: 'center', color: 'var(--line-strong)' }}><Plus size={16} /></div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {modal && (
        <Modal
          title={modal.entry ? 'Edit lesson' : 'Add lesson'}
          onClose={() => setModal(null)}
          footer={<>
            {modal.entry && <button className="btn btn-danger btn-sm" onClick={removeEntry} style={{ marginRight: 'auto' }}><Trash2 size={14} /> Remove</button>}
            <button className="btn btn-ghost btn-sm" onClick={() => setModal(null)}>Cancel</button>
            <button className="btn btn-primary btn-sm" onClick={save}>{modal.entry ? 'Save' : 'Add lesson'}</button>
          </>}
        >
          <p style={{ marginBottom: 16, color: 'var(--muted)' }}>
            {modal.day} · <span className="mono">{meta.periods.find((p) => p.period === modal.period)?.label}</span>
          </p>
          <div className="field">
            <label>Subject</label>
            <input className="input" list="subjects" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} placeholder="e.g. Mathematics" />
            <datalist id="subjects">{subjectOptions.map((s) => <option key={s} value={s} />)}</datalist>
          </div>
          <div className="field">
            <label>Teacher</label>
            <select className="input" value={form.teacherId} onChange={(e) => setForm({ ...form, teacherId: e.target.value })}>
              <option value="">Unassigned</option>
              {teachers.map((t) => <option key={t.id} value={t.id}>{t.name} · {t.subject}</option>)}
            </select>
          </div>
        </Modal>
      )}
    </div>
  );
}
