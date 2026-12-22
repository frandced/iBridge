
require("dotenv").config();

const express = require("express");
const cors = require("cors");

const app = express();
const PORT = process.env.PORT || 3001;

const { getPool } = require("./db");

const salesRegisterRoutes = require("./routes/salesregister");

app.use(cors({
  origin: process.env.FRONTEND_URL || "http://localhost:5173",
}));

app.use(express.json());

app.get("/", (req, res) => {
  res.json({
    application: "STRIDE Backend",
    status: "Running",
  });
});

app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message: "STRIDE API is running",
  });
});

app.get("/api/db-test", async (req, res) => {
  try {
    const pool = await getPool();

    const result = await pool.request().query(`
      SELECT
        DB_NAME() AS DatabaseName,
        @@SERVERNAME AS ServerName,
        GETDATE() AS ServerDateTime
    `);

    res.json({
      success: true,
      message: "Database connection successful",
      data: result.recordset[0],
    });

  } catch (error) {
    console.error("SQL connection error:", error.message);

    res.status(500).json({
      success: false,
      message: "Database connection failed",
      error: error.message,
    });
  }
});

app.use("/api/sales-register", salesRegisterRoutes);

app.listen(PORT, () => {
  console.log(`STRIDE API running at http://localhost:${PORT}`);
});
