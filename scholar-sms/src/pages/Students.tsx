import { useEffect, useState, useRef } from 'react';
import { Plus, Search, Pencil, Trash2, Upload, Download } from 'lucide-react';
import { http } from '../api';
import { useAuth } from '../auth';
import { Modal, StatusBadge, useToast, initials } from '../components/ui';
import { parseCsv, toCsv, downloadCsv } from '../csv';

type Student = { id: string; name: string; classId: string; className: string; guardian: string; gender: string; status: string };

const blank = { name: '', classId: '', guardian: '', gender: 'Female', status: 'Active' };

export default function Students() {
  const { user } = useAuth();
  const toast = useToast();
  const canEdit = user!.role === 'admin' || user!.role === 'teacher';
  const canDelete = user!.role === 'admin';

  const [students, setStudents] = useState<Student[]>([]);
  const [classes, setClasses] = useState<any[]>([]);
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Student | null>(null);
  const [form, setForm] = useState(blank);
  const fileRef = useRef<HTMLInputElement>(null);

  const load = () => {
    setLoading(true);
    Promise.all([http.get('/students'), http.get('/classes')])
      .then(([s, c]) => { setStudents(s); setClasses(c); })
      .finally(() => setLoading(false));
  };
  useEffect(load, []);

  const openAdd = () => { setEditing(null); setForm({ ...blank, classId: classes[0]?.id || '' }); setOpen(true); };
  const openEdit = (s: Student) => { setEditing(s); setForm({ name: s.name, classId: s.classId || '', guardian: s.guardian, gender: s.gender, status: s.status }); setOpen(true); };
  const close = () => { setOpen(false); setEditing(null); setForm(blank); };

  const save = async () => {
    if (!form.name.trim()) return toast('Enter the student name.', true);
    try {
      if (editing) { await http.put(`/students/${editing.id}`, form); toast('Student updated.'); }
      else { await http.post('/students', form); toast('Student added.'); }
      close(); load();
    } catch (e: any) { toast(e.message, true); }
  };

  const remove = async (s: Student) => {
    if (!confirm(`Remove ${s.name} from the roll?`)) return;
    try { await http.del(`/students/${s.id}`); toast('Student removed.'); load(); }
    catch (e: any) { toast(e.message, true); }
  };

  const filtered = students.filter((s) =>
    s.name.toLowerCase().includes(q.toLowerCase()) || s.className.toLowerCase().includes(q.toLowerCase())
  );

  const exportCsv = () => {
    const csv = toCsv(students, [
      { key: 'name', label: 'name' },
      { key: 'className', label: 'class' },
      { key: 'gender', label: 'gender' },
      { key: 'guardian', label: 'guardian' },
      { key: 'status', label: 'status' },
    ]);
    downloadCsv('students.csv', csv);
  };

  const importCsv = async (file: File) => {
    try {
      const rows = parseCsv(await file.text());
      if (rows.length === 0) return toast('No rows found in that file.', true);
      const res = await http.post('/students/import', { rows });
      const note = res.skipped.length ? `, ${res.skipped.length} skipped` : '';
      toast(`Imported ${res.imported} student${res.imported === 1 ? '' : 's'}${note}.`);
      load();
    } catch (e: any) {
      toast(e.message || 'Could not read that file.', true);
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  return (
    <div>
      <div className="section-head">
        <div style={{ position: 'relative', width: 280 }}>
          <Search size={15} style={{ position: 'absolute', left: 11, top: 10, color: 'var(--faint)' }} />
          <input className="input" style={{ paddingLeft: 33 }} placeholder="Search students or class…" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn btn-ghost btn-sm" onClick={exportCsv}><Download size={15} /> Export</button>
          {canDelete && (
            <>
              <input ref={fileRef} type="file" accept=".csv,text/csv" style={{ display: 'none' }} onChange={(e) => e.target.files?.[0] && importCsv(e.target.files[0])} />
              <button className="btn btn-ghost btn-sm" onClick={() => fileRef.current?.click()}><Upload size={15} /> Import</button>
            </>
          )}
          {canEdit && <button className="btn btn-primary btn-sm" onClick={openAdd}><Plus size={15} /> Add student</button>}
        </div>
      </div>

      <div className="tbl-wrap cards">
        <table className="tbl">
          <thead>
            <tr><th>Student</th><th>Class</th><th>Guardian</th><th>Status</th>{canEdit && <th></th>}</tr>
          </thead>
          <tbody>
            {loading && <tr><td colSpan={5} className="empty">Loading…</td></tr>}
            {!loading && filtered.length === 0 && <tr><td colSpan={5} className="empty">No students match your search.</td></tr>}
            {filtered.map((s) => (
              <tr key={s.id}>
                <td>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div className="avatar">{initials(s.name)}</div>
                    <span className="row-name">{s.name}</span>
                  </div>
                </td>
                <td data-label="Class">{s.className}</td>
                <td data-label="Guardian" style={{ color: 'var(--muted)' }}>{s.guardian || '—'}</td>
                <td data-label="Status"><StatusBadge value={s.status} /></td>
                {canEdit && (
                  <td className="cell-actions">
                    <button className="btn-quiet" onClick={() => openEdit(s)} aria-label="Edit"><Pencil size={15} /></button>
                    {canDelete && <button className="btn-quiet" style={{ color: 'var(--rose)' }} onClick={() => remove(s)} aria-label="Remove"><Trash2 size={15} /></button>}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {open && (
        <Modal
          title={editing ? 'Edit student' : 'Add student'}
          onClose={close}
          footer={<>
            <button className="btn btn-ghost btn-sm" onClick={close}>Cancel</button>
            <button className="btn btn-primary btn-sm" onClick={save}>{editing ? 'Save changes' : 'Add student'}</button>
          </>}
        >
          <div className="field">
            <label>Full name</label>
            <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Kofi Asante" />
          </div>
          <div className="row-2">
            <div className="field">
              <label>Class</label>
              <select className="input" value={form.classId} onChange={(e) => setForm({ ...form, classId: e.target.value })}>
                <option value="">Unassigned</option>
                {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div className="field">
              <label>Gender</label>
              <select className="input" value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })}>
                <option>Female</option><option>Male</option>
              </select>
            </div>
          </div>
          <div className="row-2">
            <div className="field">
              <label>Guardian</label>
              <input className="input" value={form.guardian} onChange={(e) => setForm({ ...form, guardian: e.target.value })} placeholder="Family name" />
            </div>
            <div className="field">
              <label>Status</label>
              <select className="input" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                <option>Active</option><option>On leave</option>
              </select>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
