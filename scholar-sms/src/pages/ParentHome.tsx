import { useEffect, useState } from 'react';
import { CalendarCheck, Award, Wallet, Printer, Download } from 'lucide-react';
import { http } from '../api';
import { useAuth } from '../auth';
import { StatusBadge, initials } from '../components/ui';
import { reportCardPdf } from '../pdf';

const money = (n: number) => '₵' + n.toLocaleString();
const gradeTone = (g: string) => (g.startsWith('A') || g.startsWith('B') ? 'green' : g.startsWith('C') || g.startsWith('D') ? 'amber' : 'rose');

export default function ParentHome() {
  const { user } = useAuth();
  const [data, setData] = useState<any>(null);
  const [err, setErr] = useState('');

  useEffect(() => {
    http.get('/portal/overview').then(setData).catch((e) => setErr(e.message));
  }, []);

  if (err) return <div className="empty">{err}</div>;
  if (!data) return <div className="empty"><div className="spinner" style={{ margin: '0 auto' }} /></div>;

  const { child, grades, attendance, fees } = data;
  const totalDue = fees.reduce((s: number, f: any) => s + f.balance, 0);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <p style={{ color: 'var(--muted)', marginTop: -4 }}>
        Welcome, <strong style={{ fontWeight: 600, color: 'var(--ink)' }}>{user!.name.split(' ')[0]}</strong>. Here's how {child.name.split(' ')[0]} is doing this term.
      </p>

      {/* Child header */}
      <div className="card card-pad" style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
        <div className="avatar lg">{initials(child.name)}</div>
        <div style={{ flex: 1 }}>
          <div className="serif" style={{ fontSize: 22, fontWeight: 600, letterSpacing: '-0.015em' }}>{child.name}</div>
          <div style={{ fontSize: 13, color: 'var(--muted)' }}>{child.className}</div>
        </div>
        <StatusBadge value={child.status} />
      </div>

      {/* Three summary tiles */}
      <div className="stat-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
        <div className="stat">
          <div className="stat-top"><span className="stat-label">Term average</span><span className="stat-icon" style={{ background: 'var(--emerald-soft)', color: 'var(--emerald)' }}><Award size={17} /></span></div>
          <span className="stat-value">{grades.average ?? '—'}</span>
          {grades.overall && <span className={`badge ${gradeTone(grades.overall.grade)}`} style={{ alignSelf: 'flex-start' }}>{grades.overall.grade} · {grades.overall.remark}</span>}
        </div>
        <div className="stat">
          <div className="stat-top"><span className="stat-label">Attendance</span><span className="stat-icon" style={{ background: 'var(--blue-soft)', color: 'var(--blue)' }}><CalendarCheck size={17} /></span></div>
          <span className="stat-value">{attendance.rate == null ? '—' : `${attendance.rate}%`}</span>
          <span className="stat-note">{attendance.present} present · {attendance.late} late · {attendance.absent} absent</span>
        </div>
        <div className="stat">
          <div className="stat-top"><span className="stat-label">Fees outstanding</span><span className="stat-icon" style={{ background: totalDue ? 'var(--rose-soft)' : 'var(--emerald-soft)', color: totalDue ? 'var(--rose)' : 'var(--emerald)' }}><Wallet size={17} /></span></div>
          <span className="stat-value" style={{ color: totalDue ? 'var(--rose)' : 'var(--emerald)' }}>{money(totalDue)}</span>
          <span className="stat-note">{totalDue ? 'Please settle at the front office' : 'All fees cleared — thank you'}</span>
        </div>
      </div>

      {/* Report card */}
      <div className="card" style={{ overflow: 'hidden' }}>
        <div className="section-head" style={{ padding: '16px 20px 0', marginBottom: 0 }}>
          <span className="section-title">Report card <span className="count">{grades.items.length} subjects</span></span>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn btn-ghost btn-sm" onClick={() => window.print()}><Printer size={14} /> Print</button>
            <button className="btn btn-primary btn-sm" onClick={() => reportCardPdf({ student: { name: child.name, className: child.className }, term: grades.items[0]?.term || 'This term', items: grades.items, average: grades.average, overall: grades.overall })}><Download size={14} /> Download PDF</button>
          </div>
        </div>
        <div className="tbl-wrap cards" style={{ border: 'none', background: 'transparent', borderRadius: 0, marginTop: 12 }}>
        <table className="tbl">
          <thead><tr><th>Subject</th><th>Score</th><th>Grade</th><th>Remark</th></tr></thead>
          <tbody>
            {grades.items.length === 0 && <tr><td colSpan={4} className="empty">No grades recorded yet this term.</td></tr>}
            {grades.items.map((g: any) => (
              <tr key={g.id}>
                <td className="row-name">{g.subject}</td>
                <td data-label="Score" className="mono">{g.score}</td>
                <td data-label="Grade"><span className={`badge ${gradeTone(g.grade)}`}>{g.grade}</span></td>
                <td data-label="Remark" style={{ color: 'var(--muted)' }}>{g.remark}</td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      </div>

      <div className="grid-2">
        {/* Recent attendance */}
        <div className="card card-pad">
          <div className="section-head"><span className="section-title">Recent attendance</span></div>
          {attendance.recent.length === 0 && <div className="empty">No records yet.</div>}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {attendance.recent.map((r: any, i: number) => (
              <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="mono" style={{ fontSize: 13, color: 'var(--muted)' }}>{r.date}</span>
                <StatusBadge value={r.status} />
              </div>
            ))}
          </div>
        </div>

        {/* Fees */}
        <div className="card card-pad">
          <div className="section-head"><span className="section-title">Fees</span></div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {fees.map((f: any) => (
              <div key={f.id}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                  <span style={{ fontSize: 13 }}>{f.term}</span>
                  <StatusBadge value={f.status} />
                </div>
                <div className="progress"><span style={{ width: `${Math.round((f.paid / f.total) * 100)}%` }} /></div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 6, fontSize: 12.5, color: 'var(--muted)' }}>
                  <span className="mono">{money(f.paid)} paid</span>
                  <span className="mono">{money(f.balance)} due</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
