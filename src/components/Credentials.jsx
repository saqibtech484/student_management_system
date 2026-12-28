import React from "react";
import Modal from "./Modal";

// Naya password sirf aik dafa dikhaya jata hai
export default function Credentials({ data, onClose }) {
  return <Modal title="Login details" subtitle="Yeh password dobara nahi dikhega. Abhi note karke user ko de dein." onClose={onClose}>
    <div className="credential-box">
      <span>Email</span><code>{data.email}</code>
      <span>Password</span><code>{data.password}</code>
    </div>
    <div className="modal-actions">
      <button className="secondary-button" onClick={() => navigator.clipboard?.writeText(`Email: ${data.email}\nPassword: ${data.password}`)}>Copy</button>
      <button className="primary-button" onClick={onClose}>Done</button>
    </div>
  </Modal>;
}
