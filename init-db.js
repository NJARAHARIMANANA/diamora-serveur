const fs = require("node:fs");
const { Pool } = require("pg");

async function main() {
  if (!process.env.DATABASE_URL) {
    throw new Error("Tsy napetraka ny DATABASE_URL.");
  }
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false }
  });
  try {
    for (const file of ["./db/schema.sql", "./db/schema-otp-momo.sql"]) {
      if (fs.existsSync(file)) {
        const sql = fs.readFileSync(file, "utf8");
        await pool.query(sql);
        console.log("OK:", file);
      }
    }
  } finally {
    await pool.end();
  }
}

main().catch((err) => {
  console.error("HADISOANA:", err.message);
  process.exit(1);
});
