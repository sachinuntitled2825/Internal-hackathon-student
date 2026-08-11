require("dotenv").config();
const express = require("express");
const cors = require("cors");
const morgan = require("morgan");
const { connect, disconnect } = require("./db");

const app = express();
app.use(cors());
app.use(express.json());
app.use(morgan("dev"));

app.use("/api/auth", require("./routes/auth"));
app.use("/api/classes", require("./routes/classRoutes"));
app.use("/api/sessions", require("./routes/sessionRoutes"));
app.use("/api/attendance", require("./routes/attendanceRoutes"));
app.use("/api/tasks", require("./routes/taskRoutes"));
app.use("/api", require("./routes/timetableRoutes"));
app.use("/api/analytics", require("./routes/analyticsRoutes"));

app.get("/api/health", (req, res) => res.json({ status: "ok", time: new Date().toISOString() }));
app.post("/api/debug", (req, res) => {
  console.error("[client-error]", req.body);
  res.json({ ok: true });
});

const path = require("path");
const distDir = path.resolve(__dirname, "..", "..", "client", "dist");
if (require("fs").existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get(/^\/(?!api\/).*/, (req, res) => res.sendFile(path.join(distDir, "index.html")));
}

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ message: err.message });
});

async function main() {
  await connect();
  const { seedIfEmpty } = require("../seed/seed");
  await seedIfEmpty();
  const PORT = process.env.PORT || 5000;
  const server = app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));

  const fs = require("fs");
  const https = require("https");
  const certDir = require("path").resolve(__dirname, "..", "certs");
  const keyFile = process.env.HTTPS_KEY || require("path").join(certDir, "key.pem");
  const certFile = process.env.HTTPS_CERT || require("path").join(certDir, "cert.pem");
  const HTTPS_PORT = process.env.HTTPS_PORT || 5443;
  if (fs.existsSync(keyFile) && fs.existsSync(certFile)) {
    const httpsServer = https.createServer({ key: fs.readFileSync(keyFile), cert: fs.readFileSync(certFile) }, app);
    httpsServer.listen(HTTPS_PORT, () => console.log(`HTTPS (self-signed, for phone camera) on https://localhost:${HTTPS_PORT}`));
  }

  const shutdown = async () => {
    server.close();
    await disconnect();
    process.exit(0);
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

main().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
