import { ReactNode, useState, useEffect } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, Users, GraduationCap, BookOpen, Wallet, Megaphone,
  CalendarCheck, Award, CalendarDays, FileText, Home, GraduationCap as Logo, LogOut, Sparkles, Menu, X,
} from 'lucide-react';
import { useAuth } from '../auth';
import { initials } from './ui';

type NavDef = { to: string; label: string; icon: any; roles?: string[] };

const NAV: { section: string; items: NavDef[] }[] = [
  {
    section: 'Overview',
    items: [{ to: '/', label: 'Dashboard', icon: LayoutDashboard }],
  },
  {
    section: 'People',
    items: [
      { to: '/students', label: 'Students', icon: Users },
      { to: '/teachers', label: 'Teachers', icon: GraduationCap, roles: ['admin'] },
      { to: '/classes', label: 'Classes', icon: BookOpen },
    ],
  },
  {
    section: 'Academics',
    items: [
      { to: '/attendance', label: 'Attendance', icon: CalendarCheck },
      { to: '/grades', label: 'Grades & reports', icon: Award },
      { to: '/timetable', label: 'Timetable', icon: CalendarDays },
      { to: '/exams', label: 'Exams', icon: FileText },
    ],
  },
  {
    section: 'Operations',
    items: [
      { to: '/fees', label: 'Fees', icon: Wallet, roles: ['admin'] },
      { to: '/announcements', label: 'Announcements', icon: Megaphone },
    ],
  },
];

const PARENT_NAV: { section: string; items: NavDef[] }[] = [
  {
    section: 'Guardian portal',
    items: [
      { to: '/', label: 'My child', icon: Home },
      { to: '/announcements', label: 'Announcements', icon: Megaphone },
    ],
  },
];

const PAGE_META: Record<string, { eyebrow: string; title: string }> = {
  '/': { eyebrow: 'Overview', title: 'Dashboard' },
  '/students': { eyebrow: 'People', title: 'Students' },
  '/teachers': { eyebrow: 'People', title: 'Teachers' },
  '/classes': { eyebrow: 'People', title: 'Classes' },
  '/attendance': { eyebrow: 'Academics', title: 'Attendance' },
  '/grades': { eyebrow: 'Academics', title: 'Grades & report cards' },
  '/timetable': { eyebrow: 'Academics', title: 'Timetable' },
  '/exams': { eyebrow: 'Academics', title: 'Exam schedule' },
  '/fees': { eyebrow: 'Operations', title: 'Fees & payments' },
  '/announcements': { eyebrow: 'Operations', title: 'Announcements' },
};

export default function Layout({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();
  const loc = useLocation();
  const [drawer, setDrawer] = useState(false);
  useEffect(() => {
    document.body.classList.toggle('drawer-open', drawer);
    return () => document.body.classList.remove('drawer-open');
  }, [drawer]);
  const isParent = user!.role === 'parent';
  const nav = isParent ? PARENT_NAV : NAV;
  const meta = isParent
    ? (loc.pathname === '/announcements' ? { eyebrow: 'Guardian portal', title: 'Announcements' } : { eyebrow: 'Guardian portal', title: 'My child' })
    : PAGE_META[loc.pathname] || { eyebrow: 'Scholar', title: 'Scholar' };

  return (
    <div className="shell">
      {drawer && <div className="drawer-overlay" onClick={() => setDrawer(false)} />}
      <aside className={`sidebar ${drawer ? 'open' : ''}`}>
        <div className="brand">
          <div className="brand-mark"><Logo size={19} /></div>
          <div>
            <div className="brand-name">Scholar</div>
            <div className="brand-sub">Riverside Academy</div>
          </div>
          <button className="btn-quiet drawer-close" style={{ color: '#84837b', marginLeft: 'auto' }} onClick={() => setDrawer(false)} aria-label="Close menu"><X size={18} /></button>
        </div>

        {nav.map((group) => {
          const items = group.items.filter((i) => !i.roles || i.roles.includes(user!.role));
          if (!items.length) return null;
          return (
            <div key={group.section}>
              <div className="nav-label">{group.section}</div>
              {items.map((item) => (
                <NavLink key={item.to} to={item.to} end={item.to === '/'} onClick={() => setDrawer(false)} className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
                  <item.icon size={17} />
                  {item.label}
                </NavLink>
              ))}
            </div>
          );
        })}

        <div className="nav-spacer" />
        <div className="sidebar-user">
          <div className="avatar">{initials(user!.name)}</div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 13, fontWeight: 500, color: '#fff', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{user!.name}</div>
            <div style={{ fontSize: 11, color: '#84837b', textTransform: 'capitalize' }}>{user!.role}</div>
          </div>
          <button className="btn-quiet" style={{ color: '#84837b' }} onClick={logout} aria-label="Sign out"><LogOut size={16} /></button>
        </div>
      </aside>

      <div className="main">
        <header className="topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
            <button className="btn-quiet menu-btn" onClick={() => setDrawer(true)} aria-label="Open menu"><Menu size={20} /></button>
            <div style={{ minWidth: 0 }}>
              <div className="page-eyebrow">{meta.eyebrow}</div>
              <h1 className="page-title">{meta.title}</h1>
            </div>
          </div>
          <div className="badge green term-badge"><Sparkles size={13} /> Term 2 · 2025/26</div>
        </header>
        <div className="content">{children}</div>
      </div>
    </div>
  );
}
