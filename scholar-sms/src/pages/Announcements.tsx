import { useEffect, useState } from 'react';
import { Plus, Pin, Trash2, Megaphone } from 'lucide-react';
import { http } from '../api';
import { useAuth } from '../auth';
import { Modal, useToast, initials } from '../components/ui';

type Note = { id: string; title: string; body: string; authorName: string; pinned: boolean; createdAt: string };

export default function Announcements() {
  const { user } = useAuth();
  const toast = useToast();
  const canPost = user!.role === 'admin' || user!.role === 'teacher';
  const [notes, setNotes] = useState<Note[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ title: '', body: '', pinned: false });

  const load = () => { setLoading(true); http.get('/announcements').then(setNotes).finally(() => setLoading(false)); };
  useEffect(load, []);

  const save = async () => {
    if (!form.title.trim() || !form.body.trim()) return toast('Add a title and a message.', true);
    try {
      await http.post('/announcements', form);
      toast('Announcement posted.');
      setOpen(false); setForm({ title: '', body: '', pinned: false }); load();
    } catch (e: any) { toast(e.message, true); }
  };
  const remove = async (n: Note) => {
    if (!confirm('Delete this announcement?')) return;
    try { await http.del(`/announcements/${n.id}`); toast('Deleted.'); load(); } catch (e: any) { toast(e.message, true); }
  };
  const when = (iso: string) => new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });

  return (
    <div>
      <div className="section-head">
        <span className="section-title">Notice board <span className="count">{notes.length}</span></span>
        {canPost && <button className="btn btn-primary btn-sm" onClick={() => setOpen(true)}><Plus size={15} /> Post announcement</button>}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12, maxWidth: 720 }}>
        {loading && <div className="empty">Loading…</div>}
        {!loading && notes.length === 0 && <div className="empty"><Megaphone size={22} style={{ opacity: 0.4 }} /><p>Nothing posted yet.</p></div>}
        {notes.map((n) => (
          <div className="card card-pad" key={n.id} style={{ borderColor: n.pinned ? 'var(--emerald)' : 'var(--line)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                  {n.pinned && <span style={{ color: 'var(--emerald)' }}><Pin size={14} fill="currentColor" /></span>}
                  <span style={{ fontFamily: 'Fraunces, serif', fontSize: 17, fontWeight: 600 }}>{n.title}</span>
                </div>
                <p style={{ color: 'var(--muted)', fontSize: 13.5, lineHeight: 1.55 }}>{n.body}</p>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 12, fontSize: 12, color: 'var(--faint)' }}>
                  <div className="avatar" style={{ width: 24, height: 24, fontSize: 10 }}>{initials(n.authorName)}</div>
                  {n.authorName} · {when(n.createdAt)}
                </div>
              </div>
              {canPost && <button className="btn-quiet" style={{ color: 'var(--rose)' }} onClick={() => remove(n)} aria-label="Delete"><Trash2 size={15} /></button>}
            </div>
          </div>
        ))}
      </div>

      {open && (
        <Modal title="Post announcement" onClose={() => setOpen(false)}
          footer={<>
            <button className="btn btn-ghost btn-sm" onClick={() => setOpen(false)}>Cancel</button>
            <button className="btn btn-primary btn-sm" onClick={save}>Post</button>
          </>}>
          <div className="field"><label>Title</label><input className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="What's the headline?" /></div>
          <div className="field"><label>Message</label><textarea className="input" value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} placeholder="Write the details…" /></div>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, cursor: 'pointer' }}>
            <input type="checkbox" checked={form.pinned} onChange={(e) => setForm({ ...form, pinned: e.target.checked })} />
            Pin to the top of the board
          </label>
        </Modal>
      )}
    </div>
  );
}
