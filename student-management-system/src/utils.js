// Local date (YYYY-MM-DD); toISOString UTC date deta hai jo Pakistan mein raat ko ghalat hoti hai
export function localDate(value = new Date()) {
  const d = new Date(value);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

// CSV file download (Excel mein khul jati hai)
export function downloadCSV(name, rows) {
  // =,+,-,@ se shuru hone wali value ko formula banne se rokte hain
  const cell = v => { const t = String(v ?? ""); return `"${(/^[=+\-@]/.test(t) ? "'" + t : t).replace(/"/g, '""')}"`; };
  const blob = new Blob(["\ufeff" + rows.map(r => r.map(cell).join(",")).join("\n")], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
}

export const money = (n) => `Rs. ${Number(n || 0).toLocaleString()}`;

export const grade = (p) => (p >= 80 ? "A+" : p >= 70 ? "A" : p >= 60 ? "B" : p >= 50 ? "C" : "F");

export function feeStatus(fee) {
  if (fee.totalAmount - fee.paidAmount <= 0) return "Paid";
  if (fee.dueDate && fee.dueDate.slice(0, 10) < localDate()) return "Overdue";
  return fee.paidAmount > 0 ? "Partial" : "Pending";
}
