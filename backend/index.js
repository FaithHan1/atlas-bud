const express = require('express');
const mysql = require('mysql2/promise');
const dotenv = require('dotenv');
const cors = require('cors');

// Load environment variables from .env file
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());

console.log('DB config being used by app:', {
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  db: process.env.DB_NAME,
  pw: JSON.stringify(process.env.DB_PASSWORD),
  pwLength: process.env.DB_PASSWORD ? process.env.DB_PASSWORD.length : 0,
});

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  port: 3306,
  ssl: { rejectUnauthorized: false },
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

// Endpoint: GET /api/visits
app.get('/api/visits', async (req, res) => {
  const userId = req.query.user_id;

  if (!userId) {
    return res.status(400).json({ error: 'Missing user_id query parameter' });
  }

  try {
    const [rows] = await pool.query(
      `SELECT v.visit_id, v.place_id, p.city, p.country, p.lat, p.lng, v.visit_date 
       FROM Visit v 
       JOIN Place p ON v.place_id = p.place_id 
       WHERE v.user_id = ?`,
      [userId]
    );

    res.json(rows);
  } catch (error) {
    console.error('Error fetching visits:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Start the server
app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});