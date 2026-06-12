import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, MapPin, User } from 'lucide-react';
import { http } from '../api';
import { useAuth } from '../auth';
import { Modal, useToast } from '../components/ui';

type Klass = { id: string; name: string; grade: string; teacherId: string; teacherName: string; room: string; capacity: number; enrolled: number };
const blank = { name: '', grade: '', teacherId: '', room: '', capacity: 40 };

export default function Classes() {
  const { user } = useAuth();
  const toast = useToast();
  const isAdmin = user!.role === 'admin';
  const [classes, setClasses] = useState<Klass[]>([]);
  const [teachers, setTeachers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Klass | null>(null);
  const [form, setForm] = useState<any>(blank);

  const load = () => {
    setLoading(true);
    Promise.all([http.get('/classes'), http.get('/teachers').catch(() => [])])
      .then(([c, t]) => { setClasses(c); setTeachers(t); })
      .finally(() => setLoading(false));
  };
  useEffect(load, []);

  const openAdd = () => { setEditing(null); setForm({ ...blank, teacherId: teachers[0]?.id || '' }); setOpen(true); };
  const openEdit = (c: Klass) => { setEditing(c); setForm({ name: c.name, grade: c.grade, teacherId: c.teacherId || '', room: c.room, capacity: c.capacity }); setOpen(true); };
  const close = () => { setOpen(false); setEditing(null); setForm(blank); };

  const save = async () => {
    if (!form.name.trim()) return toast('Enter the class name.', true);
    try {
      if (editing) { await http.put(`/classes/${editing.id}`, form); toast('Class updated.'); }
      else { await http.post('/classes', form); toast('Class created.'); }
      close(); load();
    } catch (e: any) { toast(e.message, true); }
  };
  const remove = async (c: Klass) => {
    if (!confirm(`Delete ${c.name}?`)) return;
    try { await http.del(`/classes/${c.id}`); toast('Class deleted.'); load(); } catch (e: any) { toast(e.message, true); }
  };

  return (
    <div>
      <div className="section-head">
        <span className="section-title">Classes <span className="count">{classes.length}</span></span>
        {isAdmin && <button className="btn btn-primary btn-sm" onClick={openAdd}><Plus size={15} /> New class</button>}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 14 }}>
        {loading && <div className="empty">Loading…</div>}
        {classes.map((c) => {
          const pct = Math.min(100, Math.round((c.enrolled / c.capacity) * 100));
          return (
            <div className="card card-pad" key={c.id} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <div style={{ fontFamily: 'Fraunces, serif', fontSize: 19, fontWeight: 600 }}>{c.name}</div>
                  <span className="badge gray">{c.grade}</span>
                </div>
                {isAdmin && (
                  <div style={{ display: 'flex', gap: 2 }}>
                    <button className="btn-quiet" onClick={() => openEdit(c)} aria-label="Edit"><Pencil size={15} /></button>
                    <button className="btn-quiet" style={{ color: 'var(--rose)' }} onClick={() => remove(c)} aria-label="Delete"><Trash2 size={15} /></button>
                  </div>
                )}
              </div>
              <div style={{ fontSize: 12.5, color: 'var(--muted)', display: 'flex', flexDirection: 'column', gap: 5 }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 7 }}><User size={13} /> {c.teacherName}</span>
                <span style={{ display: 'flex', alignItems: 'center', gap: 7 }}><MapPin size={13} /> {c.room || '—'}</span>
              </div>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 5 }}>
                  <span style={{ color: 'var(--muted)' }}>Enrolment</span>
                  <span className="mono"><strong>{c.enrolled}</strong> / {c.capacity}</span>
                </div>
                <div className="progress"><span style={{ width: `${pct}%` }} /></div>
              </div>
            </div>
          );
        })}
      </div>

      {open && (
        <Modal title={editing ? 'Edit class' : 'New class'} onClose={close}
          footer={<>
            <button className="btn btn-ghost btn-sm" onClick={close}>Cancel</button>
            <button className="btn btn-primary btn-sm" onClick={save}>{editing ? 'Save changes' : 'Create class'}</button>
          </>}>
          <div className="row-2">
            <div className="field"><label>Class name</label><input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. JHS 1 - Gold" /></div>
            <div className="field"><label>Year group</label><input className="input" value={form.grade} onChange={(e) => setForm({ ...form, grade: e.target.value })} placeholder="e.g. JHS 1" /></div>
          </div>
          <div className="field">
            <label>Form teacher</label>
            <select className="input" value={form.teacherId} onChange={(e) => setForm({ ...form, teacherId: e.target.value })}>
              <option value="">Unassigned</option>
              {teachers.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          </div>
          <div className="row-2">
            <div className="field"><label>Room</label><input className="input" value={form.room} onChange={(e) => setForm({ ...form, room: e.target.value })} /></div>
            <div className="field"><label>Capacity</label><input className="input" type="number" value={form.capacity} onChange={(e) => setForm({ ...form, capacity: e.target.value })} /></div>
          </div>
        </Modal>
      )}
    </div>
  );
}
