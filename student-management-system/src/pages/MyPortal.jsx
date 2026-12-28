import React, { useEffect, useState } from "react";
import { UserCheck, Wallet, BookOpen, Printer } from "lucide-react";
import api, { errorText } from "../services/api";
import { money, feeStatus, grade, localDate } from "../utils";
import StatCard from "../components/StatCard";
import PrintSheet from "../components/PrintSheet";
import ResultCard from "../components/ResultCard";
import FeeReceipt from "../components/FeeReceipt";

// Student portal: sirf dekhne ke liye
export default function MyPortal() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [sheet, setSheet] = useState(null);

  useEffect(() => { api.get("/portal/me").then(r => setData(r.data)).catch(e => setError(errorText(e, "Could not load your record"))); }, []);

  if (error) return <div className="alert-error">{error}</div>;
  if (!data) return <p className="muted">Loading...</p>;

  const { student, attendance, results, fees } = data;
  const present = attendance.filter(a => a.status === "Present").length;
  const percentage = attendance.length ? Math.round((present / attendance.length) * 100) : null;
  const outstanding = fees.reduce((n, f) => n + (f.totalAmount - f.paidAmount), 0);

  return <div className="page-wrap">
    <div className="page-heading"><div><p className="eyebrow">STUDENT PORTAL</p><h1>{student.name}</h1><p className="muted">Roll no: {student.rollNumber} · Class: {student.className}</p></div></div>
    <div className="stats-grid three-stats">
      <StatCard label="Attendance" value={percentage === null ? "—" : `${percentage}%`} note={`${present} of ${attendance.length} days present`} icon={UserCheck} tone="green"/>
      <StatCard label="Fee remaining" value={money(outstanding)} note={`${fees.length} record(s)`} icon={Wallet} tone="orange"/>
      <StatCard label="Results" value={results.length} note="Subject entries" icon={BookOpen} tone="purple"/>
    </div>

    <section className="panel"><div className="panel-heading"><div><h2>Results</h2><p>Aap ke marks</p></div>{results.length > 0 && <button className="secondary-button" onClick={() => setSheet(<ResultCard student={student} results={results}/>)}><Printer size={15}/> Result card</button>}</div>
      {results.length ? <div className="table-scroll"><table><thead><tr><th>Exam</th><th>Subject</th><th>Marks</th><th>Grade</th></tr></thead><tbody>{results.map(r => { const pct = (r.obtainedMarks / r.totalMarks) * 100; return <tr key={r._id}><td>{r.examName}</td><td><strong>{r.subject}</strong></td><td>{r.obtainedMarks} / {r.totalMarks}</td><td>{pct.toFixed(1)}% · {grade(pct)}</td></tr>; })}</tbody></table></div> : <div className="empty-state">Abhi koi result nahi.</div>}
    </section>

    <section className="panel"><div className="panel-heading"><div><h2>Fees</h2><p>Fee records aur receipts</p></div></div>
      {fees.length ? <div className="table-scroll"><table><thead><tr><th>Month / Term</th><th>Total</th><th>Paid</th><th>Remaining</th><th>Status</th><th>Receipt</th></tr></thead><tbody>{fees.map(f => { const status = feeStatus(f); return <tr key={f._id}><td><strong>{f.month}</strong></td><td>{money(f.totalAmount)}</td><td>{money(f.paidAmount)}</td><td>{money(f.totalAmount - f.paidAmount)}</td><td><span className={`status ${status === "Paid" ? "status-active" : "status-pending"}`}>{status}</span></td><td><button className="icon-button" title="Receipt" onClick={() => setSheet(<FeeReceipt fee={f} student={student}/>)}><Printer size={15}/></button></td></tr>; })}</tbody></table></div> : <div className="empty-state">Abhi koi fee record nahi.</div>}
    </section>

    <section className="panel"><div className="panel-heading"><div><h2>Attendance</h2><p>Aakhri 60 records</p></div></div>
      {attendance.length ? <div className="table-scroll"><table><thead><tr><th>Date</th><th>Status</th></tr></thead><tbody>{attendance.slice(0, 60).map(a => <tr key={a._id}><td>{localDate(a.date)}</td><td><span className={`status ${a.status === "Present" ? "status-active" : a.status === "Absent" ? "status-inactive" : "status-pending"}`}>{a.status}</span></td></tr>)}</tbody></table></div> : <div className="empty-state">Abhi koi attendance nahi.</div>}
    </section>

    {sheet && <PrintSheet onClose={() => setSheet(null)}>{sheet}</PrintSheet>}
  </div>;
}
