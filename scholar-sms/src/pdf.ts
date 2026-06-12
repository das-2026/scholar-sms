import { jsPDF } from 'jspdf';

const EMERALD: [number, number, number] = [14, 110, 86];
const INK: [number, number, number] = [22, 22, 29];
const MUTED: [number, number, number] = [110, 110, 110];
const SCHOOL = 'Riverside Academy';
const money = (n: number) => '\u20B5' + n.toLocaleString();

export function receiptPdf(p: {
  receiptNo: string; studentName: string; className: string; amount: number;
  method: string; term: string; balanceAfter: number; createdAt: string;
}) {
  const doc = new jsPDF({ unit: 'pt', format: 'a5' });
  const W = doc.internal.pageSize.getWidth();
  const left = 40;

  doc.setFillColor(...EMERALD); doc.rect(0, 0, W, 70, 'F');
  doc.setTextColor(255, 255, 255); doc.setFont('helvetica', 'bold'); doc.setFontSize(18);
  doc.text(SCHOOL, left, 34);
  doc.setFont('helvetica', 'normal'); doc.setFontSize(10);
  doc.text('Official Fee Receipt', left, 52);

  doc.setTextColor(...INK); doc.setFont('helvetica', 'bold'); doc.setFontSize(13);
  doc.text(p.receiptNo, left, 104);
  doc.setFont('helvetica', 'normal'); doc.setFontSize(10); doc.setTextColor(...MUTED);
  doc.text(new Date(p.createdAt).toLocaleString(), W - left, 104, { align: 'right' });

  const rows: [string, string][] = [
    ['Student', p.studentName],
    ['Class', p.className],
    ['Term', p.term],
    ['Method', p.method],
    ['Amount paid', money(p.amount)],
    ['Balance remaining', money(p.balanceAfter)],
  ];
  let y = 140;
  doc.setDrawColor(233, 231, 224);
  rows.forEach(([k, v], i) => {
    doc.setTextColor(...MUTED); doc.setFont('helvetica', 'normal'); doc.setFontSize(10);
    doc.text(k, left, y);
    doc.setTextColor(...INK); doc.setFont('helvetica', i === 4 ? 'bold' : 'normal'); doc.setFontSize(i === 4 ? 13 : 11);
    doc.text(String(v), W - left, y, { align: 'right' });
    doc.line(left, y + 10, W - left, y + 10);
    y += 32;
  });
  doc.setTextColor(150, 150, 150); doc.setFontSize(9);
  doc.text('Thank you. Keep this receipt for your records.', left, y + 14);
  doc.save(`${p.receiptNo}.pdf`);
}

export function reportCardPdf(r: {
  student: { name: string; className: string };
  term: string;
  items: { subject: string; score: number; grade: string; remark: string }[];
  average: number | null;
  overall: { grade: string; remark: string } | null;
}) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const W = doc.internal.pageSize.getWidth();
  const left = 48;

  doc.setFillColor(...EMERALD); doc.rect(0, 0, W, 90, 'F');
  doc.setTextColor(255, 255, 255); doc.setFont('helvetica', 'bold'); doc.setFontSize(22);
  doc.text(SCHOOL, left, 42);
  doc.setFont('helvetica', 'normal'); doc.setFontSize(12);
  doc.text('Terminal Report Card', left, 64);

  doc.setTextColor(...INK); doc.setFont('helvetica', 'bold'); doc.setFontSize(16);
  doc.text(r.student.name, left, 128);
  doc.setFont('helvetica', 'normal'); doc.setFontSize(11); doc.setTextColor(...MUTED);
  doc.text(`${r.student.className}  \u00B7  ${r.term}`, left, 148);

  let y = 188;
  doc.setFillColor(247, 246, 243); doc.rect(left, y - 16, W - left * 2, 26, 'F');
  doc.setTextColor(...MUTED); doc.setFont('helvetica', 'bold'); doc.setFontSize(10);
  doc.text('SUBJECT', left + 10, y);
  doc.text('SCORE', W - left - 200, y, { align: 'right' });
  doc.text('GRADE', W - left - 110, y, { align: 'right' });
  doc.text('REMARK', W - left - 10, y, { align: 'right' });
  y += 24;

  doc.setDrawColor(233, 231, 224);
  r.items.forEach((g) => {
    doc.setTextColor(...INK); doc.setFont('helvetica', 'normal'); doc.setFontSize(11);
    doc.text(g.subject, left + 10, y);
    doc.text(String(g.score), W - left - 200, y, { align: 'right' });
    doc.setFont('helvetica', 'bold');
    doc.text(g.grade, W - left - 110, y, { align: 'right' });
    doc.setFont('helvetica', 'normal'); doc.setTextColor(...MUTED);
    doc.text(g.remark, W - left - 10, y, { align: 'right' });
    doc.line(left, y + 8, W - left, y + 8);
    y += 28;
  });

  y += 18;
  doc.setFillColor(225, 242, 236); doc.rect(left, y - 18, W - left * 2, 40, 'F');
  doc.setTextColor(10, 83, 67); doc.setFont('helvetica', 'bold'); doc.setFontSize(12);
  doc.text('Term average', left + 12, y + 6);
  doc.setFontSize(15);
  const summary = r.average == null ? '\u2014' : `${r.average}${r.overall ? `   (${r.overall.grade} \u00B7 ${r.overall.remark})` : ''}`;
  doc.text(summary, W - left - 12, y + 6, { align: 'right' });

  doc.setTextColor(150, 150, 150); doc.setFont('helvetica', 'normal'); doc.setFontSize(9);
  doc.text('Grades follow the WAEC A1\u2013F9 scale.', left, y + 54);

  doc.save(`report-card-${r.student.name.replace(/\s+/g, '-').toLowerCase()}.pdf`);
}
