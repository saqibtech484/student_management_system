import React, { useEffect, useMemo, useState } from "react";
import { Plus, Search, Pencil, Trash2, Users, KeyRound } from "lucide-react";
import api, { errorText } from "../services/api";
import { getUser, isManager } from "../services/session";
import { localDate, downloadCSV } from "../utils";
import Modal from "../components/Modal";
import Credentials from "../components/Credentials";

const empty = { name:"", rollNumber:"", email:"", phone:"", gender:"Other", className:"", address:"", admissionDate:"", status:"Active" };

export default function Students() {
  const user = getUser();
  const manager = isManager(user);
  const showPhone = user.role !== "teacher";
  const [students,setStudents] = useState([]);
  const [search,setSearch] = useState("");
  const [show,setShow] = useState(false);
  const [editing,setEditing] = useState(null);
  const [form,setForm] = useState(empty);
  const [error,setError] = useState("");
  const [busy,setBusy] = useState(false);
  const [classFilter,setClassFilter] = useState("");
  const [credentials,setCredentials] = useState(null);
  const classes = [...new Set(students.map(s=>s.className))].sort();

  async function load(){ try{const {data}=await api.get("/students");setStudents(data);}catch(e){setError(errorText(e,"Unable to load students"));} }
  useEffect(()=>{load();},[]);
  const filtered = useMemo(()=>students.filter(s=>(!classFilter||s.className===classFilter)&&[s.name,s.rollNumber,s.email,s.className].join(" ").toLowerCase().includes(search.toLowerCase())),[students,search,classFilter]);
  function openAdd(){setEditing(null);setForm({...empty,admissionDate:localDate()});setError("");setShow(true);}
  function openEdit(s){
    setEditing(s._id);
    const values = Object.fromEntries(Object.keys(empty).map(k=>[k,s[k]??empty[k]]));
    setForm({...values,admissionDate:s.admissionDate?localDate(s.admissionDate):""});setError("");setShow(true);
  }
  async function submit(e){
    e.preventDefault();setBusy(true);setError("");
    try{if(editing) await api.put(`/students/${editing}`,form);else await api.post("/students",form);setShow(false);await load();}
    catch(e){setError(errorText(e,"Could not save student"));}
    finally{setBusy(false);}
  }
  async function remove(id){if(!window.confirm("Delete this student? Attendance, results, fee records and login will also be deleted."))return;try{await api.delete(`/students/${id}`);load();}catch(e){setError(errorText(e,"Delete failed"));}}
  async function createLogin(s){
    if(!window.confirm(`${s.name} ka student portal login banayein?`))return;
    setError("");
    try{const {data}=await api.post("/accounts",{role:"student",studentId:s._id});setCredentials({email:data.user.email,password:data.password});load();}
    catch(e){setError(errorText(e,"Login nahi bana"));}
  }
  function exportCSV(){
    const head=["Name","Roll number","Class","Status"];
    if(manager)head.push("Email");
    if(showPhone)head.push("Phone");
    downloadCSV("students.csv",[head,...filtered.map(s=>[s.name,s.rollNumber,s.className,s.status,...(manager?[s.email]:[]),...(showPhone?[s.phone]:[])])]);
  }
  const change=e=>setForm({...form,[e.target.name]:e.target.value});

  return <div className="page-wrap">
    <div className="page-heading"><div><p className="eyebrow">RECORDS</p><h1>Students</h1><p className="muted">{manager?"Add, update and manage student information.":user.role==="teacher"?"Aap ki assigned classes ke students.":"Student list."}</p></div>{manager&&<button className="primary-button" onClick={openAdd}><Plus size={18}/> Add student</button>}</div>
    {error && !show && <div className="alert-error">{error}</div>}
    <section className="panel">
      <div className="toolbar"><div className="search-box"><Search size={18}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search name, roll number, class..."/></div><select className="status-select" value={classFilter} onChange={e=>setClassFilter(e.target.value)}><option value="">All classes</option>{classes.map(c=><option key={c}>{c}</option>)}</select><button className="secondary-button" onClick={exportCSV} disabled={!filtered.length}>Export CSV</button><span className="muted">{filtered.length} student(s)</span></div>
      {filtered.length ? <div className="table-scroll"><table><thead><tr><th>Student</th><th>Roll number</th><th>Class</th>{showPhone&&<th>Phone</th>}<th>Status</th>{manager&&<th>Actions</th>}</tr></thead>
        <tbody>{filtered.map(s=><tr key={s._id}><td><strong>{s.name}</strong>{manager&&<small className="table-sub">{s.email||"No email"}</small>}</td><td>{s.rollNumber}</td><td>{s.className}</td>{showPhone&&<td>{s.phone||"—"}</td>}<td><span className={`status ${s.status==="Active"?"status-active":"status-inactive"}`}>{s.status}</span></td>
          {manager&&<td><div className="action-buttons">{!s.hasAccount&&<button className="icon-button" title="Login banayein" onClick={()=>createLogin(s)}><KeyRound size={16}/></button>}<button className="icon-button" title="Edit" onClick={()=>openEdit(s)}><Pencil size={16}/></button><button className="icon-button danger" title="Delete" onClick={()=>remove(s._id)}><Trash2 size={16}/></button></div></td>}</tr>)}</tbody></table></div>
        : <div className="empty-state"><Users size={30}/><strong>No students found</strong><span>{manager?"Add a student or change your search.":user.role==="teacher"?"Admin se apni classes assign karwayein.":"Change your search."}</span></div>}
    </section>
    {show && <Modal title={editing?"Edit student":"Add new student"} subtitle="Enter the student's details below." onClose={()=>setShow(false)}>
      <form onSubmit={submit} className="form-grid">
        <label>Full name *<input name="name" required value={form.name} onChange={change}/></label>
        <label>Roll number *<input name="rollNumber" required value={form.rollNumber} onChange={change}/></label>
        <label>Email (portal login ke liye zaroori)<input type="email" name="email" value={form.email} onChange={change}/></label>
        <label>Phone<input name="phone" value={form.phone} onChange={change}/></label>
        <label>Class / Department *<input name="className" required value={form.className} onChange={change} placeholder="e.g. BS IT - 5th Semester"/></label>
        <label>Gender<select name="gender" value={form.gender} onChange={change}><option>Other</option><option>Male</option><option>Female</option></select></label>
        <label>Admission date<input type="date" name="admissionDate" value={form.admissionDate} onChange={change}/></label>
        <label>Status<select name="status" value={form.status} onChange={change}><option>Active</option><option>Inactive</option></select></label>
        <label className="full-span">Address<textarea name="address" rows="2" value={form.address} onChange={change}/></label>
        {error && <div className="alert-error full-span">{error}</div>}
        <div className="modal-actions full-span"><button type="button" className="secondary-button" onClick={()=>setShow(false)}>Cancel</button><button className="primary-button" disabled={busy}>{busy?"Saving...":editing?"Update student":"Save student"}</button></div>
      </form>
    </Modal>}
    {credentials && <Credentials data={credentials} onClose={()=>setCredentials(null)}/>}
  </div>;
}
