const express = require('express');
const { v4: uuidv4 } = require('uuid');
const pool = require('../db');
const {
  soundingBoard,
  reformatMessage,
  reflectionQuestions,
  initialCoachingQuestions,
  deepCoachingQuestions,
  composeCoachedMessage,
  receiverComprehensionCoaching,
} = require('../services/claudeService');
const { encryptMessage, decryptMessage } = require('../services/encryptionService');

const router = express.Router();

// POST /messages/draft - Save raw user input
router.post('/draft', async (req, res) => {
  try {
    const { conversationId, senderId, content } = req.body;

    if (!conversationId || !senderId || !content) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const messageId = uuidv4();
    const query = `
      INSERT INTO messages (id, conversation_id, sender_id, message_type, original_text)
      VALUES ($1, $2, $3, 'draft', $4)
      RETURNING *;
    `;

    const result = await pool.query(query, [messageId, conversationId, senderId, content]);
    res.status(201).json({ success: true, message: result.rows[0] });
  } catch (error) {
    console.error('Error in POST /draft:', error.message);
    res.status(500).json({ error: error.message });
  }
});

// POST /messages/ai-sounding-board - Get Claude's follow-up questions
router.post('/ai-sounding-board', async (req, res) => {
  try {
    const { draftId, conversationId, userId, content, personName } = req.body;

    if (!content || !personName) {
      return res.status(400).json({ error: 'Missing content or personName' });
    }

    const aiResponse = await soundingBoard(content, personName, []);

    res.json({
      success: true,
      followup_questions: aiResponse.followup_questions,
      tone_flag: aiResponse.tone_flag,
      suggestion: aiResponse.suggestion,
    });
  } catch (error) {
    console.error('Error in POST /ai-sounding-board:', error.message);
    res.status(500).json({ error: error.message });
  }
});

// POST /messages/ai-reformat - Get Claude's mediated version
router.post('/ai-reformat', async (req, res) => {
  try {
    const { draftId, revisedContent, senderName } = req.body;

    if (!revisedContent || !senderName) {
      return res.status(400).json({ error: 'Missing revisedContent or senderName' });
    }

    const reformatResult = await reformatMessage(revisedContent, senderName, []);

    // Save the reformatted message
    const messageId = uuidv4();
    const query = `
      INSERT INTO messages (id, conversation_id, sender_id, message_type, original_text, ai_reformatted)
      VALUES ($1, $2, $3, 'pending_approval', $4, $5)
      RETURNING *;
    `;

    res.json({
      success: true,
      reformatted_message: reformatResult.reformatted_message,
      changes_made: reformatResult.changes_made,
      tone_score: reformatResult.tone_score,
      response_guidance: reformatResult.response_guidance,
    });
  } catch (error) {
    console.error('Error in POST /ai-reformat:', error.message);
    res.status(500).json({ error: error.message });
  }
});

// POST /messages/approve-and-send - Send approved message (with optional edits)
router.post('/approve-and-send', async (req, res) => {
  try {
    const { conversationId, senderId, reformattedText, finalEdits, password, language = 'en' } = req.body;

    if (!conversationId || !senderId || !reformattedText || !password) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // ✏️ Allow user to edit the AI-composed message before sending
    const finalMessage = finalEdits || reformattedText;
    const messageId = uuidv4();

    // 🔐 ENCRYPT the message before saving
    const encryptedMessage = encryptMessage(finalMessage, password);

    const query = `
      INSERT INTO messages (id, conversation_id, sender_id, message_type, final_approved, sent_at)
      VALUES ($1, $2, $3, 'sent', $4, NOW())
      RETURNING *;
    `;

    const result = await pool.query(query, [messageId, conversationId, senderId, encryptedMessage]);

    // Update conversation last_message_at
    await pool.query(
      'UPDATE conversations SET last_message_at = NOW() WHERE id = $1',
      [conversationId]
    );

    res.json({ success: true, message: result.rows[0] });
  } catch (error) {
    console.error('Error in POST /approve-and-send:', error.message);
    res.status(500).json({ error: error.message });
  }
});

// ============================================================================
// COACHING MODE - New smarter flow
// ============================================================================

