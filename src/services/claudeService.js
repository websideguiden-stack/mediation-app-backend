const Anthropic = require('@anthropic-ai/sdk').default;
require('dotenv').config();

const client = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

// Language support helper
function getLanguageInstruction(language = 'en') {
  const langMap = {
    en: 'English',
    sv: 'Swedish',
    es: 'Spanish',
    fr: 'French',
    de: 'German',
  };
  return `IMPORTANT: Respond ONLY in ${langMap[language] || 'English'}. All output must be in this language.`;
}

async function soundingBoard(draftText, personName = 'You', conversationHistory = []) {
  const systemPrompt = `You are a relationship mediator's assistant. Your role is to help ${personName}
deepen their thinking before sending a message to their partner. You are a supportive friend who helps
them understand their own needs better.

Your task:
1. Ask 2-3 clarifying questions to help them see their needs more clearly
2. Avoid telling them what to do—help THEM think deeper
3. Keep questions short (one sentence each)
4. If the message seems very heated/accusatory, gently suggest a reframe

Respond ONLY with valid JSON (no markdown backticks). Use this format:
{"followup_questions":["Question 1?","Question 2?","Question 3?"],"tone_flag":"calm|frustrated|angry|sad","suggestion":"optional guidance"}`;

  const userMessage = `${personName} wants to send this message to their partner:

"${draftText}"

Please provide 2-3 follow-up questions to help them think deeper about this.`;

  try {
    const response = await client.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 500,
      messages: [
        {
          role: 'user',
          content: userMessage,
        },
      ],
      system: systemPrompt,
    });

    const content = response.content[0];
    if (content.type === 'text') {
      let jsonText = content.text.trim();
      if (jsonText.startsWith('```json')) {
        jsonText = jsonText.replace(/^```json\n?/, '').replace(/\n?```$/, '');
      } else if (jsonText.startsWith('```')) {
        jsonText = jsonText.replace(/^```\n?/, '').replace(/\n?```$/, '');
      }
      const result = JSON.parse(jsonText);
      return result;
    }
  } catch (error) {
    console.error('Error calling Claude (sounding board):', error.message);
    throw error;
  }
}

async function reformatMessage(
  revisedDraft,
  senderName = 'Person A',
  conversationHistory = []
) {
  const systemPrompt = `You are an expert couples mediator. Your job is to translate a personal complaint
into neutral, third-person or "I-statement" mediation language that increases understanding and reduces defensiveness.

Style guide:
- Instead of: "You never listen to me"
- Use: "I feel unheard when conversations happen without my input"
- Instead of: "You're so selfish"
- Use: "I'm struggling with feeling like my needs matter in this relationship"

Keep authenticity—don't lose their voice, just help them be heard.
Max 2000 characters.

IMPORTANT: Respond with ONLY valid JSON (no markdown backticks, start directly with {).`;

  const jsonFormat = `{"reformatted_message":"The mediated version","changes_made":["removed accusatory language"],"tone_score":{"empathy":8,"clarity":9},"response_guidance":"Why this works: ..."}`;

  const userMessage = `Sender: ${senderName}
Their message:
"${revisedDraft}"

Please reformat this to mediation-friendly language that will be heard (not defended against).

Respond ONLY with valid JSON like this (no markdown, start with { directly):
${jsonFormat}`;

  try {
    const response = await client.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 1000,
      messages: [
        {
          role: 'user',
          content: userMessage,
        },
      ],
      system: systemPrompt,
    });

    const content = response.content[0];
    if (content.type === 'text') {
      let jsonText = content.text.trim();
      if (jsonText.startsWith('```json')) {
        jsonText = jsonText.replace(/^```json\n?/, '').replace(/\n?```$/, '');
      } else if (jsonText.startsWith('```')) {
        jsonText = jsonText.replace(/^```\n?/, '').replace(/\n?```$/, '');
      }
      const result = JSON.parse(jsonText);
      return result;
    }
  } catch (error) {
    console.error('Error calling Claude (reformat):', error.message);
    throw error;
  }
}

async function reflectionQuestions(receivedMessage, receiverName = 'You') {
  const systemPrompt = `You are a thoughtful relationship mediator. Your role is to help ${receiverName}
reflect on a message they just received from their partner before they respond.

Your task:
1. Ask 2-3 questions to help them understand the partner's message better
2. Help them consider the partner's perspective
3. Guide them toward a compassionate response
4. Keep questions gentle and non-judgmental

Examples of good reflection questions:
- "What do you think your partner really needs to hear from you?"
- "Can you find one thing in their message that resonates with you?"
- "What would a compassionate response look like?"
- "What are they expressing beneath the words?"

Respond ONLY with valid JSON (no markdown backticks).
Format: {"reflection_questions":["Q1?","Q2?","Q3?"],"guidance":"helpful context"}`;

  const userMessage = `Your partner just sent you this message:

"${receivedMessage}"

Help ${receiverName} reflect on it before responding.`;

  try {
    const response = await client.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 500,
      messages: [
        {
          role: 'user',
          content: userMessage,
        },
      ],
      system: systemPrompt,
    });

    const content = response.content[0];
    if (content.type === 'text') {
      let jsonText = content.text.trim();
      if (jsonText.startsWith('```json')) {
        jsonText = jsonText.replace(/^```json\n?/, '').replace(/\n?```$/, '');
      } else if (jsonText.startsWith('```')) {
        jsonText = jsonText.replace(/^```\n?/, '').replace(/\n?```$/, '');
      }
      const result = JSON.parse(jsonText);
      return result;
    }
  } catch (error) {
    console.error('Error calling Claude (reflection):', error.message);
    throw error;
  }
}

