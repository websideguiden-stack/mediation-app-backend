const express = require('express');
const { v4: uuidv4 } = require('uuid');
const crypto = require('crypto');
const pool = require('../db');

const router = express.Router();

// Generate a random session token
function generateSessionToken() {
  return crypto.randomBytes(32).toString('base64').substring(0, 25);
}

// POST /auth/generate-link - Create a pairing link
router.post('/generate-link', async (req, res) => {
  try {
    const { userId, email } = req.body;

    if (!userId || !email) {
      return res.status(400).json({ error: 'Missing userId or email' });
    }

    // Create user if doesn't exist
    const userQuery = `
      INSERT INTO users (id, email)
      VALUES ($1, $2)
      ON CONFLICT (email) DO NOTHING
      RETURNING *;
    `;

    await pool.query(userQuery, [userId, email]);

    // Generate session token
    const sessionToken = generateSessionToken();
    const password = generateSessionToken(); // Simple password

    const conversationId = uuidv4();
    const conversationQuery = `
      INSERT INTO conversations (id, session_token, person_a_id, status)
      VALUES ($1, $2, $3, 'active')
      RETURNING *;
    `;

    const convResult = await pool.query(conversationQuery, [conversationId, sessionToken, userId]);

    res.json({
      success: true,
      sessionToken,
      password,
      conversationId,
      shareableLink: `mediate://pair?token=${sessionToken}&pw=${password}`,
    });
  } catch (error) {
    console.error('Error in POST /generate-link:', error.message);
    res.status(500).json({ error: error.message });
  }
});

// POST /auth/pair-with-link - Join a conversation
router.post('/pair-with-link', async (req, res) => {
  try {
    const { sessionToken, password, userId, email } = req.body;

    if (!sessionToken || !password || !userId || !email) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // Find conversation by session token
    const convQuery = `
      SELECT * FROM conversations WHERE session_token = $1;
    `;
    const convResult = await pool.query(convQuery, [sessionToken]);

    if (convResult.rows.length === 0) {
      return res.status(404).json({ error: 'Session token not found' });
    }

    const conversation = convResult.rows[0];

    // Create user if doesn't exist
    const userQuery = `
      INSERT INTO users (id, email)
      VALUES ($1, $2)
      ON CONFLICT (email) DO NOTHING
      RETURNING *;
    `;

    await pool.query(userQuery, [userId, email]);

    // Update conversation with person_b_id
    const updateQuery = `
      UPDATE conversations
      SET person_b_id = $1, status = 'linked'
      WHERE id = $2
      RETURNING *;
    `;

    const updateResult = await pool.query(updateQuery, [userId, conversation.id]);

    res.json({
      success: true,
      conversationId: conversation.id,
      partnerId: conversation.person_a_id,
    });
  } catch (error) {
    console.error('Error in POST /pair-with-link:', error.message);
    res.status(500).json({ error: error.message });
  }
});

// GET /auth/validate-session - Validate existing session
router.get('/validate-session/:conversationId/:userId', async (req, res) => {
  try {
    const { conversationId, userId } = req.params;

    const query = `
      SELECT * FROM conversations
      WHERE id = $1
      AND (person_a_id = $2 OR person_b_id = $2);
    `;

    const result = await pool.query(query, [conversationId, userId]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Invalid session' });
    }

    const conversation = result.rows[0];
    const partnerId = conversation.person_a_id === userId ? conversation.person_b_id : conversation.person_a_id;

    res.json({
      success: true,
      partnerId,
      status: conversation.status,
    });
  } catch (error) {
    console.error('Error in GET /validate-session:', error.message);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
