import { useEffect, useState } from 'react';
import { Plus, Trash2, MapPin, Clock, FileText } from 'lucide-react';
import { http } from '../api';
import { useAuth } from '../auth';
import { Modal, useToast } from '../components/ui';

type Exam = { id: string; classId: string; className: string; subject: string; date: string; startTime: string; endTime: string; durationMins: number; venue: string };

const blank = { classId: '', subject: '', date: '', startTime: '09:00', durationMins: 120, venue: '' };
const fmtDate = (d: string) => new Date(d + 'T00:00:00').toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' });

export default function Exams() {
  const { user } = useAuth();
  const toast = useToast();
  const isAdmin = user!.role === 'admin';

  const [exams, setExams] = useState<Exam[]>([]);
  const [classes, setClasses] = useState<any[]>([]);
  const [venues, setVenues] = useState<string[]>([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<any>(blank);

  const load = () => {
    setLoading(true);
    http.get('/exams').then(setExams).finally(() => setLoading(false));
  };
  useEffect(() => {
    load();
    http.get('/classes').then(setClasses);
    http.get('/exams/meta').then((m) => setVenues(m.venues));
  }, []);

  const subjectOptions = ['Mathematics', 'English Language', 'Integrated Science', 'Social Studies', 'ICT', 'Religious & Moral Education'];

  const openAdd = () => { setForm({ ...blank, classId: classes[0]?.id || '', venue: venues[0] || '', subject: subjectOptions[0], date: '2026-06-22' }); setOpen(true); };
  const save = async () => {
    if (!form.classId || !form.subject || !form.date || !form.venue) return toast('Fill in class, subject, date and venue.', true);
    try {
      await http.post('/exams', form);
      toast('Exam scheduled.');
      setOpen(false); load();
    } catch (e: any) { toast(e.message, true); }
  };
  const remove = async (e: Exam) => {
    if (!confirm(`Remove ${e.subject} (${e.className})?`)) return;
    try { await http.del(`/exams/${e.id}`); toast('Exam removed.'); load(); } catch (err: any) { toast(err.message, true); }
  };

  const shown = exams.filter((e) => filter === 'all' || e.classId === filter);
  const byDate: Record<string, Exam[]> = {};
  shown.forEach((e) => { (byDate[e.date] ||= []).push(e); });

  return (
    <div>
      <div className="section-head">
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <button className={`btn btn-sm ${filter === 'all' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setFilter('all')}>All classes</button>
          {classes.map((c) => (
            <button key={c.id} className={`btn btn-sm ${filter === c.id ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setFilter(c.id)}>{c.name}</button>
          ))}
        </div>
        {isAdmin && <button className="btn btn-primary btn-sm" onClick={openAdd}><Plus size={15} /> Schedule exam</button>}
      </div>

      {loading && <div className="empty"><div className="spinner" style={{ margin: '0 auto' }} /></div>}
      {!loading && shown.length === 0 && <div className="empty"><FileText size={22} style={{ opacity: 0.4 }} /><p>No exams scheduled.</p></div>}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        {Object.keys(byDate).sort().map((date) => (
          <div key={date}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
              <span className="serif" style={{ fontSize: 16, fontWeight: 600 }}>{fmtDate(date)}</span>
              <span style={{ flex: 1, height: 1, background: 'var(--line)' }} />
              <span style={{ fontSize: 12, color: 'var(--faint)' }} className="mono">{date}</span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 12 }}>
              {byDate[date].map((e) => (
                <div className="card card-pad" key={e.id} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 15 }}>{e.subject}</div>
                      <span className="badge gray">{e.className}</span>
                    </div>
                    {isAdmin && <button className="btn-quiet" style={{ color: 'var(--rose)' }} onClick={() => remove(e)} aria-label="Remove"><Trash2 size={15} /></button>}
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12.5, color: 'var(--muted)' }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 7 }}><Clock size={13} /> <span className="mono">{e.startTime}–{e.endTime}</span> · {e.durationMins} min</span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 7 }}><MapPin size={13} /> {e.venue}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {open && (
        <Modal title="Schedule exam" onClose={() => setOpen(false)}
          footer={<>
            <button className="btn btn-ghost btn-sm" onClick={() => setOpen(false)}>Cancel</button>
            <button className="btn btn-primary btn-sm" onClick={save}>Schedule</button>
          </>}>
          <div className="row-2">
            <div className="field">
              <label>Class</label>
              <select className="input" value={form.classId} onChange={(e) => setForm({ ...form, classId: e.target.value })}>
                {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div className="field">
              <label>Subject</label>
              <input className="input" list="exam-subjects" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} />
              <datalist id="exam-subjects">{subjectOptions.map((s) => <option key={s} value={s} />)}</datalist>
            </div>
          </div>
          <div className="field">
            <label>Date</label>
            <input className="input" type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
          </div>
          <div className="row-2">
            <div className="field">
              <label>Start time</label>
              <input className="input mono" type="time" value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} />
            </div>
            <div className="field">
              <label>Duration (min)</label>
              <input className="input mono" type="number" value={form.durationMins} onChange={(e) => setForm({ ...form, durationMins: Number(e.target.value) })} />
            </div>
          </div>
          <div className="field">
            <label>Venue</label>
            <select className="input" value={form.venue} onChange={(e) => setForm({ ...form, venue: e.target.value })}>
              {venues.map((v) => <option key={v} value={v}>{v}</option>)}
            </select>
          </div>
        </Modal>
      )}
    </div>
  );
}
