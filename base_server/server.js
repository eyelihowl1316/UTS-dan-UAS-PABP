const path = require("path");
require("dotenv").config({
  path: path.join(__dirname, ".env"),
});


const express = require("express");
const cors = require("cors");
const { initializeDatabase } = require("./src/config/database");
const fieldsRoutes = require("./src/routes/fieldRoutes");
const schedulesRoutes = require("./src/routes/scheduleRoutes");
const bookingsRoutes = require("./src/routes/bookingRoutes");
const paymentsRoutes = require("./src/routes/paymentRoutes");
const pricesRoutes = require("./src/routes/priceRoutes");
const reportsRoutes = require("./src/routes/reportRoutes");
const profileRoutes = require("./src/routes/profileRoutes");
const authMiddleware = require("./src/middlewares_helpers/auth-middleware");
const authorize = require("./src/middlewares_helpers/authorize");
const ownerRoutes = require("./src/routes/ownerRoutes");

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(
  cors({ origin: process.env.FRONTEND_ORIGIN || "http://localhost:5173" }),
);
app.use(express.json({ limit: "12mb" }));
app.use(express.urlencoded({ extended: true }));
app.use((req, res, next) => {
  req.body = req.body || {};
  next();
});
app.use(
  "/uploads",
  express.static(path.join(__dirname, "uploads"))
);

app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "MJBCourt API berjalan",
    endpoints: [
      "/api/fields",
      "/api/schedules",
      "/api/bookings",
      "/api/payments",
      "/api/prices",
      "/api/reports/summary",
      "/api/profile",
    ],
  });
});

app.get("/api/health", (req, res) => {
  res.json({ success: true, message: "OK" });
});

app.get("/api/time", (req, res) => {
  res.json({
    success: true,
    data: {
      server_time: new Date().toISOString(),
    },
  });
});

app.use("/api/fields", authMiddleware, fieldsRoutes);
app.use("/api/schedules", authMiddleware, schedulesRoutes);
app.use("/api/bookings", authMiddleware, bookingsRoutes);
app.use("/api/payments",authMiddleware, authorize ("owner", "admin"), paymentsRoutes);
app.use("/api/prices", authMiddleware, pricesRoutes);
app.use("/api/reports",authMiddleware, authorize("owner"), reportsRoutes);
app.use("/api/profile", authMiddleware, profileRoutes);
app.use("/api/auth", require("./src/routes/auth"));
app.use("/api/customer-payments", authMiddleware, require("./src/routes/customerPaymentRoutes"));
app.use("/api/owner", authMiddleware, ownerRoutes);
app.use("/api/auth", require("./src/routes/passwordReset")); 

app.use((req, res) => {
  res.status(404).json({ success: false, message: "Endpoint tidak ditemukan" });
});

async function start() {
  await initializeDatabase();
  app.listen(PORT, () => {
    console.log(`MJBCourt API berjalan di http://localhost:${PORT}`);
  });
  setInterval(async () => {
    try {
      const { dbRun } = require("./src/middlewares_helpers/sqlite3_helpers");
      await dbRun(`UPDATE bookings SET status = 'Dibatalkan', updated_at = CURRENT_TIMESTAMP
        WHERE payment_method = 'Transfer Bank' AND status = 'Menunggu'
        AND expires_at IS NOT NULL AND expires_at <= ?
        AND id IN (SELECT booking_id FROM payments WHERE proof_uri IS NULL)`, [new Date().toISOString()]);
    } catch (error) { console.error("Gagal memeriksa booking kedaluwarsa:", error.message); }
  }, 15000).unref();
}

start().catch((error) => {
  console.error("Gagal menyiapkan database:", error.message);
  process.exitCode = 1;
});
