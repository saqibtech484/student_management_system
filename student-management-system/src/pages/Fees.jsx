import React, { useEffect, useState } from "react";
import { Plus, Trash2, Wallet, Pencil, Printer } from "lucide-react";
import api, { errorText } from "../services/api";
import { getUser, isManager } from "../services/session";
import { money, feeStatus } from "../utils";
import Modal from "../components/Modal";
import PrintSheet from "../components/PrintSheet";
import FeeReceipt from "../components/FeeReceipt";

const thisMonth = () => new Date().toLocaleString("en-US",{month:"long",year:"numeric"});

export default function Fees(){
 const manager=isManager(getUser());
 const [students,setStudents]=useState([]),[fees,setFees]=useState([]),[form,setForm]=useState({student:"",month:thisMonth(),totalAmount:"",paidAmount:0,dueDate:"",notes:""}),[error,setError]=useState(""),[message,setMessage]=useState("");
 const [editing,setEditing]=useState(null),[editError,setEditError]=useState(""),[receipt,setReceipt]=useState(null),[search,setSearch]=useState("");
 async function load(){try{const [s,f]=await Promise.all([api.get("/students"),api.get("/fees")]);setStudents(s.data);setFees(f.data);}catch(e){setError(errorText(e,"Could not load fee records"));}}
 useEffect(()=>{load();},[]);
 async function submit(e){e.preventDefault();setError("");setMessage("");try{await api.post("/fees",form);setMessage("Fee record saved.");setForm(v=>({...v,totalAmount:"",paidAmount:0,notes:""}));load();}catch(e){setError(errorText(e,"Could not save fee"));}}
 async function remove(id){if(!window.confirm("Delete this fee record?"))return;try{await api.delete(`/fees/${id}`);load();}catch(e){setError(errorText(e,"Delete failed"));}}
 // Baqi fee ki payment usi record mein jama karo
 async function pay(f){const input=window.prompt(`Payment amount (remaining ${money(f.totalAmount-f.paidAmount)})`);if(input===null)return;setError("");setMessage("");try{await api.patch(`/fees/${f._id}/pay`,{amount:Number(input)});setMessage("Payment recorded.");load();}catch(e){setError(errorText(e,"Payment failed"));}}
 async function update(e){e.preventDefault();setEditError("");try{await api.put(`/fees/${editing._id}`,editing);setEditing(null);setMessage("Fee record update ho gaya.");load();}catch(e){setEditError(errorText(e,"Could not update fee"));}}
 const edit=f=>{setEditError("");setEditing({_id:f._id,month:f.month,totalAmount:f.totalAmount,paidAmount:f.paidAmount,dueDate:f.dueDate?f.dueDate.slice(0,10):"",notes:f.notes||"",label:`${f.student?.name} (${f.student?.rollNumber})`});};
 const shown=fees.filter(f=>[f.student?.name,f.student?.rollNumber,f.month,feeStatus(f)].join(" ").toLowerCase().includes(search.toLowerCase()));
 const total=fees.reduce((n,f)=>n+Number(f.totalAmount),0),paid=fees.reduce((n,f)=>n+Number(f.paidAmount),0);
 return <div className="page-wrap"><div className="page-heading"><div><p className="eyebrow">FINANCE</p><h1>Fee management</h1><p className="muted">Record student fee payments and outstanding balances.</p></div></div>
 {error&&<div className="alert-error">{error}</div>}{message&&<div className="alert-success">{message}</div>}
 <div className="stats-grid two-stats"><div className="stat-card"><div className="stat-icon blue"><Wallet/></div><div><p>Total billed</p><h2>{money(total)}</h2><small>All fee records</small></div></div><div className="stat-card"><div className="stat-icon green"><Wallet/></div><div><p>Total collected</p><h2>{money(paid)}</h2><small>Outstanding {money(total-paid)}</small></div></div></div>
 <section className="panel form-panel"><div className="panel-heading"><div><h2>Add fee record</h2><p>Record a fee amount for a student.</p></div></div><form className="inline-form" onSubmit={submit}><label>Student<select required value={form.student} onChange={e=>setForm({...form,student:e.target.value})}><option value="">Select student</option>{students.map(s=><option key={s._id} value={s._id}>{s.name} ({s.rollNumber})</option>)}</select></label><label>Month / Term<input required value={form.month} onChange={e=>setForm({...form,month:e.target.value})}/></label><label>Total amount<input type="number" min="0" required value={form.totalAmount} onChange={e=>setForm({...form,totalAmount:e.target.value})}/></label><label>Paid amount<input type="number" min="0" required value={form.paidAmount} onChange={e=>setForm({...form,paidAmount:e.target.value})}/></label><label>Due date<input type="date" value={form.dueDate} onChange={e=>setForm({...form,dueDate:e.target.value})}/></label><button className="primary-button"><Plus size={17}/> Save fee</button></form></section>
 <section className="panel table-panel"><div className="panel-heading"><div><h2>Fee records</h2><p>{shown.length} record(s)</p></div><input className="status-select" placeholder="Search name, month, status..." value={search} onChange={e=>setSearch(e.target.value)}/></div>{shown.length?<div className="table-scroll"><table><thead><tr><th>Student</th><th>Month / Term</th><th>Due date</th><th>Total</th><th>Paid</th><th>Remaining</th><th>Status</th><th>Action</th></tr></thead><tbody>{shown.map(f=>{const due=f.totalAmount-f.paidAmount,status=feeStatus(f);return <tr key={f._id}><td><strong>{f.student?.name||"Deleted student"}</strong><small className="table-sub">{f.student?.rollNumber}</small></td><td>{f.month}</td><td>{f.dueDate?new Date(f.dueDate).toLocaleDateString():"—"}</td><td>{money(f.totalAmount)}</td><td>{money(f.paidAmount)}</td><td>{money(due)}</td><td><span className={`status ${status==="Paid"?"status-active":"status-pending"}`}>{status}</span></td><td><div className="action-buttons">{due>0&&<button className="small-button" onClick={()=>pay(f)}>Pay</button>}<button className="icon-button" title="Receipt" onClick={()=>setReceipt(f)}><Printer size={16}/></button>{manager&&<><button className="icon-button" title="Edit" onClick={()=>edit(f)}><Pencil size={16}/></button><button className="icon-button danger" title="Delete" onClick={()=>remove(f._id)}><Trash2 size={16}/></button></>}</div></td></tr>})}</tbody></table></div>:<div className="empty-state">No fee records yet.</div>}</section>
 {editing&&<Modal title="Edit fee record" subtitle={editing.label} onClose={()=>setEditing(null)}><form className="form-grid" onSubmit={update}>
  <label>Month / Term<input required value={editing.month} onChange={e=>setEditing({...editing,month:e.target.value})}/></label>
  <label>Due date<input type="date" value={editing.dueDate} onChange={e=>setEditing({...editing,dueDate:e.target.value})}/></label>
  <label>Total amount<input type="number" min="0" required value={editing.totalAmount} onChange={e=>setEditing({...editing,totalAmount:e.target.value})}/></label>
  <label>Paid amount<input type="number" min="0" required value={editing.paidAmount} onChange={e=>setEditing({...editing,paidAmount:e.target.value})}/></label>
  <label className="full-span">Notes<textarea rows="2" value={editing.notes} onChange={e=>setEditing({...editing,notes:e.target.value})}/></label>
  {editError&&<div className="alert-error full-span">{editError}</div>}
  <div className="modal-actions full-span"><button type="button" className="secondary-button" onClick={()=>setEditing(null)}>Cancel</button><button className="primary-button">Update</button></div>
 </form></Modal>}
 {receipt&&<PrintSheet onClose={()=>setReceipt(null)}><FeeReceipt fee={receipt} student={receipt.student}/></PrintSheet>}
 </div>;
}
