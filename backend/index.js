const express = require("express");
const mysql = require("mysql2/promise");
const dotenv = require("dotenv");
const cors = require("cors");
const crypto = require("crypto");

// Load environment variables from .env file
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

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

// Helper function to hash passwords
function hashPassword(password) {
  return crypto.createHash("sha256").update(password).digest("hex");
}

// Endpoint: GET /api/shared-places/:userId
app.get('/api/shared-places/:userId', async (req, res) => {
  const { userId } = req.params;
  const sinceDate = new Date(Date.now() - 2 * 365 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10); // 2 years ago
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [rows] = await connection.query(
      `SELECT u.uuid, u.username, u.email, COUNT(*) AS shared_places
       FROM Visit v1
       JOIN Visit v2 ON v1.place_id = v2.place_id AND v2.user_id <> ?
       JOIN User u ON u.uuid = v2.user_id
       WHERE v1.user_id = ?
         AND v1.visit_date >= ?
         AND v2.visit_date >= ?
         AND NOT EXISTS (
           SELECT 1
           FROM Friendship f
           WHERE ((f.user_id_1 = ? AND f.user_id_2 = u.uuid)
               OR (f.user_id_1 = u.uuid AND f.user_id_2 = ?))
             AND f.status = 'accepted'
         )
       GROUP BY u.uuid, u.username, u.email
       ORDER BY shared_places DESC
       LIMIT 15`,
      [userId, userId, sinceDate, sinceDate, userId, userId]
    );
    await connection.commit();
    connection.release();


    res.json(rows);
  } catch (error) {
    await connection.rollback();
    connection.release();
    console.error('Error fetching shared places:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});
  // Endpoint: GET /api/recommendations/:userId
  app.get('/api/recommendations/:userId', async (req, res) => {
    const { userId } = req.params;
    // Calculate the date 30 days ago in YYYY-MM-DD format
    const sinceDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    const limitCount = 15;
    try {
      const [rows] = await pool.query('CALL GetNewRecommendedDestinations(?, ?, ?)', [userId, sinceDate, limitCount]);
      res.json(rows[0]); // rows[0] contains the result set
    } catch (error) {
      console.error('Error fetching recommendations:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

// Endpoint: POST /api/register
app.post("/api/register", async (req, res) => {
  const { username, password, email } = req.body;

  if (!username || !password || !email) {
    return res
      .status(400)
      .json({ error: "Username, email, and password are required" });
  }

  if (username.length > 50) {
    return res
      .status(400)
      .json({ error: "Username must be 50 characters or less" });
  }

  try {
    // Check if username already exists
    const [existing] = await pool.query(
      "SELECT uuid FROM User WHERE username = ?",
      [username],
    );

    if (existing.length > 0) {
      return res.status(409).json({ error: "Username already exists" });
    }

    // Generate UUID and hash password
    const uuid = crypto.randomUUID();
    const passwordHash = hashPassword(password);

    // Insert new user
    await pool.query(
      "INSERT INTO User (uuid, username, password_hash, email, created_at, is_public) VALUES (?, ?, ?, ?, NOW(), TRUE)",
      [uuid, username, passwordHash, email],
    );

    res.status(201).json({
      message: "User registered successfully",
      uuid,
      username,
    });
  } catch (error) {
    console.error("Error registering user:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Endpoint: POST /api/login
app.post("/api/login", async (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res
      .status(400)
      .json({ error: "Username and password are required" });
  }

  try {
    const passwordHash = hashPassword(password);

    // Find user with matching username and password
    const [rows] = await pool.query(
      "SELECT uuid, username, email, bio, is_public FROM User WHERE username = ? AND password_hash = ?",
      [username, passwordHash],
    );

    if (rows.length === 0) {
      return res.status(401).json({ error: "Invalid username or password" });
    }

    const user = rows[0];
    res.json({
      message: "Login successful",
      user: {
        uuid: user.uuid,
        username: user.username,
        email: user.email,
        bio: user.bio,
        isPublic: user.is_public,
      },
    });
  } catch (error) {
    console.error("Error logging in:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Endpoint: GET /api/profile/:uuid
app.get("/api/profile/:uuid", async (req, res) => {
  const { uuid } = req.params;

  try {
    // Get user profile
    const [userRows] = await pool.query(
      "SELECT uuid, username, email, bio, created_at, is_public FROM User WHERE uuid = ?",
      [uuid],
    );

    if (userRows.length === 0) {
      return res.status(404).json({ error: "User not found" });
    }

    const user = userRows[0];

    // Get visit count
    const [visitCount] = await pool.query(
      "SELECT COUNT(*) as count FROM Visit WHERE user_id = ?",
      [uuid],
    );

    // Get friend count
    const [friendCount] = await pool.query(
      "SELECT COUNT(*) as count FROM Friendship WHERE (user_id_1 = ? OR user_id_2 = ?) AND status = ?",
      [uuid, uuid, "accepted"],
    );

    // Get recent visits with place details
    const [recentVisits] = await pool.query(
      `SELECT v.visit_id, v.visit_date, v.notes, p.place_id, p.city as city_name, p.country, p.lat as latitude, p.lng as longitude
       FROM Visit v
       JOIN Place p ON v.place_id = p.place_id
       WHERE v.user_id = ?
       ORDER BY v.visit_date DESC
       LIMIT 5`,
      [uuid],
    );

    res.json({
      user: {
        uuid: user.uuid,
        username: user.username,
        email: user.email,
        bio: user.bio,
        createdAt: user.created_at,
        isPublic: user.is_public,
      },
      stats: {
        visitCount: visitCount[0].count,
        friendCount: friendCount[0].count,
      },
      recentVisits,
    });
  } catch (error) {
    console.error("Error fetching profile:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Endpoint: PUT /api/profile/:uuid
app.put("/api/profile/:uuid", async (req, res) => {
  const { uuid } = req.params;
  const { bio, email } = req.body;

  try {
    // Check if user exists
    const [existing] = await pool.query(
      "SELECT uuid FROM User WHERE uuid = ?",
      [uuid],
    );

    if (existing.length === 0) {
      return res.status(404).json({ error: "User not found" });
    }

    // Update user profile
    await pool.query("UPDATE User SET bio = ?, email = ? WHERE uuid = ?", [
      bio || null,
      email,
      uuid,
    ]);

    // Fetch updated user data
    const [updated] = await pool.query(
      "SELECT uuid, username, email, bio, is_public FROM User WHERE uuid = ?",
      [uuid],
    );

    res.json({
      message: "Profile updated successfully",
      user: {
        uuid: updated[0].uuid,
        username: updated[0].username,
        email: updated[0].email,
        bio: updated[0].bio,
        isPublic: updated[0].is_public,
      },
    });
  } catch (error) {
    console.error("Error updating profile:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Endpoint: GET /api/visits/:userId - Get all visits for a user
app.get("/api/visits/:userId", async (req, res) => {
  const { userId } = req.params;

  try {
    const [rows] = await pool.query(
      `SELECT v.visit_id, v.place_id, v.visit_date, v.notes, v.photo_url, v.created_at,
              p.city, p.country, p.lat as latitude, p.lng as longitude, p.population, p.short_description, p.budget_level
       FROM Visit v 
       JOIN Place p ON v.place_id = p.place_id 
       WHERE v.user_id = ?
       ORDER BY v.visit_date DESC`,
      [userId],
    );

    res.json(rows);
  } catch (error) {
    console.error("Error fetching visits:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Endpoint: GET /api/visits/:userId/map - Get visits optimized for map display
app.get('/api/visits/:userId/map', async (req, res) => {
  const { userId } = req.params;

  try {
    const [rows] = await pool.query(
      `SELECT 
        p.place_id,
        p.city,
        p.country,
        p.lat as latitude,
        p.lng as longitude,
        p.short_description,
        p.budget_level,
        COUNT(v.visit_id) as visit_count,
        GROUP_CONCAT(
          JSON_OBJECT(
            'visit_id', v.visit_id,
            'visit_date', DATE_FORMAT(v.visit_date, '%Y-%m-%d'),
            'notes', v.notes,
            'photo_url', v.photo_url
          )
          ORDER BY v.visit_date DESC
        ) as visits
       FROM Visit v 
       JOIN Place p ON v.place_id = p.place_id 
       WHERE v.user_id = ?
       GROUP BY p.place_id, p.city, p.country, p.lat, p.lng, p.short_description, p.budget_level
       ORDER BY COUNT(v.visit_id) DESC`,
      [userId]
    );

    // Parse the JSON strings in the visits field
    const formattedRows = rows.map(row => ({
      ...row,
      visits: row.visits ? JSON.parse(`[${row.visits}]`) : []
    }));

    res.json(formattedRows);
  } catch (error) {
    console.error('Error fetching map visits:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Endpoint: GET /api/visits/detail/:visitId - Get single visit details
app.get("/api/visits/detail/:visitId", async (req, res) => {
  const { visitId } = req.params;

  try {
    const [rows] = await pool.query(
      `SELECT v.visit_id, v.user_id, v.place_id, v.visit_date, v.notes, v.photo_url, v.created_at,
              p.city, p.country, p.lat as latitude, p.lng as longitude, p.population, p.short_description, p.budget_level
       FROM Visit v 
       JOIN Place p ON v.place_id = p.place_id 
       WHERE v.visit_id = ?`,
      [visitId],
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: "Visit not found" });
    }

    res.json(rows[0]);
  } catch (error) {
    console.error("Error fetching visit:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Endpoint: POST /api/visits - Create a new visit
app.post("/api/visits", async (req, res) => {
  const { userId, placeId, visitDate, notes, photoUrl } = req.body;

  if (!userId || !placeId || !visitDate) {
    return res
      .status(400)
      .json({ error: "userId, placeId, and visitDate are required" });
  }

  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    // Generate a unique visit_id using timestamp + random number
    const visitId = Date.now() + Math.floor(Math.random() * 1000);

    await connection.query(
      "INSERT INTO Visit (visit_id, user_id, place_id, visit_date, notes, photo_url, created_at) VALUES (?, ?, ?, ?, ?, ?, NOW())",
      [visitId, userId, placeId, visitDate, notes || null, photoUrl || null],
    );

    await connection.commit();
    connection.release();

    res.status(201).json({
      message: "Visit created successfully",
      visitId: visitId,
    });
  } catch (error) {
    await connection.rollback();
    connection.release();
    console.error("Error creating visit:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Endpoint: PUT /api/visits/:visitId - Update a visit
app.put("/api/visits/:visitId", async (req, res) => {
  const { visitId } = req.params;
  const { visitDate, notes, photoUrl } = req.body;

  try {
    const [result] = await pool.query(
      "UPDATE Visit SET visit_date = ?, notes = ?, photo_url = ? WHERE visit_id = ?",
      [visitDate, notes || null, photoUrl || null, visitId],
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: "Visit not found" });
    }

    res.json({ message: "Visit updated successfully" });
  } catch (error) {
    console.error("Error updating visit:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Endpoint: DELETE /api/visits/:visitId - Delete a visit
app.delete("/api/visits/:visitId", async (req, res) => {
  const { visitId } = req.params;

  try {
    const [result] = await pool.query("DELETE FROM Visit WHERE visit_id = ?", [
      visitId,
    ]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: "Visit not found" });
    }

    res.json({ message: "Visit deleted successfully" });
  } catch (error) {
    console.error("Error deleting visit:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Endpoint: GET /api/places/search - Search for places
app.get("/api/places/search", async (req, res) => {
  const { query } = req.query;

  if (!query) {
    return res.status(400).json({ error: "Search query is required" });
  }

  try {
    const [rows] = await pool.query(
      `SELECT 
          p.place_id,
          p.city,
          p.country,
          p.lat AS latitude,
          p.lng AS longitude,
          p.population,
          p.short_description,
          p.budget_level,
          COALESCE(rc.review_count, 0) AS review_count
       FROM Place p
       LEFT JOIN ReviewCount rc ON rc.place_id = p.place_id
       WHERE p.city LIKE ? OR p.country LIKE ?
       LIMIT 20`,
      [`%${query}%`, `%${query}%`],
    );

    res.json(rows);
  } catch (error) {
    console.error("Error searching places:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});


// Endpoint: GET /api/friends/:userId - Get all friends for a user
app.get("/api/friends/:userId", async (req, res) => {
  const { userId } = req.params;

  try {
    const [rows] = await pool.query(
      `SELECT 
        f.friendship_id,
        f.status,
        f.requested_at,
        f.accepted_at,
        IF(f.user_id_1 = ?, f.user_id_2, f.user_id_1) as friend_uuid,
        IF(f.user_id_1 = ?, u2.username, u1.username) as friend_username,
        IF(f.user_id_1 = ?, u2.email, u1.email) as friend_email,
        IF(f.user_id_2 = ?, 1, 0) as is_incoming
       FROM Friendship f
       LEFT JOIN User u1 ON f.user_id_1 = u1.uuid
       LEFT JOIN User u2 ON f.user_id_2 = u2.uuid
       WHERE (f.user_id_1 = ? OR f.user_id_2 = ?)
       ORDER BY f.requested_at DESC`,
      [userId, userId, userId, userId, userId, userId],
    );

    res.json(rows);
  } catch (error) {
    console.error("Error fetching friends:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Endpoint: GET /api/users/search - Search for users by username
app.get("/api/users/search", async (req, res) => {
  const { query, excludeUserId } = req.query;

  if (!query) {
    return res.status(400).json({ error: "Search query is required" });
  }

  try {
    const [rows] = await pool.query(
      `SELECT uuid, username, email, bio
       FROM User
       WHERE username LIKE ? AND uuid != ?
       LIMIT 20`,
      [`%${query}%`, excludeUserId || ""],
    );

    res.json(rows);
  } catch (error) {
    console.error("Error searching users:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Endpoint: POST /api/friends/request - Send friend request
app.post("/api/friends/request", async (req, res) => {
  const { userId, friendId } = req.body;

  if (!userId || !friendId) {
    return res.status(400).json({ error: "userId and friendId are required" });
  }

  if (userId === friendId) {
    return res
      .status(400)
      .json({ error: "Cannot send friend request to yourself" });
  }

  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    // Check if friendship already exists
    const [existing] = await connection.query(
      `SELECT friendship_id FROM Friendship 
       WHERE (user_id_1 = ? AND user_id_2 = ?) OR (user_id_1 = ? AND user_id_2 = ?)`,
      [userId, friendId, friendId, userId],
    );

    if (existing.length > 0) {
      await connection.rollback();
      connection.release();
      return res.status(409).json({ error: "Friend request already exists" });
    }

    // Generate friendship_id
    const friendshipId = Date.now() + Math.floor(Math.random() * 1000);

    await connection.query(
      `INSERT INTO Friendship (friendship_id, user_id_1, user_id_2, status, requested_at) 
       VALUES (?, ?, ?, 'pending', NOW())`,
      [friendshipId, userId, friendId],
    );

    await connection.commit();
    connection.release();

    res.status(201).json({
      message: "Friend request sent successfully",
      friendshipId,
    });
  } catch (error) {
    await connection.rollback();
    connection.release();
    console.error("Error sending friend request:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Endpoint: PUT /api/friends/:friendshipId/accept - Accept friend request
app.put("/api/friends/:friendshipId/accept", async (req, res) => {
  const { friendshipId } = req.params;

  try {
    const [result] = await pool.query(
      `UPDATE Friendship 
       SET status = 'accepted'
       WHERE friendship_id = ? AND status = 'pending'`,
      [friendshipId],
    );

    if (result.affectedRows === 0) {
      return res
        .status(404)
        .json({ error: "Friend request not found or already processed" });
    }

    res.json({ message: "Friend request accepted" });
  } catch (error) {
    console.error("Error accepting friend request:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Endpoint: PUT /api/friends/:friendshipId/reject - Reject friend request
app.put("/api/friends/:friendshipId/reject", async (req, res) => {
  const { friendshipId } = req.params;

  try {
    // Delete the friendship request (reject = remove)
    const [result] = await pool.query(
      `DELETE FROM Friendship 
       WHERE friendship_id = ? AND status = 'pending'`,
      [friendshipId],
    );

    if (result.affectedRows === 0) {
      return res
        .status(404)
        .json({ error: "Friend request not found or already processed" });
    }

    res.json({ message: "Friend request rejected" });
  } catch (error) {
    console.error("Error rejecting friend request:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Endpoint: DELETE /api/friends/:friendshipId - Remove friend
app.delete("/api/friends/:friendshipId", async (req, res) => {
  const { friendshipId } = req.params;

  try {
    const [result] = await pool.query(
      "DELETE FROM Friendship WHERE friendship_id = ?",
      [friendshipId],
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: "Friendship not found" });
    }

    res.json({ message: "Friend removed successfully" });
  } catch (error) {
    console.error("Error removing friend:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Endpoint: GET /api/reviews/user/:userId - Get all reviews by a user
app.get("/api/reviews/user/:userId", async (req, res) => {
  const { userId } = req.params;

  try {
    const [rows] = await pool.query(
      `SELECT r.review_id, r.visit_id, r.review_text, r.photo_url, r.created_at,
              v.visit_date, p.place_id, p.city, p.country
       FROM Review r
       JOIN Visit v ON r.visit_id = v.visit_id
       JOIN Place p ON v.place_id = p.place_id
       WHERE v.user_id = ?
       ORDER BY r.created_at DESC`,
      [userId],
    );

    res.json(rows);
  } catch (error) {
    console.error("Error fetching user reviews:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Endpoint: GET /api/reviews/place/:placeId - Get all reviews for a place
app.get("/api/reviews/place/:placeId", async (req, res) => {
  const { placeId } = req.params;

  try {
    const [rows] = await pool.query(
      `SELECT r.review_id, r.visit_id, r.review_text, r.photo_url, r.created_at,
              v.visit_date, u.uuid as user_uuid, u.username
       FROM Review r
       JOIN Visit v ON r.visit_id = v.visit_id
       JOIN \`User\` u ON v.user_id = u.uuid
       WHERE v.place_id = ?
       ORDER BY r.created_at DESC
       LIMIT 50`,
      [placeId],
    );

    res.json(rows);
  } catch (error) {
    console.error("Error fetching place reviews:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Endpoint: POST /api/reviews - Create a new review
app.post("/api/reviews", async (req, res) => {
  const { visitId, reviewText, photoUrl } = req.body;

  if (!visitId || !reviewText) {
    return res
      .status(400)
      .json({ error: "visitId and reviewText are required" });
  }

  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    // Check if visit exists and get user_id
    const [visit] = await connection.query(
      "SELECT user_id FROM Visit WHERE visit_id = ?",
      [visitId],
    );

    if (visit.length === 0) {
      await connection.rollback();
      connection.release();
      return res.status(404).json({ error: "Visit not found" });
    }

    // Check if review already exists for this visit
    const [existing] = await connection.query(
      "SELECT review_id FROM Review WHERE visit_id = ?",
      [visitId],
    );

    if (existing.length > 0) {
      await connection.rollback();
      connection.release();
      return res
        .status(409)
        .json({ error: "Review already exists for this visit" });
    }

    // Generate review_id
    const reviewId = Date.now() + Math.floor(Math.random() * 1000);

    await connection.query(
      "INSERT INTO Review (review_id, visit_id, review_text, photo_url, created_at) VALUES (?, ?, ?, ?, NOW())",
      [reviewId, visitId, reviewText, photoUrl || null],
    );

    await connection.commit();
    connection.release();

    res.status(201).json({
      message: "Review created successfully",
      reviewId,
    });
  } catch (error) {
    await connection.rollback();
    connection.release();
    console.error("Error creating review:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Endpoint: PUT /api/reviews/:reviewId - Update a review
app.put("/api/reviews/:reviewId", async (req, res) => {
  const { reviewId } = req.params;
  const { reviewText, photoUrl } = req.body;

  if (!reviewText) {
    return res.status(400).json({ error: "reviewText is required" });
  }

  try {
    const [result] = await pool.query(
      "UPDATE Review SET review_text = ?, photo_url = ? WHERE review_id = ?",
      [reviewText, photoUrl || null, reviewId],
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: "Review not found" });
    }

    res.json({ message: "Review updated successfully" });
  } catch (error) {
    console.error("Error updating review:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Endpoint: DELETE /api/reviews/:reviewId - Delete a review
app.delete("/api/reviews/:reviewId", async (req, res) => {
  const { reviewId } = req.params;

  try {
    const [result] = await pool.query(
      "DELETE FROM Review WHERE review_id = ?",
      [reviewId],
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: "Review not found" });
    }

    res.json({ message: "Review deleted successfully" });
  } catch (error) {
    console.error("Error deleting review:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Start the server
app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});

// const [rows] = await pool.query("CALL GetSharedVisits(?, ?, ?)", [
//   uid,
//   fid,
//   15,
// ]);
// res.json(rows[0]);

// Endpoint: GET /api/shared-visits
app.get("/api/shared-visits", async (req, res) => {
  const { uid, fid, limit = 15 } = req.query;

  if (!uid || !fid) {
    return res.status(400).json({ error: "uid and fid are required" });
  }

  try {
    // Call the stored procedure
    const [results] = await pool.query("CALL GetSharedVisits(?, ?, ?)", [
      uid,
      fid,
      Number(limit),
    ]);

    // MySQL returns nested arrays for CALL
    res.json(results[0]);
  } catch (err) {
    console.error("Error fetching shared visits:", err);
    res.status(500).json({ error: "Failed to fetch shared visits" });
  }
});


// GET /api/shared-visits?uid=...&fid=...&limit=15
app.post("/api/transactions/friend-recommendations", async (req, res) => {
  const { uid, fid } = req.body;

  const conn = await pool.getConnection();
  try {
    await conn.query("SET TRANSACTION ISOLATION LEVEL READ COMMITTED");
    await conn.query("START TRANSACTION");

    // 1. Log analytics
    await conn.query(
      `INSERT INTO AnalyticsUserFriendInsights (user_id, friend_id, viewed_at)
       VALUES (?, ?, NOW())`,
      [uid, fid],
    );

    // 2. Friend recommendation query
    const [rows] = await conn.query(
      `
      SELECT 
          p.city,
          p.country,
          v2.visit_date AS friend_visit_date
      FROM Visit v2
      JOIN Place p ON p.place_id = v2.place_id
      WHERE v2.user_id = ?
        AND NOT EXISTS (
            SELECT 1
            FROM Visit v1
            WHERE v1.user_id = ?
              AND v1.place_id = v2.place_id
        )
      ORDER BY v2.visit_date DESC
      LIMIT 15;
      `,
      [fid, uid],
    );

    await conn.query("COMMIT");
    res.json(rows);
  } catch (err) {
    await conn.query("ROLLBACK");
    res.status(500).json({ error: "Transaction failed" });
  } finally {
    conn.release();
  }
});
