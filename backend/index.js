const express = require('express');
const mysql = require('mysql2/promise');
const dotenv = require('dotenv');
const cors = require('cors');
const crypto = require('crypto');

// Load environment variables from .env file
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// console.log('DB config being used by app:', {
//   host: process.env.DB_HOST,
//   user: process.env.DB_USER,
//   db: process.env.DB_NAME,
//   pw: JSON.stringify(process.env.DB_PASSWORD),
//   pwLength: process.env.DB_PASSWORD ? process.env.DB_PASSWORD.length : 0,
// });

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

// Helper function to hash passwords
function hashPassword(password) {
  return crypto.createHash('sha256').update(password).digest('hex');
}

// Endpoint: POST /api/register
app.post('/api/register', async (req, res) => {
  const { username, password, email } = req.body;

  if (!username || !password || !email) {
    return res.status(400).json({ error: 'Username, email, and password are required' });
  }

  if (username.length > 50) {
    return res.status(400).json({ error: 'Username must be 50 characters or less' });
  }

  try {
    // Check if username already exists
    const [existing] = await pool.query(
      'SELECT uuid FROM `User` WHERE username = ?',
      [username]
    );

    if (existing.length > 0) {
      return res.status(409).json({ error: 'Username already exists' });
    }

    // Generate UUID and hash password
    const uuid = crypto.randomUUID();
    const passwordHash = hashPassword(password);

    // Insert new user
    await pool.query(
      'INSERT INTO `User` (uuid, username, password_hash, email, created_at, is_public) VALUES (?, ?, ?, ?, NOW(), TRUE)',
      [uuid, username, passwordHash, email]
    );

    res.status(201).json({ 
      message: 'User registered successfully',
      uuid,
      username 
    });
  } catch (error) {
    console.error('Error registering user:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Endpoint: POST /api/login
app.post('/api/login', async (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password are required' });
  }

  try {
    const passwordHash = hashPassword(password);

    // Find user with matching username and password
    const [rows] = await pool.query(
      'SELECT uuid, username, email, bio, is_public FROM `User` WHERE username = ? AND password_hash = ?',
      [username, passwordHash]
    );

    if (rows.length === 0) {
      return res.status(401).json({ error: 'Invalid username or password' });
    }

    const user = rows[0];
    res.json({
      message: 'Login successful',
      user: {
        uuid: user.uuid,
        username: user.username,
        email: user.email,
        bio: user.bio,
        isPublic: user.is_public
      }
    });
  } catch (error) {
    console.error('Error logging in:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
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