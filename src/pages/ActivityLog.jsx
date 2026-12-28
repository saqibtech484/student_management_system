import React, { useEffect, useState } from "react";
import api, { errorText } from "../services/api";
import { ROLE_LABELS } from "../services/session";

export default function ActivityLog() {
  const [logs, setLogs] = useState([]);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");

  useEffect(() => { api.get("/logs").then(r => setLogs(r.data)).catch(e => setError(errorText(e, "Log load nahi hua"))); }, []);
  const shown = logs.filter(l => `${l.actorName} ${l.action} ${l.details}`.toLowerCase().includes(search.toLowerCase()));

  return <div className="page-wrap">
    <div className="page-heading"><div><p className="eyebrow">SECURITY</p><h1>Activity log</h1><p className="muted">Kis ne kya kiya (aakhri 300).</p></div></div>
    {error && <div className="alert-error">{error}</div>}
    <section className="panel">
      <div className="toolbar"><input className="status-select search-input" placeholder="Search..." value={search} onChange={e => setSearch(e.target.value)}/><span className="muted">{shown.length} entries</span></div>
      {shown.length ? <div className="table-scroll"><table><thead><tr><th>Time</th><th>User</th><th>Role</th><th>Action</th><th>Details</th></tr></thead>
        <tbody>{shown.map(l => <tr key={l._id}><td>{new Date(l.createdAt).toLocaleString()}</td><td><strong>{l.actorName}</strong></td><td>{ROLE_LABELS[l.role]}</td><td>{l.action}</td><td>{l.details}</td></tr>)}</tbody></table></div>
        : <div className="empty-state">Abhi koi activity nahi.</div>}
    </section>
  </div>;
}
