import React, { useEffect, useState } from "react";
import { Plus, Trash2, Pencil, Printer } from "lucide-react";
import api, { errorText } from "../services/api";
import { getUser, isManager } from "../services/session";
import { grade } from "../utils";
import Modal from "../components/Modal";
import PrintSheet from "../components/PrintSheet";
import ResultCard from "../components/ResultCard";

const empty = { student:"", subject:"", examName:"Final Exam", totalMarks:100, obtainedMarks:"" };

export default function Results(){
 const manager=isManager(getUser());
 const [students,setStudents]=useState([]),[results,setResults]=useState([]),[form,setForm]=useState(empty),[error,setError]=useState(""),[message,setMessage]=useState(""),[search,setSearch]=useState("");
 const [editing,setEditing]=useState(null),[editError,setEditError]=useState(""),[card,setCard]=useState(null);
 // Student, roll number, subject ya exam se search
 const shown=results.filter(r=>[r.student?.name,r.student?.rollNumber,r.subject,r.examName].join(" ").toLowerCase().includes(search.toLowerCase()));
 async function load(){try{const [s,r]=await Promise.all([api.get("/students"),api.get("/results")]);setStudents(s.data);setResults(r.data);}catch(e){setError(errorText(e,"Could not load results"));}}
 useEffect(()=>{load();},[]);
 async function submit(e){e.preventDefault();setError("");setMessage("");try{await api.post("/results",form);setMessage("Result added.");setForm(f=>({...f,subject:"",obtainedMarks:""}));load();}catch(e){setError(errorText(e,"Could not save result"));}}
 async function update(e){e.preventDefault();setEditError("");try{await api.put(`/results/${editing._id}`,editing);setEditing(null);setMessage("Result update ho gaya.");load();}catch(e){setEditError(errorText(e,"Could not update result"));}}
 async function remove(id){if(!window.confirm("Delete this result?"))return;try{await api.delete(`/results/${id}`);load();}catch(e){setError(errorText(e,"Delete failed"));}}
 const edit=r=>{setEditError("");setEditing({_id:r._id,subject:r.subject,examName:r.examName,totalMarks:r.totalMarks,obtainedMarks:r.obtainedMarks,label:`${r.student?.name} (${r.student?.rollNumber})`});};
 return <div className="page-wrap"><div className="page-heading"><div><p className="eyebrow">ACADEMIC RECORDS</p><h1>Results</h1><p className="muted">Add exam marks and review student results.</p></div></div>
 {error&&<div className="alert-error">{error}</div>}{message&&<div className="alert-success">{message}</div>}
 <section className="panel form-panel"><div className="panel-heading"><div><h2>Add result</h2><p>Enter a student's subject marks.</p></div></div>
 <form className="inline-form" onSubmit={submit}><label>Student<select required value={form.student} onChange={e=>setForm({...form,student:e.target.value})}><option value="">Select student</option>{students.map(s=><option key={s._id} value={s._id}>{s.name} ({s.rollNumber})</option>)}</select></label><label>Subject<input required value={form.subject} onChange={e=>setForm({...form,subject:e.target.value})} placeholder="e.g. Mathematics"/></label><label>Exam<input value={form.examName} onChange={e=>setForm({...form,examName:e.target.value})}/></label><label>Total marks<input type="number" min="1" required value={form.totalMarks} onChange={e=>setForm({...form,totalMarks:e.target.value})}/></label><label>Obtained marks<input type="number" min="0" step="any" required value={form.obtainedMarks} onChange={e=>setForm({...form,obtainedMarks:e.target.value})}/></label><button className="primary-button"><Plus size={17}/> Add result</button></form></section>
 <section className="panel table-panel"><div className="panel-heading"><div><h2>Result records</h2><p>{shown.length} result(s)</p></div><input className="status-select" placeholder="Search results..." value={search} onChange={e=>setSearch(e.target.value)}/></div>{shown.length?<div className="table-scroll"><table><thead><tr><th>Student</th><th>Exam</th><th>Subject</th><th>Marks</th><th>Percentage</th><th>Action</th></tr></thead><tbody>{shown.map(r=>{const pct=(r.obtainedMarks/r.totalMarks)*100;return <tr key={r._id}><td><strong>{r.student?.name||"Deleted student"}</strong><small className="table-sub">{r.student?.rollNumber}</small></td><td>{r.examName}</td><td>{r.subject}</td><td>{r.obtainedMarks} / {r.totalMarks}</td><td><span className={`status ${pct>=50?"status-active":"status-inactive"}`}>{pct.toFixed(1)}% · {grade(pct)}</span></td><td><div className="action-buttons">{r.student&&<button className="icon-button" title="Result card" onClick={()=>setCard(r.student)}><Printer size={16}/></button>}<button className="icon-button" title="Edit" onClick={()=>edit(r)}><Pencil size={16}/></button>{manager&&<button className="icon-button danger" title="Delete" onClick={()=>remove(r._id)}><Trash2 size={16}/></button>}</div></td></tr>})}</tbody></table></div>:<div className="empty-state">No results recorded yet.</div>}</section>
 {editing&&<Modal title="Edit result" subtitle={editing.label} onClose={()=>setEditing(null)}><form className="form-grid" onSubmit={update}>
  <label>Subject<input required value={editing.subject} onChange={e=>setEditing({...editing,subject:e.target.value})}/></label>
  <label>Exam<input value={editing.examName} onChange={e=>setEditing({...editing,examName:e.target.value})}/></label>
  <label>Total marks<input type="number" min="1" required value={editing.totalMarks} onChange={e=>setEditing({...editing,totalMarks:e.target.value})}/></label>
  <label>Obtained marks<input type="number" min="0" step="any" required value={editing.obtainedMarks} onChange={e=>setEditing({...editing,obtainedMarks:e.target.value})}/></label>
  {editError&&<div className="alert-error full-span">{editError}</div>}
  <div className="modal-actions full-span"><button type="button" className="secondary-button" onClick={()=>setEditing(null)}>Cancel</button><button className="primary-button">Update result</button></div>
 </form></Modal>}
 {card&&<PrintSheet onClose={()=>setCard(null)}><ResultCard student={card} results={results.filter(r=>r.student?._id===card._id)}/></PrintSheet>}
 </div>;
}
