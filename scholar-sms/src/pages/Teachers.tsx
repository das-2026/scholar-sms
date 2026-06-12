import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, Mail, Phone } from 'lucide-react';
import { http } from '../api';
import { Modal, useToast, initials } from '../components/ui';

type Teacher = { id: string; name: string; email: string; subject: string; phone: string };
const blank = { name: '', email: '', subject: '', phone: '' };

export default function Teachers() {
  const toast = useToast();
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Teacher | null>(null);
  const [form, setForm] = useState(blank);

  const load = () => { setLoading(true); http.get('/teachers').then(setTeachers).finally(() => setLoading(false)); };
  useEffect(load, []);

  const openAdd = () => { setEditing(null); setForm(blank); setOpen(true); };
  const openEdit = (t: Teacher) => { setEditing(t); setForm({ name: t.name, email: t.email, subject: t.subject, phone: t.phone }); setOpen(true); };
  const close = () => { setOpen(false); setEditing(null); setForm(blank); };

  const save = async () => {
    if (!form.name.trim()) return toast('Enter the teacher name.', true);
    try {
      if (editing) { await http.put(`/teachers/${editing.id}`, form); toast('Teacher updated.'); }
      else { await http.post('/teachers', form); toast('Teacher added.'); }
      close(); load();
    } catch (e: any) { toast(e.message, true); }
  };
  const remove = async (t: Teacher) => {
    if (!confirm(`Remove ${t.name}?`)) return;
    try { await http.del(`/teachers/${t.id}`); toast('Teacher removed.'); load(); } catch (e: any) { toast(e.message, true); }
  };

  return (
    <div>
      <div className="section-head">
        <span className="section-title">Teaching staff <span className="count">{teachers.length}</span></span>
        <button className="btn btn-primary btn-sm" onClick={openAdd}><Plus size={15} /> Add teacher</button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 14 }}>
        {loading && <div className="empty">Loading…</div>}
        {teachers.map((t) => (
          <div className="card card-pad" key={t.id} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div className="avatar lg">{initials(t.name)}</div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 600 }}>{t.name}</div>
                <span className="badge green">{t.subject || 'Staff'}</span>
              </div>
            </div>
            <div style={{ fontSize: 12.5, color: 'var(--muted)', display: 'flex', flexDirection: 'column', gap: 5 }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 7 }}><Mail size={13} /> {t.email || '—'}</span>
              <span style={{ display: 'flex', alignItems: 'center', gap: 7 }} className="mono"><Phone size={13} /> {t.phone || '—'}</span>
            </div>
            <div style={{ display: 'flex', gap: 8, borderTop: '1px solid var(--line)', paddingTop: 12 }}>
              <button className="btn btn-ghost btn-sm" style={{ flex: 1 }} onClick={() => openEdit(t)}><Pencil size={14} /> Edit</button>
              <button className="btn btn-danger btn-sm" onClick={() => remove(t)}><Trash2 size={14} /></button>
            </div>
          </div>
        ))}
      </div>

      {open && (
        <Modal title={editing ? 'Edit teacher' : 'Add teacher'} onClose={close}
          footer={<>
            <button className="btn btn-ghost btn-sm" onClick={close}>Cancel</button>
            <button className="btn btn-primary btn-sm" onClick={save}>{editing ? 'Save changes' : 'Add teacher'}</button>
          </>}>
          <div className="field"><label>Full name</label><input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
          <div className="field"><label>Subject</label><input className="input" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} placeholder="e.g. Mathematics" /></div>
          <div className="row-2">
            <div className="field"><label>Email</label><input className="input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
            <div className="field"><label>Phone</label><input className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
          </div>
        </Modal>
      )}
    </div>
  );
}
