import express from "express";
import cors from "cors";
import pkg from "pg";
import dotenv from "dotenv";

dotenv.config({
  path: ".env.local"
});

const { Pool } = pkg;

const app = express();

app.use(cors());
app.use(express.json());

// console.log("first",process.env.DATABASE_URL)

const pool = new Pool({
  connectionString: process.env.DATABASE_URL
});

async function initDB() {
  let retries = 10;

  while (retries) {
    try {
      await pool.query(`
        CREATE TABLE IF NOT 
        EXISTS todos (
          id SERIAL PRIMARY KEY,
          title VARCHAR(255) NOT NULL
        );
      `);

      console.log("Database connected");
      return;
    } catch (err) {
      console.log("Waiting for PostgreSQL...");
      retries--;

      await new Promise((resolve) =>
        setTimeout(resolve, 5000)
      );
    }
  }

  throw new Error("PostgreSQL not available");
}

initDB();

app.get("/todos", async (req, res) => {
  const result = await pool.query(
    "SELECT * FROM todos ORDER BY id DESC"
  );

  res.json(result.rows);
});

app.post("/todos", async (req, res) => {
  const { title } = req.body;

  const result = await pool.query(
    "INSERT INTO todos(title) VALUES($1) RETURNING *",
    [title]
  );

  res.json(result.rows[0]);
});

app.delete("/todos/:id", async (req, res) => {
  await pool.query(
    "DELETE FROM todos WHERE id=$1",
    [req.params.id]
  );

  res.json({ success: true });
});

app.listen(5000, () =>
  console.log("Server running on port 5000")
);