// POST /messages/coaching/initial - Start coaching conversation
router.post('/coaching/initial', async (req, res) => {
  try {
    const { personName, language = 'en' } = req.body;

    if (!personName) {
      return res.status(400).json({ error: 'Missing personName' });
    }

    const result = await initialCoachingQuestions(personName, language);

    res.json({
      success: true,
      stage: 'initial',
      language,
      context: result.context,
      questions: result.questions,
    });
  } catch (error) {
    console.error('Error in /coaching/initial:', error.message);
    res.status(500).json({ error: error.message });
  }
});

// POST /messages/coaching/deep - Get deep coaching questions
router.post('/coaching/deep', async (req, res) => {
  try {
    const { personName, whatToSay, relationshipType, language = 'en' } = req.body;

    if (!personName || !whatToSay || !relationshipType) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const result = await deepCoachingQuestions(personName, whatToSay, relationshipType, language);

    res.json({
      success: true,
      stage: 'deep-coaching',
      language,
      insight: result.insight,
      coaching_questions: result.coaching_questions,
    });
  } catch (error) {
    console.error('Error in /coaching/deep:', error.message);
    res.status(500).json({ error: error.message });
  }
});

// POST /messages/coaching/compose - Compose message after coaching
router.post('/coaching/compose', async (req, res) => {
  try {
    const { personName, relationshipType, coachingAnswers, originalThought, language = 'en' } = req.body;

    if (!personName || !relationshipType || !coachingAnswers || !originalThought) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const result = await composeCoachedMessage(personName, relationshipType, coachingAnswers, originalThought, language);

    res.json({
      success: true,
      stage: 'message-composed',
      language,
      composed_message: result.composed_message,
      why_this_works: result.why_this_works,
      editable: true, // ✏️ User can edit this before sending
    });
  } catch (error) {
    console.error('Error in /coaching/compose:', error.message);
    res.status(500).json({ error: error.message });
  }
});

// POST /messages/coaching/receiver - Help receiver understand
router.post('/coaching/receiver', async (req, res) => {
  try {
    const { personName, receivedMessage, senderName, language = 'en' } = req.body;

    if (!personName || !receivedMessage || !senderName) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const result = await receiverComprehensionCoaching(personName, receivedMessage, senderName, language);

    res.json({
      success: true,
      stage: 'receiver-coaching',
      language,
      guidance: result.guidance,
      understanding_questions: result.understanding_questions,
    });
  } catch (error) {
    console.error('Error in /coaching/receiver:', error.message);
    res.status(500).json({ error: error.message });
  }
});

// POST /messages/reflection-questions - Get Claude's reflection questions on received message
router.post('/reflection-questions', async (req, res) => {
  try {
    const { messageContent, receiverName } = req.body;

    if (!messageContent || !receiverName) {
      return res.status(400).json({ error: 'Missing messageContent or receiverName' });
    }

    const result = await reflectionQuestions(messageContent, receiverName);

    res.json({
      success: true,
      reflection_questions: result.reflection_questions,
      guidance: result.guidance,
    });
  } catch (error) {
    console.error('Error in POST /reflection-questions:', error.message);
    res.status(500).json({ error: error.message });
  }
});

// GET /messages/:conversationId - Get all messages in conversation
router.get('/:conversationId', async (req, res) => {
  try {
    const { conversationId } = req.params;
    const { password } = req.query; // Password needed for decryption

    if (!password) {
      return res.status(400).json({ error: 'Password required to decrypt messages' });
    }

    const query = `
      SELECT * FROM messages
      WHERE conversation_id = $1
      ORDER BY created_at DESC
      LIMIT 50;
    `;

    const result = await pool.query(query, [conversationId]);

    // 🔐 DECRYPT all messages
    const decryptedMessages = result.rows.map((msg) => {
      if (msg.final_approved) {
        try {
          msg.final_approved = decryptMessage(msg.final_approved, password);
        } catch (err) {
          console.warn('Failed to decrypt message:', err.message);
          msg.final_approved = '[Decryption failed]';
        }
      }
      return msg;
    });

    res.json({ success: true, messages: decryptedMessages });
  } catch (error) {
    console.error('Error in GET /messages:', error.message);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
