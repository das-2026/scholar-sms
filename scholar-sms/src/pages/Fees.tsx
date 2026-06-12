import { useEffect, useState } from 'react';
import { Download, Printer, Receipt, CheckCircle2 } from 'lucide-react';
import { http } from '../api';
import { Modal, StatusBadge, useToast } from '../components/ui';
import { receiptPdf } from '../pdf';

type Fee = { id: string; studentName: string; term: string; total: number; paid: number; balance: number; status: string };
type Payment = { id: string; receiptNo: string; studentName: string; className: string; amount: number; method: string; term: string; balanceAfter: number; createdAt: string };
const money = (n: number) => '₵' + n.toLocaleString();

export default function Fees() {
  const toast = useToast();
  const [tab, setTab] = useState<'records' | 'receipts'>('records');
  const [fees, setFees] = useState<Fee[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('All');
  const [paying, setPaying] = useState<Fee | null>(null);
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState('Cash');
  const [receipt, setReceipt] = useState<Payment | null>(null);

  const load = () => {
    setLoading(true);
    Promise.all([http.get('/fees'), http.get('/fees/payments')])
      .then(([f, p]) => { setFees(f); setPayments(p); })
      .finally(() => setLoading(false));
  };
  useEffect(load, []);

  const submitPayment = async () => {
    const amt = Number(amount);
    if (!amt || amt <= 0) return toast('Enter a payment amount.', true);
    try {
      const res = await http.post(`/fees/${paying!.id}/pay`, { amount: amt, method });
      toast(`Recorded ${money(amt)} for ${paying!.studentName}.`);
      setPaying(null); setAmount(''); setMethod('Cash');
      setReceipt(res.receipt);
      load();
    } catch (e: any) { toast(e.message, true); }
  };

  const shown = fees.filter((f) => filter === 'All' || f.status === filter);
  const totals = fees.reduce((a, f) => ({ collected: a.collected + f.paid, outstanding: a.outstanding + f.balance }), { collected: 0, outstanding: 0 });

  return (
    <div>
      <div className="stat-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)', marginBottom: 20 }}>
        <div className="stat"><span className="stat-label">Collected</span><span className="stat-value" style={{ color: 'var(--emerald)' }}>{money(totals.collected)}</span></div>
        <div className="stat"><span className="stat-label">Outstanding</span><span className="stat-value" style={{ color: 'var(--rose)' }}>{money(totals.outstanding)}</span></div>
        <div className="stat"><span className="stat-label">Receipts issued</span><span className="stat-value">{payments.length}</span></div>
      </div>

      <div className="section-head">
        <div style={{ display: 'flex', gap: 6 }}>
          <button className={`btn btn-sm ${tab === 'records' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setTab('records')}>Fee records</button>
          <button className={`btn btn-sm ${tab === 'receipts' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setTab('receipts')}>Receipts</button>
        </div>
        {tab === 'records' && (
          <div style={{ display: 'flex', gap: 6 }}>
            {['All', 'Paid', 'Partial', 'Unpaid'].map((f) => (
              <button key={f} className={`btn btn-sm ${filter === f ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setFilter(f)}>{f}</button>
            ))}
          </div>
        )}
      </div>

      {tab === 'records' ? (
        <div className="tbl-wrap cards">
          <table className="tbl">
            <thead><tr><th>Student</th><th>Term</th><th>Billed</th><th>Paid</th><th>Balance</th><th>Status</th><th></th></tr></thead>
            <tbody>
              {loading && <tr><td colSpan={7} className="empty">Loading…</td></tr>}
              {!loading && shown.length === 0 && <tr><td colSpan={7} className="empty">No records in this view.</td></tr>}
              {shown.map((f) => (
                <tr key={f.id}>
                  <td className="row-name">{f.studentName}</td>
                  <td data-label="Term" style={{ color: 'var(--muted)' }}>{f.term}</td>
                  <td data-label="Billed" className="mono">{money(f.total)}</td>
                  <td data-label="Paid" className="mono">{money(f.paid)}</td>
                  <td data-label="Balance" className="mono" style={{ color: f.balance ? 'var(--rose)' : 'var(--faint)' }}>{money(f.balance)}</td>
                  <td data-label="Status"><StatusBadge value={f.status} /></td>
                  <td className="cell-actions">
                    {f.balance > 0 && <button className="btn btn-ghost btn-sm" onClick={() => { setPaying(f); setAmount(String(f.balance)); }}>Record payment</button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="tbl-wrap cards">
          <table className="tbl">
            <thead><tr><th>Receipt</th><th>Student</th><th>Date</th><th>Amount</th><th>Method</th><th></th></tr></thead>
            <tbody>
              {loading && <tr><td colSpan={6} className="empty">Loading…</td></tr>}
              {!loading && payments.length === 0 && <tr><td colSpan={6} className="empty"><Receipt size={22} style={{ opacity: 0.4 }} /><p>No receipts issued yet.</p></td></tr>}
              {payments.map((p) => (
                <tr key={p.id}>
                  <td className="mono row-name">{p.receiptNo}</td>
                  <td data-label="Student">{p.studentName}</td>
                  <td data-label="Date" style={{ color: 'var(--muted)' }}>{new Date(p.createdAt).toLocaleDateString()}</td>
                  <td data-label="Amount" className="mono">{money(p.amount)}</td>
                  <td data-label="Method"><span className="badge gray">{p.method}</span></td>
                  <td className="cell-actions">
                    <button className="btn btn-ghost btn-sm" onClick={() => setReceipt(p)}>View</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {paying && (
        <Modal title="Record payment" onClose={() => setPaying(null)}
          footer={<>
            <button className="btn btn-ghost btn-sm" onClick={() => setPaying(null)}>Cancel</button>
            <button className="btn btn-primary btn-sm" onClick={submitPayment}>Record {money(Number(amount) || 0)}</button>
          </>}>
          <p style={{ marginBottom: 16, color: 'var(--muted)' }}>
            <strong style={{ color: 'var(--ink)' }}>{paying.studentName}</strong> · balance of <span className="mono">{money(paying.balance)}</span> on {paying.term}.
          </p>
          <div className="row-2">
            <div className="field">
              <label>Amount received (₵)</label>
              <input className="input mono" type="number" value={amount} onChange={(e) => setAmount(e.target.value)} max={paying.balance} />
            </div>
            <div className="field">
              <label>Method</label>
              <select className="input" value={method} onChange={(e) => setMethod(e.target.value)}>
                <option>Cash</option><option>Mobile Money</option><option>Bank Transfer</option><option>Cheque</option>
              </select>
            </div>
          </div>
        </Modal>
      )}

      {receipt && (
        <Modal title="Receipt" onClose={() => setReceipt(null)}
          footer={<>
            <button className="btn btn-ghost btn-sm" onClick={() => window.print()}><Printer size={14} /> Print</button>
            <button className="btn btn-primary btn-sm" onClick={() => receiptPdf(receipt)}><Download size={14} /> Download PDF</button>
          </>}>
          <div style={{ textAlign: 'center', marginBottom: 14 }}>
            <div style={{ width: 44, height: 44, borderRadius: '50%', background: 'var(--emerald-soft)', color: 'var(--emerald)', display: 'grid', placeItems: 'center', margin: '0 auto 10px' }}><CheckCircle2 size={24} /></div>
            <div className="serif" style={{ fontSize: 20, fontWeight: 600 }}>{money(receipt.amount)} received</div>
            <div style={{ fontSize: 12.5, color: 'var(--muted)' }} className="mono">{receipt.receiptNo}</div>
          </div>
          <div style={{ border: '1px solid var(--line)', borderRadius: 8, overflow: 'hidden' }}>
            {[
              ['Student', receipt.studentName],
              ['Class', receipt.className],
              ['Term', receipt.term],
              ['Method', receipt.method],
              ['Balance remaining', money(receipt.balanceAfter)],
            ].map(([k, v], i, arr) => (
              <div key={k} style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 14px', fontSize: 13, borderBottom: i < arr.length - 1 ? '1px solid var(--line)' : 'none' }}>
                <span style={{ color: 'var(--muted)' }}>{k}</span>
                <span style={{ fontWeight: 500 }}>{v}</span>
              </div>
            ))}
          </div>
        </Modal>
      )}
    </div>
  );
}
