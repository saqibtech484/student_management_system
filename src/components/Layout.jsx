import React, { useEffect, useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { GraduationCap, LayoutDashboard, Users, ClipboardCheck, BookOpen, Wallet, LogOut, Menu, KeyRound, UserCog, History } from "lucide-react";
import api from "../services/api";
import { clearSession, getUser, setSession, ROLE_LABELS } from "../services/session";

const ALL = ["admin", "coadmin", "teacher", "staff", "student"];
const links = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard, end: true, roles: ["admin", "coadmin"] },
  { to: "/", label: "My portal", icon: LayoutDashboard, end: true, roles: ["student"] },
  { to: "/students", label: "Students", icon: Users, roles: ["admin", "coadmin", "teacher", "staff"] },
  { to: "/attendance", label: "Attendance", icon: ClipboardCheck, roles: ["admin", "coadmin", "teacher"] },
  { to: "/results", label: "Results", icon: BookOpen, roles: ["admin", "coadmin", "teacher"] },
  { to: "/fees", label: "Fees", icon: Wallet, roles: ["admin", "coadmin", "staff"] },
  { to: "/accounts", label: "Accounts", icon: UserCog, roles: ["admin", "coadmin"] },
  { to: "/activity", label: "Activity log", icon: History, roles: ["admin"] },
  { to: "/profile", label: "My account", icon: KeyRound, roles: ALL }
];

export default function Layout() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [user, setUser] = useState(getUser() || {});

  // Server se taza maloomat (naam, classes) le aao
  useEffect(() => {
    api.get("/auth/me").then(({ data }) => { setSession(null, data.user); setUser(data.user); }).catch(() => {});
  }, []);

  function logout() {
    clearSession();
    navigate("/login");
  }

  return <div className="app-shell">
    <aside className={`sidebar ${open ? "sidebar-open" : ""}`}>
      <div className="brand"><span className="brand-icon"><GraduationCap size={23}/></span><span>Campus<span className="brand-light">Desk</span></span></div>
      <p className="nav-caption">WORKSPACE</p>
      <nav>{links.filter(l => l.roles.includes(user.role)).map(({to,label,icon:Icon,end}) => <NavLink key={label} to={to} end={end} onClick={()=>setOpen(false)} className={({isActive})=>`nav-link ${isActive?"active":""}`}><Icon size={19}/><span>{label}</span></NavLink>)}</nav>
      <div className="sidebar-bottom"><div className="admin-mini"><div className="avatar">{(user.name || "U").slice(0,1).toUpperCase()}</div><div><strong>{user.name}</strong><small>{ROLE_LABELS[user.role]} account</small></div></div><button className="logout-button" onClick={logout}><LogOut size={17}/> Sign out</button></div>
    </aside>
    <main className="main-area">
      <header className="topbar"><button className="mobile-menu" onClick={()=>setOpen(!open)} aria-label="Menu"><Menu/></button><div><span className="topbar-label">STUDENT MANAGEMENT</span><strong>{ROLE_LABELS[user.role]} Portal</strong></div><div className="topbar-right"><span className="online-dot"></span> {user.email}</div></header>
      <div className="page-content"><Outlet/></div>
    </main>
  </div>;
}
