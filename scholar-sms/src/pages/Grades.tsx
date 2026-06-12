import { useEffect, useState } from 'react';
import { Plus, Trash2, Award, Printer, Download } from 'lucide-react';
import { http } from '../api';
import { useAuth } from '../auth';
import { Modal, useToast, initials } from '../components/ui';
import { reportCardPdf } from '../pdf';

const gradeTone = (g: string) => {
  if (g.startsWith('A') || g.startsWith('B')) return 'green';
  if (g.startsWith('C') || g.startsWith('D')) return 'amber';
  return 'rose';
};

export default function Grades() {
  const { user } = useAuth();
  const toast = useToast();
  const canEdit = user!.role === 'admin' || user!.role === 'teacher';

  const [students, setStudents] = useState<any[]>([]);
  const [studentId, setStudentId] = useState('');
  const [report, setReport] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({ subject: '', score: '' });

  useEffect(() => {
    http.get('/students').then((s) => { setStudents(s); if (s[0]) setStudentId(s[0].id); });
  }, []);

  const load = () => {
    if (!studentId) return;
    setLoading(true);
    http.get(`/grades/report/${studentId}`).then(setReport).finally(() => setLoading(false));
  };
  useEffect(load, [studentId]);

  const addGrade = async () => {
    if (!form.subject.trim()) return toast('Enter a subject.', true);
    const score = Number(form.score);
    if (Number.isNaN(score) || score < 0 || score > 100) return toast('Score must be 0–100.', true);
    try {
      await http.post('/grades', { studentId, subject: form.subject, score });
      toast('Grade recorded.');
      setAdding(false); setForm({ subject: '', score: '' }); load();
    } catch (e: any) { toast(e.message, true); }
  };
  const removeGrade = async (id: string) => {
    if (!confirm('Remove this grade?')) return;
    try { await http.del(`/grades/${id}`); toast('Grade removed.'); load(); } catch (e: any) { toast(e.message, true); }
  };

  return (
    <div>
      <div className="section-head">
        <div className="field" style={{ marginBottom: 0, minWidth: 260 }}>
          <label>Student</label>
          <select className="input" value={studentId} onChange={(e) => setStudentId(e.target.value)}>
            {students.map((s) => <option key={s.id} value={s.id}>{s.name} · {s.className}</option>)}
          </select>
        </div>
        {canEdit && <button className="btn btn-primary btn-sm" onClick={() => setAdding(true)}><Plus size={15} /> Record grade</button>}
      </div>

      {loading && <div className="empty"><div className="spinner" style={{ margin: '0 auto' }} /></div>}

      {report && !loading && (
        <div className="card" style={{ overflow: 'hidden' }}>
          {/* Report card header */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '22px 24px', borderBottom: '1px solid var(--line)', background: '#fcfbf8' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <div className="avatar lg">{initials(report.student.name)}</div>
              <div>
                <div style={{ fontSize: 11, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--faint)' }}>Report card · {report.term}</div>
                <div className="serif" style={{ fontSize: 22, fontWeight: 600, letterSpacing: '-0.015em' }}>{report.student.name}</div>
                <div style={{ fontSize: 13, color: 'var(--muted)' }}>{report.student.className}</div>
              </div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: 11, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--faint)' }}>Term average</div>
              <div className="serif" style={{ fontSize: 34, fontWeight: 600, lineHeight: 1, color: 'var(--emerald)' }}>{report.average ?? '—'}</div>
              {report.overall && <span className={`badge ${gradeTone(report.overall.grade)}`}>{report.overall.grade} · {report.overall.remark}</span>}
            </div>
          </div>

          {/* Subjects */}
          <div className="tbl-wrap cards" style={{ border: 'none', background: 'transparent', borderRadius: 0 }}>
          <table className="tbl">
            <thead><tr><th>Subject</th><th>Score</th><th>Grade</th><th>Remark</th>{canEdit && <th></th>}</tr></thead>
            <tbody>
              {report.items.length === 0 && <tr><td colSpan={5} className="empty"><Award size={22} style={{ opacity: 0.4 }} /><p>No grades recorded yet.</p></td></tr>}
              {report.items.map((g: any) => (
                <tr key={g.id}>
                  <td className="row-name">{g.subject}</td>
                  <td data-label="Score" className="mono">{g.score}</td>
                  <td data-label="Grade"><span className={`badge ${gradeTone(g.grade)}`}>{g.grade}</span></td>
                  <td data-label="Remark" style={{ color: 'var(--muted)' }}>{g.remark}</td>
                  {canEdit && <td className="cell-actions"><button className="btn-quiet" style={{ color: 'var(--rose)' }} onClick={() => removeGrade(g.id)} aria-label="Remove"><Trash2 size={15} /></button></td>}
                </tr>
              ))}
            </tbody>
          </table>
          </div>

          <div style={{ padding: '14px 24px', borderTop: '1px solid var(--line)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 12.5, color: 'var(--faint)' }}>Grades follow the WAEC A1–F9 scale.</span>
            <div style={{ display: 'flex', gap: 8 }}>
              <button className="btn btn-ghost btn-sm" onClick={() => window.print()}><Printer size={14} /> Print</button>
              <button className="btn btn-primary btn-sm" onClick={() => reportCardPdf(report)}><Download size={14} /> Download PDF</button>
            </div>
          </div>
        </div>
      )}

      {adding && (
        <Modal title="Record grade" onClose={() => setAdding(false)}
          footer={<>
            <button className="btn btn-ghost btn-sm" onClick={() => setAdding(false)}>Cancel</button>
            <button className="btn btn-primary btn-sm" onClick={addGrade}>Record grade</button>
          </>}>
          <p style={{ marginBottom: 16, color: 'var(--muted)' }}>For <strong style={{ color: 'var(--ink)' }}>{report?.student.name}</strong></p>
          <div className="field">
            <label>Subject</label>
            <input className="input" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} placeholder="e.g. Mathematics" />
          </div>
          <div className="field">
            <label>Score (0–100)</label>
            <input className="input mono" type="number" min={0} max={100} value={form.score} onChange={(e) => setForm({ ...form, score: e.target.value })} />
          </div>
        </Modal>
      )}
    </div>
  );
}
