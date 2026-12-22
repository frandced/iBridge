
const path = require("path");
const dotenv = require("dotenv");
const sql = require("mssql");

const envPath = path.join(__dirname, ".env");
const envResult = dotenv.config({ path: envPath });

console.log("ENV FILE:", envPath);
console.log("ENV LOAD ERROR:", envResult.error || "None");
console.log("DB SERVER:", process.env.DB_SERVER || "MISSING");
console.log("DB DATABASE:", process.env.DB_DATABASE || "MISSING");

const config = {
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  server: process.env.DB_SERVER,
  port: Number(process.env.DB_PORT || 1433),
  database: process.env.DB_DATABASE,

  options: {
    encrypt: false,
    trustServerCertificate: true,
  },
};

console.log("SQL CONFIG CHECK:", {
  server: config.server,
  database: config.database,
  user: config.user,
  passwordLoaded: Boolean(config.password),
});

async function getPool() {
  if (!config.server || !config.database || !config.user || !config.password) {
    throw new Error("Missing required SQL environment variables.");
  }

  return await sql.connect(config);
}

module.exports = { sql, getPool };
