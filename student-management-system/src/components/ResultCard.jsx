import React from "react";
import { grade } from "../utils";

// Aik student ke results, exam ke hisaab se
export default function ResultCard({ student, results }) {
  const exams = [...new Set(results.map(r => r.examName))];
  return <div>
    <div className="doc-head"><h2>CampusDesk</h2><p>Result Card</p></div>
    <div className="doc-info"><span><b>Name:</b> {student.name}</span><span><b>Roll no:</b> {student.rollNumber}</span><span><b>Class:</b> {student.className}</span></div>
    {exams.map(exam => {
      const rows = results.filter(r => r.examName === exam);
      const total = rows.reduce((n, r) => n + r.totalMarks, 0);
      const got = rows.reduce((n, r) => n + r.obtainedMarks, 0);
      const pct = total ? (got / total) * 100 : 0;
      return <div key={exam} className="doc-block">
        <h3>{exam}</h3>
        <table><thead><tr><th>Subject</th><th>Total</th><th>Obtained</th><th>Grade</th></tr></thead>
          <tbody>{rows.map(r => <tr key={r._id}><td>{r.subject}</td><td>{r.totalMarks}</td><td>{r.obtainedMarks}</td><td>{grade((r.obtainedMarks / r.totalMarks) * 100)}</td></tr>)}
            <tr><td><strong>Total</strong></td><td><strong>{total}</strong></td><td><strong>{got}</strong></td><td><strong>{pct.toFixed(1)}% · {grade(pct)}</strong></td></tr>
          </tbody></table>
      </div>;
    })}
    <div className="doc-sign"><span>Class teacher</span><span>Principal</span></div>
  </div>;
}
