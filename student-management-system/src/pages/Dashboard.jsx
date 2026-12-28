import React, { useEffect, useState } from "react";
import { Users, UserCheck, Wallet, UserCog, ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import api, { errorText } from "../services/api";
import { localDate, money } from "../utils";
import StatCard from "../components/StatCard";

const empty = { totalStudents:0, activeStudents:0, teachers:0, staff:0, resultsCount:0, feeCollected:0, feeOutstanding:0, today:{Present:0,Absent:0,Leave:0}, recent:[] };

export default function Dashboard() {
  const [data,setData] = useState(empty);
  const [error,setError] = useState("");

  useEffect(()=>{ api.get("/dashboard",{params:{date:localDate()}}).then(r=>setData(r.data)).catch(e=>setError(errorText(e,"Could not load dashboard data"))); },[]);

  const chartData = ["Present","Absent","Leave"].map(status=>({name:status,count:data.today[status]}));
  const marked = chartData.some(c=>c.count>0);

  return <div className="page-wrap">
    <div className="page-heading"><div><p className="eyebrow">OVERVIEW</p><h1>Dashboard</h1><p className="muted">Here is what's happening at your institution.</p></div><Link className="primary-button" to="/students"> <Users size={17}/> Manage students</Link></div>
    {error && <div className="alert-error">{error}</div>}
    <div className="stats-grid">
      <StatCard label="Total students" value={data.totalStudents} note={`${data.activeStudents} active`} icon={Users} tone="blue"/>
      <StatCard label="Teachers / Staff" value={`${data.teachers} / ${data.staff}`} note="Portal accounts" icon={UserCog} tone="green"/>
      <StatCard label="Fee collected" value={money(data.feeCollected)} note={`Outstanding ${money(data.feeOutstanding)}`} icon={Wallet} tone="orange"/>
      <StatCard label="Results recorded" value={data.resultsCount} note="Subject result entries" icon={UserCheck} tone="purple"/>
    </div>
    <div className="dashboard-grid">
      <section className="panel chart-panel"><div className="panel-heading"><div><h2>Today's attendance</h2><p>Attendance status overview</p></div><span className="date-pill">{new Date().toLocaleDateString()}</span></div>
        <div className="chart-area">{marked ? <ResponsiveContainer width="100%" height="100%"><BarChart data={chartData}><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#edf0f5"/><XAxis dataKey="name" axisLine={false} tickLine={false}/><YAxis allowDecimals={false} axisLine={false} tickLine={false}/><Tooltip/><Bar dataKey="count" fill="#4f70df" radius={[7,7,0,0]} barSize={42}/></BarChart></ResponsiveContainer> : <div className="empty-chart">No attendance recorded today yet.</div>}</div>
      </section>
      <section className="panel quick-panel"><div className="panel-heading"><div><h2>Quick actions</h2><p>Common tasks</p></div></div>
        <Link to="/accounts" className="quick-action"><span className="quick-icon blue"><UserCog size={18}/></span><span><strong>Manage accounts</strong><small>Portal logins banayein</small></span><ArrowUpRight size={17}/></Link>
        <Link to="/attendance" className="quick-action"><span className="quick-icon green"><UserCheck size={18}/></span><span><strong>Mark attendance</strong><small>Record daily attendance</small></span><ArrowUpRight size={17}/></Link>
        <Link to="/fees" className="quick-action"><span className="quick-icon orange"><Wallet size={18}/></span><span><strong>Record fee payment</strong><small>Track student fees</small></span><ArrowUpRight size={17}/></Link>
      </section>
    </div>
    <section className="panel table-panel"><div className="panel-heading"><div><h2>Recently added students</h2><p>Latest student registrations</p></div><Link className="text-link" to="/students">View all <ArrowUpRight size={15}/></Link></div>
      {data.recent.length ? <div className="table-scroll"><table><thead><tr><th>Student</th><th>Roll number</th><th>Class</th><th>Status</th></tr></thead><tbody>{data.recent.map(s=><tr key={s._id}><td><strong>{s.name}</strong><small className="table-sub">{s.email || "No email added"}</small></td><td>{s.rollNumber}</td><td>{s.className}</td><td><span className={`status ${s.status==="Active"?"status-active":"status-inactive"}`}>{s.status}</span></td></tr>)}</tbody></table></div> : <div className="empty-state">No students yet. Add your first student to get started.</div>}
    </section>
  </div>;
}
