import React, { useEffect, useState } from "react";
import { ClipboardCheck } from "lucide-react";
import api, { errorText } from "../services/api";
import { localDate, downloadCSV } from "../utils";

export default function Attendance(){
  const [tab,setTab]=useState("daily");
  const [students,setStudents]=useState([]);
  const [className,setClassName]=useState("");
  const [date,setDate]=useState(localDate());
  const [month,setMonth]=useState(localDate().slice(0,7));
  const [saved,setSaved]=useState({});   // database mein mojood status
  const [picked,setPicked]=useState({}); // screen par chuna hua status
  const [report,setReport]=useState([]);
  const [message,setMessage]=useState(""),[error,setError]=useState(""),[busy,setBusy]=useState(false);

  const classes=[...new Set(students.map(s=>s.className))].sort();
  const list=students.filter(s=>s.status==="Active"&&(!className||s.className===className)); // Inactive students nahi aate
  const unsaved=list.filter(s=>!saved[s._id]).length;

  useEffect(()=>{api.get("/students").then(({data})=>setStudents(data)).catch(e=>setError(errorText(e,"Could not load students")));},[]);

  useEffect(()=>{
    if(!date)return;
    let stale=false; // date jaldi jaldi badalne par purani date ka jawab ignore karo
    setSaved({});setPicked({});
    api.get("/attendance",{params:{date}}).then(({data})=>{
      if(stale)return;
      const map=Object.fromEntries(data.map(r=>[r.student,r.status]));
      setSaved(map);setPicked(map);
    }).catch(e=>{if(!stale)setError(errorText(e,"Could not load attendance"));});
    return()=>{stale=true;};
  },[date]);

  useEffect(()=>{
    if(tab!=="report"||!month)return;
    api.get("/attendance/report",{params:{month,className}}).then(({data})=>setReport(data)).catch(e=>setError(errorText(e,"Could not load report")));
  },[tab,month,className]);

  async function save(rows){
    setMessage("");setError("");
    const records=rows.filter(s=>picked[s._id]).map(s=>({student:s._id,status:picked[s._id]}));
    if(!records.length){setError("Pehle status chunein.");return;}
    setBusy(true);
    try{
      await api.post("/attendance",{date,records});
      // sirf saved rows update karo, baqi selections mehfooz rahein
      setSaved(v=>({...v,...Object.fromEntries(records.map(r=>[r.student,r.status]))}));
      setMessage(`${records.length} student(s) ki attendance save ho gayi.`);
    }catch(e){setError(errorText(e,"Could not save attendance"));}
    finally{setBusy(false);}
  }
  // Sab ko aik click mein Present select karo (save alag se)
  const allPresent=()=>setPicked(v=>({...v,...Object.fromEntries(list.map(s=>[s._id,"Present"]))}));
  const exportReport=()=>downloadCSV(`attendance-${month}.csv`,[["Name","Roll number","Class","Present","Absent","Leave","Total","Percentage"],...report.map(r=>[r.name,r.rollNumber,r.className,r.Present,r.Absent,r.Leave,r.total,r.percentage??""])]);

  return <div className="page-wrap">
    <div className="page-heading"><div><p className="eyebrow">DAILY RECORDS</p><h1>Attendance</h1><p className="muted">Record and review student attendance.</p></div>
      <div className="date-control">{tab==="daily"?<><label>Date</label><input type="date" max={localDate()} value={date} onChange={e=>{setDate(e.target.value);setMessage("");setError("");}}/></>:<><label>Month</label><input type="month" value={month} onChange={e=>setMonth(e.target.value)}/></>}</div></div>
    <div className="tabs"><button className={tab==="daily"?"tab active":"tab"} onClick={()=>setTab("daily")}>Daily</button><button className={tab==="report"?"tab active":"tab"} onClick={()=>setTab("report")}>Monthly report</button>
      <select className="status-select" value={className} onChange={e=>setClassName(e.target.value)}><option value="">All classes</option>{classes.map(c=><option key={c}>{c}</option>)}</select></div>
    {message&&<div className="alert-success">{message}</div>}{error&&<div className="alert-error">{error}</div>}
    {tab==="daily"?<section className="panel"><div className="panel-heading"><div><h2>Student attendance</h2><p>{list.length} student(s) · {unsaved} abhi save nahi</p></div><div className="button-row"><button className="secondary-button" onClick={allPresent}>Mark all present</button><button className="primary-button" onClick={()=>save(list)} disabled={!list.length||busy}><ClipboardCheck size={17}/> Save all</button></div></div>
      {list.length?<div className="table-scroll"><table><thead><tr><th>Student</th><th>Roll number</th><th>Class</th><th>Attendance status</th><th>Saved</th><th>Action</th></tr></thead><tbody>{list.map(s=>{const changed=picked[s._id]!==saved[s._id];return <tr key={s._id}><td><strong>{s.name}</strong></td><td>{s.rollNumber}</td><td>{s.className}</td><td><select className="status-select" value={picked[s._id]||""} onChange={e=>setPicked({...picked,[s._id]:e.target.value})}><option value="" disabled>Not marked</option><option>Present</option><option>Absent</option><option>Leave</option></select></td><td>{saved[s._id]&&!changed?<span className="status status-active">Saved</span>:<span className="status status-pending">{saved[s._id]?"Changed":"Not saved"}</span>}</td><td><button className="small-button" disabled={busy||!picked[s._id]} onClick={()=>save([s])}>Save</button></td></tr>;})}</tbody></table></div>:<div className="empty-state">Koi active student nahi.</div>}
    </section>:<section className="panel"><div className="panel-heading"><div><h2>Monthly report</h2><p>{report.length} student(s)</p></div><button className="secondary-button" onClick={exportReport} disabled={!report.length}>Export CSV</button></div>
      {report.length?<div className="table-scroll"><table><thead><tr><th>Student</th><th>Roll number</th><th>Class</th><th>Present</th><th>Absent</th><th>Leave</th><th>Percentage</th></tr></thead><tbody>{report.map(r=><tr key={r._id}><td><strong>{r.name}</strong></td><td>{r.rollNumber}</td><td>{r.className}</td><td>{r.Present}</td><td>{r.Absent}</td><td>{r.Leave}</td><td>{r.percentage===null?"—":<span className={`status ${r.percentage>=75?"status-active":"status-pending"}`}>{r.percentage}%</span>}</td></tr>)}</tbody></table></div>:<div className="empty-state">Is month ke liye koi student nahi.</div>}
    </section>}
  </div>;
}
