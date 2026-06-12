import { useEffect, useState } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Cell, PieChart, Pie, Tooltip,
} from 'recharts';
import { Users, GraduationCap, BookOpen, TrendingUp, Pin } from 'lucide-react';
import { http } from '../api';
import { useAuth } from '../auth';

const money = (n: number) => '₵' + n.toLocaleString();
const FEE_COLORS: Record<string, string> = { Paid: '#0e6e56', Partial: '#b07d1d', Unpaid: '#a8403d' };

export default function Dashboard() {
  const { user } = useAuth();
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    http.get('/dashboard').then(setData).catch(() => {});
  }, []);

  if (!data) return <div className="empty"><div className="spinner" style={{ margin: '0 auto' }} /></div>;

  const { counts, finance, byClass, feeStatus, recentAnnouncements } = data;

  const stats = [
    { label: 'Students', value: counts.students, note: `${counts.activeStudents} active`, icon: Users, tone: 'green' },
    { label: 'Teachers', value: counts.teachers, note: 'on staff', icon: GraduationCap, tone: 'blue' },
    { label: 'Classes', value: counts.classes, note: 'this term', icon: BookOpen, tone: 'amber' },
    { label: 'Collection rate', value: `${finance.collectionRate}%`, note: `${money(finance.outstanding)} outstanding`, icon: TrendingUp, tone: 'green' },
  ];
  const toneBg: Record<string, string> = { green: 'var(--emerald-soft)', blue: 'var(--blue-soft)', amber: 'var(--amber-soft)' };
  const toneFg: Record<string, string> = { green: 'var(--emerald)', blue: 'var(--blue)', amber: 'var(--amber)' };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <p style={{ color: 'var(--muted)', marginTop: -4 }}>
        Good to see you, <strong style={{ fontWeight: 600, color: 'var(--ink)' }}>{user!.name.split(' ')[0]}</strong>. Here's where the academy stands today.
      </p>

      <div className="stat-grid">
        {stats.map((s) => (
          <div className="stat" key={s.label}>
            <div className="stat-top">
              <span className="stat-label">{s.label}</span>
              <span className="stat-icon" style={{ background: toneBg[s.tone], color: toneFg[s.tone] }}><s.icon size={17} /></span>
            </div>
            <span className="stat-value">{s.value}</span>
            <span className="stat-note">{s.note}</span>
          </div>
        ))}
      </div>

      <div className="grid-2">
        <div className="card card-pad">
          <div className="section-head"><span className="section-title">Enrolment by year group</span></div>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={byClass} margin={{ top: 6, right: 4, left: -18, bottom: 0 }}>
              <XAxis dataKey="name" tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: '#6b6a63' }} />
              <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: '#97968d' }} allowDecimals={false} />
              <Tooltip cursor={{ fill: '#f3f1ea' }} contentStyle={{ borderRadius: 8, border: '1px solid #e9e7e0', fontSize: 13 }} />
              <Bar dataKey="students" radius={[6, 6, 0, 0]} fill="#0e6e56" barSize={46} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="card card-pad">
          <div className="section-head"><span className="section-title">Fee status</span></div>
          <ResponsiveContainer width="100%" height={180}>
            <PieChart>
              <Pie data={feeStatus} dataKey="value" nameKey="name" innerRadius={48} outerRadius={72} paddingAngle={2}>
                {feeStatus.map((e: any) => <Cell key={e.name} fill={FEE_COLORS[e.name]} />)}
              </Pie>
              <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid #e9e7e0', fontSize: 13 }} />
            </PieChart>
          </ResponsiveContainer>
          <div style={{ display: 'flex', justifyContent: 'center', gap: 16, marginTop: 6 }}>
            {feeStatus.map((e: any) => (
              <div key={e.name} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12.5, color: 'var(--muted)' }}>
                <span className="dot" style={{ background: FEE_COLORS[e.name] }} /> {e.name} <strong style={{ color: 'var(--ink)' }} className="mono">{e.value}</strong>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid-2">
        <div className="card card-pad">
          <div className="section-head"><span className="section-title">Fees collected this term</span></div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}>
            <span className="serif" style={{ fontSize: 32, fontWeight: 600, letterSpacing: '-0.02em' }}>{money(finance.collected)}</span>
            <span style={{ color: 'var(--muted)', fontSize: 13 }}>of {money(finance.billed)} billed</span>
          </div>
          <div className="progress" style={{ marginTop: 14 }}>
            <span style={{ width: `${finance.collectionRate}%` }} />
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8, fontSize: 12.5, color: 'var(--muted)' }}>
            <span>{finance.collectionRate}% collected</span>
            <span>{money(finance.outstanding)} outstanding</span>
          </div>
        </div>

        <div className="card card-pad">
          <div className="section-head"><span className="section-title">Latest announcements</span></div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {recentAnnouncements.map((a: any) => (
              <div key={a.id} style={{ display: 'flex', gap: 10 }}>
                <div style={{ marginTop: 2, color: a.pinned ? 'var(--emerald)' : 'var(--faint)' }}>
                  <Pin size={14} fill={a.pinned ? 'currentColor' : 'none'} />
                </div>
                <div>
                  <div style={{ fontWeight: 500, fontSize: 13.5 }}>{a.title}</div>
                  <div style={{ fontSize: 12.5, color: 'var(--muted)' }}>{a.authorName}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
