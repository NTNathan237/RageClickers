const express = require('express');
const router = express.Router();
const pool = require('../db');
require('dotenv').config();

// Middleware auth
function auth(req, res, next) {
  if (req.headers['x-admin-token'] !== process.env.ADMIN_TOKEN) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  next();
}

// GET /api/admin/stats
router.get('/stats', auth, async (req, res) => {
  try {
    // Total clicks
    const clickResult = await pool.query('SELECT total FROM click_counter WHERE id = 1');
    const total_clicks = clickResult.rows[0]?.total || 0;

    // Total confessions
    const confResult = await pool.query('SELECT COUNT(*) as count FROM confessions');
    const total_confessions = parseInt(confResult.rows[0].count);

    // Flagged count (need to add flagged column to confessions table)
    const flaggedResult = await pool.query('SELECT COUNT(*) as count FROM confessions WHERE flagged = 1');
    const flagged_count = parseInt(flaggedResult.rows[0].count);

    // Today's stats
    const todayResult = await pool.query(
      'SELECT clicks, confessions FROM daily_stats WHERE date = CURRENT_DATE'
    );
    const today_clicks = todayResult.rows[0]?.clicks || 0;
    const today_confessions = todayResult.rows[0]?.confessions || 0;

    // Last 7 days
    const last7Result = await pool.query(
      "SELECT date, clicks, confessions FROM daily_stats WHERE date >= CURRENT_DATE - INTERVAL '7 days' ORDER BY date ASC"
    );
    const last_7_days = last7Result.rows;

    res.json({
      total_clicks,
      total_confessions,
      flagged_count,
      today_clicks,
      today_confessions,
      last_7_days
    });
  } catch (error) {
    console.error('Error fetching stats:', error);
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
});

// GET /api/admin/confessions?page=1&flagged=0
router.get('/confessions', auth, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const flagged = parseInt(req.query.flagged) || 0;
    const limit = 20;
    const offset = (page - 1) * limit;

    let whereClause = '';
    let params = [];

    if (flagged === 1) {
      whereClause = 'WHERE flagged = 1';
    } else if (flagged === 0) {
      whereClause = 'WHERE flagged = 0';
    }

    // Get total count
    const countResult = await pool.query(
      `SELECT COUNT(*) as total FROM confessions ${whereClause}`,
      params
    );
    const total = parseInt(countResult.rows[0].total);
    const pages = Math.ceil(total / limit);

    // Get confessions
    const rowsResult = await pool.query(
      `SELECT * FROM confessions ${whereClause} ORDER BY created_at DESC LIMIT $1 OFFSET $2`,
      [...params, limit, offset]
    );

    res.json({
      confessions: rowsResult.rows,
      total,
      page,
      pages
    });
  } catch (error) {
    console.error('Error fetching confessions:', error);
    res.status(500).json({ error: 'Failed to fetch confessions' });
  }
});

// PATCH /api/admin/confessions/:id/flag
router.patch('/confessions/:id/flag', auth, async (req, res) => {
  try {
    const id = req.params.id;

    // Get current flagged status
    const result = await pool.query('SELECT flagged FROM confessions WHERE id = $1', [id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Confession not found' });
    }

    const currentFlagged = result.rows[0].flagged || 0;
    const newFlagged = currentFlagged === 1 ? 0 : 1;

    await pool.query('UPDATE confessions SET flagged = $1 WHERE id = $2', [newFlagged, id]);

    res.json({ ok: true, flagged: newFlagged });
  } catch (error) {
    console.error('Error flagging confession:', error);
    res.status(500).json({ error: 'Failed to flag confession' });
  }
});

// DELETE /api/admin/confessions/:id
router.delete('/confessions/:id', auth, async (req, res) => {
  try {
    const id = req.params.id;

    await pool.query('DELETE FROM confessions WHERE id = $1', [id]);

    res.json({ ok: true });
  } catch (error) {
    console.error('Error deleting confession:', error);
    res.status(500).json({ error: 'Failed to delete confession' });
  }
});

module.exports = router;
