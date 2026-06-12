import { useState } from 'react';
import { GraduationCap, ArrowRight } from 'lucide-react';
import { useAuth } from '../auth';
import { useToast } from '../components/ui';

const DEMOS = [
  { role: 'Administrator', email: 'admin@scholar.edu', password: 'admin123' },
  { role: 'Teacher', email: 'teacher@scholar.edu', password: 'teacher123' },
  { role: 'Student', email: 'student@scholar.edu', password: 'student123' },
  { role: 'Guardian', email: 'parent@scholar.edu', password: 'parent123' },
];

export default function Login() {
  const { login } = useAuth();
  const toast = useToast();
  const [email, setEmail] = useState('admin@scholar.edu');
  const [password, setPassword] = useState('admin123');
  const [busy, setBusy] = useState(false);

  const submit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setBusy(true);
    try {
      await login(email, password);
    } catch (err: any) {
      toast(err.message, true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-wrap">
      <div className="auth-aside">
        <div className="brand">
          <div className="brand-mark"><GraduationCap size={19} /></div>
          <div className="brand-name" style={{ color: '#fff' }}>Scholar</div>
        </div>
        <p className="auth-quote">
          Run the whole school from one calm place — admissions, classes, fees, and the people behind every record.
        </p>
        <div style={{ fontSize: 12.5, color: '#84837b' }}>Riverside Academy · Term 2, 2025/26</div>
      </div>

      <div className="auth-main">
        <div className="auth-card">
          <h2 className="serif" style={{ fontSize: 26, fontWeight: 600, letterSpacing: '-0.015em' }}>Welcome back</h2>
          <p style={{ color: 'var(--muted)', marginTop: 4, marginBottom: 24 }}>Sign in to your dashboard.</p>

          <form onSubmit={submit}>
            <div className="field">
              <label>Email</label>
              <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" />
            </div>
            <div className="field">
              <label>Password</label>
              <input className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
            </div>
            <button className="btn btn-primary" style={{ width: '100%', marginTop: 4 }} disabled={busy}>
              {busy ? 'Signing in…' : 'Sign in'} <ArrowRight size={16} />
            </button>
          </form>

          <div style={{ margin: '24px 0 10px', fontSize: 11, letterSpacing: '0.07em', textTransform: 'uppercase', color: 'var(--faint)' }}>
            Try a demo account
          </div>
          {DEMOS.map((d) => (
            <button
              key={d.email}
              className="demo-chip"
              onClick={() => { setEmail(d.email); setPassword(d.password); }}
              type="button"
            >
              <span><strong style={{ fontWeight: 500 }}>{d.role}</strong> <span style={{ color: 'var(--faint)' }} className="mono">· {d.email}</span></span>
              <ArrowRight size={14} style={{ color: 'var(--emerald)' }} />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
