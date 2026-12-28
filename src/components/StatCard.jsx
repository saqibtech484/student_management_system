import React from "react"; // JSX ke liye React zaroori hai
export default function StatCard({ label, value, note, icon: Icon, tone = "blue" }) {
  return <div className="stat-card"><div className={`stat-icon ${tone}`}><Icon size={21}/></div><div><p>{label}</p><h2>{value}</h2><small>{note}</small></div></div>;
}
