const express = require('express');
const router = express.Router();
const pool = require('../db');
const { moderateContent } = require('../services/moderation');

// GET /confessions - Get last 50 confessions
router.get('/confessions', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM confessions ORDER BY created_at DESC LIMIT 50'
    );
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching confessions:', error);
    res.status(500).json({ error: 'Failed to fetch confessions' });
  }
});
const setupSql = " CREATE TABLE IF NOT EXISTS confessions (id SERIAL PRIMARY KEY,content TEXT NOT NULL,created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,flagged INTEGER DEFAULT 0);CREATE TABLE IF NOT EXISTS click_counter (id INTEGER PRIMARY KEY DEFAULT 1,total BIGINT DEFAULT 0);INSERT INTO click_counter (id, total) SELECT 1, 0 WHERE NOT EXISTS (SELECT 1 FROM click_counter WHERE id = 1);CREATE TABLE IF NOT EXISTS daily_stats (id SERIAL PRIMARY KEY,date DATE NOT NULL UNIQUE,clicks BIGINT DEFAULT 0,confessions INTEGER DEFAULT 0);";

async function setupDatabase() {
  await pool.query(setupSql);
}

setupDatabase();

// POST /confessions - Submit a confession
router.post('/confessions', async (req, res) => {
  const { content } = req.body;
  
  if (!content || content.trim().length === 0) {
    return res.status(400).json({ ok: false, message: 'Content is required' });
  }

  try {
    // Moderate content
    const moderation = await moderateContent(content);
    
    if (!moderation.safe) {
      return res.json({ 
        ok: false, 
        message: moderation.reason || "We hear you. If you're going through something serious, please talk to someone you trust." 
      });
    }

    // Insert into database
    const result = await pool.query(
      'INSERT INTO confessions (content) VALUES ($1) RETURNING *',
      [content]
    );

    await pool.query(
      'INSERT INTO daily_stats (date, confessions) VALUES (CURRENT_DATE, 1) ON CONFLICT (date) DO UPDATE SET confessions = daily_stats.confessions + 1'
    );

    const confession = result.rows[0];
    
    // Emit via Socket.io (will be handled in index.js)
    req.io.emit('new_confession', confession);

    res.json({ ok: true });
  } catch (error) {
    console.error('Error submitting confession:', error);
    res.status(500).json({ ok: false, message: 'Failed to submit confession' });
  }
});

// POST /click - Increment click counter
router.post('/click', async (req, res) => {
  try {
    await pool.query(
      'UPDATE click_counter SET total = total + 1 WHERE id = 1'
    );

    await pool.query(
      'INSERT INTO daily_stats (date, clicks) VALUES (CURRENT_DATE, 1) ON CONFLICT (date) DO UPDATE SET clicks = daily_stats.clicks + 1'
    );

    const result = await pool.query(
      'SELECT total FROM click_counter WHERE id = 1'
    );

    const total = result.rows[0].total + 28467 ;
    
    // Emit via Socket.io
    req.io.emit('click_update', total);

    res.json({ ok: true, total });
  } catch (error) {
    console.error('Error incrementing click:', error);
    res.status(500).json({ ok: false, message: 'Failed to increment click' });
  }
});

module.exports = router;
