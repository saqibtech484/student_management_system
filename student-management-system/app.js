const express = require("express");
const cors = require("cors");
const { securityHeaders, rejectOperators, corsOptions } = require("./middleware/security");

const app = express();

app.disable("x-powered-by");
app.set("query parser", "simple"); // ?a[$ne]=1 jaise nested query objects band
app.use(securityHeaders);
app.use(cors(corsOptions));
app.use(express.json({ limit: "500kb" }));
app.use(rejectOperators);

app.get("/api/health", (req, res) => {
  res.json({ message: "Student Management API is running" });
});

app.use("/api/auth", require("./routes/authRoutes"));
app.use("/api/accounts", require("./routes/accountRoutes"));
app.use("/api/students", require("./routes/studentRoutes"));
app.use("/api/attendance", require("./routes/attendanceRoutes"));
app.use("/api/results", require("./routes/resultRoutes"));
app.use("/api/fees", require("./routes/feeRoutes"));
app.use("/api/dashboard", require("./routes/dashboardRoutes"));
app.use("/api/portal", require("./routes/portalRoutes"));
app.use("/api/logs", require("./routes/logRoutes"));

// Sab errors yahan aate hain. Andar ki detail user ko nahi dikhate.
app.use((err, req, res, next) => {
  if (err.status) return res.status(err.status).json({ message: err.message });
  if (err.code === 11000) return res.status(409).json({ message: "Yeh record pehle se mojood hai" });
  if (err.name === "ValidationError" || err.name === "CastError") return res.status(400).json({ message: "Data sahi nahi hai, fields check karein" });
  console.error(err);
  res.status(500).json({ message: "Server error" });
});

module.exports = app;
