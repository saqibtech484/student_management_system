import React from "react";
import { X } from "lucide-react";

export default function Modal({ title, subtitle, onClose, children }) {
  return <div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)onClose();}}>
    <div className="modal">
      <div className="modal-heading"><div><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div><button type="button" className="icon-button" onClick={onClose} aria-label="Close"><X/></button></div>
      {children}
    </div>
  </div>;
}
