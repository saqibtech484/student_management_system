import React from "react";
import { money, feeStatus } from "../utils";

export default function FeeReceipt({ fee, student }) {
  return <div>
    <div className="doc-head"><h2>CampusDesk</h2><p>Fee Receipt</p></div>
    <div className="doc-info"><span><b>Receipt:</b> {String(fee._id).slice(-8).toUpperCase()}</span><span><b>Name:</b> {student?.name}</span><span><b>Roll no:</b> {student?.rollNumber}</span><span><b>Class:</b> {student?.className}</span><span><b>Month / Term:</b> {fee.month}</span></div>
    {fee.payments?.length > 0 && <div className="doc-block"><table><thead><tr><th>Payment date</th><th>Received by</th><th>Amount</th></tr></thead>
      <tbody>{fee.payments.map(p => <tr key={p._id}><td>{new Date(p.date).toLocaleDateString()}</td><td>{p.receivedBy}{p.note ? ` (${p.note})` : ""}</td><td>{money(p.amount)}</td></tr>)}</tbody></table></div>}
    <div className="doc-block"><table><tbody>
      <tr><td>Total fee</td><td>{money(fee.totalAmount)}</td></tr>
      <tr><td>Paid</td><td>{money(fee.paidAmount)}</td></tr>
      <tr><td><strong>Remaining</strong></td><td><strong>{money(fee.totalAmount - fee.paidAmount)}</strong></td></tr>
      <tr><td>Status</td><td>{feeStatus(fee)}</td></tr>
    </tbody></table></div>
    <div className="doc-sign"><span>Received by</span><span>Parent / Student</span></div>
  </div>;
}
