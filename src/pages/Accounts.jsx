import React, { useEffect, useState } from "react";
import { Plus, Trash2, Pencil, KeyRound, Power } from "lucide-react";
import api, { errorText } from "../services/api";
import { getUser, ROLE_LABELS } from "../services/session";
import { downloadCSV } from "../utils";
import Modal from "../components/Modal";
import Credentials from "../components/Credentials";

const emptyForm = { name: "", email: "", password: "", studentId: "", classes: [] };

export default function Accounts() {
  const me = getUser();
  const tabs = me.role === "admin" ? ["coadmin", "teacher", "staff", "student"] : ["teacher", "staff", "student"];
  const [tab, setTab] = useState(tabs[0]);
  const [users, setUsers] = useState([]);
  const [students, setStudents] = useState([]);
  const [classes, setClasses] = useState([]);
  const [search, setSearch] = useState("");
  const [modal, setModal] = useState(null); // null | "add" | user (edit)
  const [form, setForm] = useState(emptyForm);
  const [credentials, setCredentials] = useState(null);
  const [bulk, setBulk] = useState(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function load() {
    try {
      const [u, s, c] = await Promise.all([api.get("/accounts"), api.get("/students"), api.get("/students/classes")]);
      setUsers(u.data); setStudents(s.data); setClasses(c.data);
    } catch (e) { setError(errorText(e, "Accounts load nahi hue")); }
  }
  useEffect(() => { load(); }, []);

  const shown = users.filter(u => u.role === tab && `${u.name} ${u.email}`.toLowerCase().includes(search.toLowerCase()));
  const withoutAccount = students.filter(s => !s.hasAccount);

  function open(user) {
    setError(""); setMessage("");
    setForm(user === "add" ? emptyForm : { ...emptyForm, name: user.name, email: user.email, classes: user.classes || [] });
    setModal(user);
  }

  async function submit(e) {
    e.preventDefault(); setBusy(true); setError("");
    try {
      if (modal === "add") {
        const { data } = await api.post("/accounts", { ...form, role: tab });
        setCredentials({ email: data.user.email, password: data.password });
      } else {
        await api.put(`/accounts/${modal._id}`, { name: form.name, email: form.email, classes: form.classes });
        setMessage("Account update ho gaya.");
      }
      setModal(null); await load();
    } catch (e) { setError(errorText(e, "Save nahi hua")); }
    finally { setBusy(false); }
  }

  async function act(action, done) {
    setError(""); setMessage("");
    try { await action(); if (done) setMessage(done); await load(); }
    catch (e) { setError(errorText(e, "Kaam nahi hua")); }
  }

  const resetPassword = u => window.confirm(`${u.name} ka password reset karein?`) && act(async () => {
    const { data } = await api.post(`/accounts/${u._id}/reset-password`, {});
    setCredentials({ email: u.email, password: data.password });
  });
  const toggle = u => act(() => api.put(`/accounts/${u._id}`, { active: !u.active }), u.active ? "Account band kar diya." : "Account chalu kar diya.");
  const remove = u => window.confirm(`${u.name} ka login account delete karein?`) && act(() => api.delete(`/accounts/${u._id}`), "Account delete ho gaya.");

  async function createAll() {
    if (!window.confirm(`${withoutAccount.filter(s => s.status === "Active").length} active students ke login banayein?`)) return;
    setBusy(true);
    await act(async () => {
      const { data } = await api.post("/accounts/students/bulk");
      setBulk(data);
    });
    setBusy(false);
  }

  const downloadBulk = () => downloadCSV("student-logins.csv", [["Name", "Roll number", "Class", "Email", "Password"], ...bulk.created.map(c => [c.name, c.rollNumber, c.className, c.email, c.password])]);
  const toggleClass = c => setForm({ ...form, classes: form.classes.includes(c) ? form.classes.filter(x => x !== c) : [...form.classes, c] });

  return <div className="page-wrap">
    <div className="page-heading"><div><p className="eyebrow">ACCESS</p><h1>Accounts</h1><p className="muted">Portal ke email aur password yahan se banayein.</p></div>
      <div className="button-row">
        {tab === "student" && <button className="secondary-button" onClick={createAll} disabled={busy || !withoutAccount.length}>{busy ? "Ban rahe hain..." : "Sab students ke login banayein"}</button>}
        <button className="primary-button" onClick={() => open("add")}><Plus size={17}/> Add {ROLE_LABELS[tab].toLowerCase()}</button>
      </div></div>
    <div className="tabs">{tabs.map(t => <button key={t} className={t === tab ? "tab active" : "tab"} onClick={() => setTab(t)}>{ROLE_LABELS[t]}{t === "staff" ? "" : "s"} ({users.filter(u => u.role === t).length})</button>)}</div>
    {message && <div className="alert-success">{message}</div>}{error && !modal && <div className="alert-error">{error}</div>}
    <section className="panel">
      <div className="toolbar"><input className="status-select search-input" placeholder="Search name, email..." value={search} onChange={e => setSearch(e.target.value)}/><span className="muted">{shown.length} account(s)</span></div>
      {shown.length ? <div className="table-scroll"><table><thead><tr><th>Name</th><th>Login email</th>{tab === "teacher" && <th>Classes</th>}<th>Last sign in</th><th>Status</th><th>Actions</th></tr></thead>
        <tbody>{shown.map(u => <tr key={u._id}>
          <td><strong>{u.name}</strong></td><td>{u.email || <span className="muted">Email set nahi</span>}<small className="table-sub">{u.emailVerified ? "Verified" : "Not verified"}</small></td>
          {tab === "teacher" && <td>{u.classes.join(", ") || "—"}</td>}
          <td>{u.lastLogin ? new Date(u.lastLogin).toLocaleString() : "Never"}</td>
          <td><span className={`status ${u.active ? "status-active" : "status-inactive"}`}>{u.active ? "Active" : "Disabled"}</span></td>
          <td><div className="action-buttons">
            <button className="icon-button" title="Edit" onClick={() => open(u)}><Pencil size={15}/></button>
            <button className="icon-button" title="Reset password" onClick={() => resetPassword(u)}><KeyRound size={15}/></button>
            <button className="icon-button" title={u.active ? "Disable" : "Enable"} onClick={() => toggle(u)}><Power size={15}/></button>
            <button className="icon-button danger" title="Delete" onClick={() => remove(u)}><Trash2 size={15}/></button>
          </div></td></tr>)}</tbody></table></div> : <div className="empty-state">Abhi koi account nahi.</div>}
    </section>

    {modal && <Modal title={modal === "add" ? `New ${ROLE_LABELS[tab].toLowerCase()} account` : "Edit account"} onClose={() => setModal(null)}>
      <form onSubmit={submit} className="form-grid">
        {tab === "student" && modal === "add" ? <label className="full-span">Student *<select required value={form.studentId} onChange={e => setForm({ ...form, studentId: e.target.value, email: students.find(s => s._id === e.target.value)?.email || "" })}>
          <option value="">Select student</option>{withoutAccount.map(s => <option key={s._id} value={s._id}>{s.name} ({s.rollNumber})</option>)}</select></label>
          : tab !== "student" && <label>Full name *<input required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })}/></label>}
        <label className={tab === "student" ? "full-span" : ""}>Email (login) *<input type="email" required={modal === "add" || Boolean(modal.email)} value={form.email} onChange={e => setForm({ ...form, email: e.target.value })}/></label>
        {modal === "add" && <label className="full-span">Password<input minLength="8" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} placeholder="Khali chhorein to khud ban jayega"/></label>}
        {tab === "teacher" && <div className="full-span"><span className="field-title">Assigned classes</span>
          {classes.length ? <div className="check-list">{classes.map(c => <label key={c}><input type="checkbox" checked={form.classes.includes(c)} onChange={() => toggleClass(c)}/> {c}</label>)}</div>
            : <p className="muted">Pehle students add karein, un ki classes yahan aayengi.</p>}</div>}
        {error && <div className="alert-error full-span">{error}</div>}
        <div className="modal-actions full-span"><button type="button" className="secondary-button" onClick={() => setModal(null)}>Cancel</button><button className="primary-button" disabled={busy}>{busy ? "Saving..." : "Save"}</button></div>
      </form>
    </Modal>}

    {credentials && <Credentials data={credentials} onClose={() => setCredentials(null)}/>}
    {bulk && <Modal title={`${bulk.created.length} login ban gaye`} subtitle="CSV abhi download karein, passwords dobara nahi dikhenge." onClose={() => (!bulk.created.length || window.confirm("Kya aap ne CSV download kar li hai?")) && setBulk(null)}>
      {bulk.skipped.length > 0 && <div className="alert-error">In students ka login nahi bana:{bulk.skipped.map(s => <div key={s.rollNumber}>{s.name} ({s.rollNumber}): {s.reason}</div>)}</div>}
      <div className="modal-actions"><button className="primary-button" onClick={downloadBulk} disabled={!bulk.created.length}>Download CSV</button></div>
    </Modal>}
  </div>;
}
