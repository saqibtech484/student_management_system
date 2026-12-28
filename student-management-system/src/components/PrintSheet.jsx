import React from "react";
import { createPortal } from "react-dom";
import { Printer, X } from "lucide-react";

// Receipt / result card. Print dialog mein "Save as PDF" chun sakte hain.
export default function PrintSheet({ onClose, children }) {
  return createPortal(<div className="print-portal modal-backdrop">
    <div className="modal">
      <div className="print-actions">
        <button className="primary-button" onClick={() => window.print()}><Printer size={16}/> Print / Save PDF</button>
        <button className="icon-button" onClick={onClose} aria-label="Close"><X/></button>
      </div>
      <div className="print-area">{children}</div>
    </div>
  </div>, document.body);
}