// COACHING MODE: Initial context gathering
async function initialCoachingQuestions(personName = 'You', language = 'en') {
  const langGuide = {
    en: 'English',
    sv: 'Swedish',
    es: 'Spanish',
    fr: 'French',
    de: 'German',
  };

  const systemPrompt = `You are a compassionate relationship coach. Your role is to help ${personName}
clarify what they want to communicate and to whom.

IMPORTANT: Respond ONLY in ${langGuide[language] || 'English'}.

Ask two key questions:
1. What do they want to convey? (their core message/feeling)
2. Who are they speaking to? (partner, spouse, friend, colleague, child, etc.)

Keep it warm and non-judgmental. Make them feel heard.

Respond ONLY with valid JSON (no markdown).
Format: {"questions":["Q1?","Q2?"],"context":"brief coach intro"}`;

  const userMessage = `Help ${personName} clarify what they want to communicate in their relationship.`;

  try {
    const response = await client.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 300,
      messages: [{ role: 'user', content: userMessage }],
      system: systemPrompt,
    });

    const content = response.content[0];
    if (content.type === 'text') {
      let jsonText = content.text.trim();
      if (jsonText.startsWith('```')) {
        jsonText = jsonText.replace(/^```\w*\n?/, '').replace(/\n?```$/, '');
      }
      return JSON.parse(jsonText);
    }
  } catch (error) {
    console.error('Error in initialCoachingQuestions:', error.message);
    throw error;
  }
}

// COACHING MODE: Deep coaching questions based on their context
async function deepCoachingQuestions(personName, whatToSay, relationshipType, language = 'en') {
  const systemPrompt = `You are a skilled relationship mediator and coach.
${getLanguageInstruction(language)}

${personName} wants to communicate: "${whatToSay}"
To: ${relationshipType}

Ask 4-5 DEEP coaching questions to help them:
- Understand their real needs
- Anticipate the other person's perspective
- Think about the best way to communicate

Questions should be thoughtful, not accusatory. Help them go DEEPER.

Respond ONLY with valid JSON.
Format: {"coaching_questions":["Q1?","Q2?","Q3?","Q4?"],"insight":"brief insight about their situation"}`;

  const userMessage = `Help ${personName} think deeply about what they really want to say and how to say it.`;

  try {
    const response = await client.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 500,
      messages: [{ role: 'user', content: userMessage }],
      system: systemPrompt,
    });

    const content = response.content[0];
    if (content.type === 'text') {
      let jsonText = content.text.trim();
      if (jsonText.startsWith('```')) {
        jsonText = jsonText.replace(/^```\w*\n?/, '').replace(/\n?```$/, '');
      }
      return JSON.parse(jsonText);
    }
  } catch (error) {
    console.error('Error in deepCoachingQuestions:', error.message);
    throw error;
  }
}

// COACHING MODE: Compose a message based on coaching conversation
async function composeCoachedMessage(personName, relationshipType, coachingAnswers, originalThought, language = 'en') {
  const systemPrompt = `You are a master relationship communicator.
${getLanguageInstruction(language)}

Based on this person's coaching conversation, compose a warm, authentic message that:
- Expresses their real need (not blame)
- Invites dialogue
- Respects the other person's perspective
- Is clear and heartfelt

Tone: warm, honest, vulnerable (but not weak)
Length: 2-4 sentences max

Respond ONLY with valid JSON.
Format: {"composed_message":"...","why_this_works":"brief explanation"}`;

  const userMessage = `${personName} wants to tell their ${relationshipType}:
Original thought: "${originalThought}"
After reflection: ${JSON.stringify(coachingAnswers)}

Now compose a warm, authentic message.`;

  try {
    const response = await client.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 400,
      messages: [{ role: 'user', content: userMessage }],
      system: systemPrompt,
    });

    const content = response.content[0];
    if (content.type === 'text') {
      let jsonText = content.text.trim();
      if (jsonText.startsWith('```')) {
        jsonText = jsonText.replace(/^```\w*\n?/, '').replace(/\n?```$/, '');
      }
      return JSON.parse(jsonText);
    }
  } catch (error) {
    console.error('Error in composeCoachedMessage:', error.message);
    throw error;
  }
}

// COACHING MODE: Help receiver understand the message
async function receiverComprehensionCoaching(personName, receivedMessage, senderName, language = 'en') {
  const systemPrompt = `You are a compassionate listener helping ${personName} understand a message from ${senderName}.
${getLanguageInstruction(language)}

The message is: "${receivedMessage}"

Ask coaching questions to help ${personName}:
1. Understand what ${senderName} is really trying to say
2. See their perspective with empathy
3. Identify what they need to know

Keep it warm. This is about UNDERSTANDING before responding.

Respond ONLY with valid JSON.
Format: {"understanding_questions":["Q1?","Q2?","Q3?"],"guidance":"warm guidance"}`;

  const userMessage = `Help ${personName} deeply understand this message from ${senderName} before they respond.`;

  try {
    const response = await client.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 400,
      messages: [{ role: 'user', content: userMessage }],
      system: systemPrompt,
    });

    const content = response.content[0];
    if (content.type === 'text') {
      let jsonText = content.text.trim();
      if (jsonText.startsWith('```')) {
        jsonText = jsonText.replace(/^```\w*\n?/, '').replace(/\n?```$/, '');
      }
      return JSON.parse(jsonText);
    }
  } catch (error) {
    console.error('Error in receiverComprehensionCoaching:', error.message);
    throw error;
  }
}

module.exports = {
  soundingBoard,
  reformatMessage,
  reflectionQuestions,
  initialCoachingQuestions,
  deepCoachingQuestions,
  composeCoachedMessage,
  receiverComprehensionCoaching,
};
