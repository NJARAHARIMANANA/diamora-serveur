const { Pool } = require("pg");
(async () => {
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false }
  });
  try {
    const res = await pool.query("SELECT * FROM users ORDER BY id DESC LIMIT 10");
    console.table(res.rows);
  } catch (e) {
    console.error("Jereo ny anaran-databatra:", e.message);
  } finally {
    await pool.end();
  }
})();
