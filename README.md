# Mediation App - Backend Server

Node.js + Express server for the mediation app. Handles authentication, messaging, and AI integration with Claude.

## Setup

1. **Environment variables** are already set in `.env`
2. **Database** is connected to Neon PostgreSQL

## First Time Setup - Initialize Database

```bash
npm run init-db
```

This creates all tables in your PostgreSQL database.

## Run the Server

**Development (with auto-reload):**
```bash
npm run dev
```

**Production:**
```bash
npm start
```

Server will start on `http://localhost:5000`

## API Endpoints

### Authentication
- `POST /auth/generate-link` - Create pairing link
- `POST /auth/pair-with-link` - Join conversation with link
- `GET /auth/validate-session/:conversationId/:userId` - Validate session

### Messages
- `POST /messages/draft` - Save draft message
- `POST /messages/ai-sounding-board` - Get Claude's follow-up questions
- `POST /messages/ai-reformat` - Get Claude's mediated version
- `POST /messages/approve-and-send` - Send approved message
- `GET /messages/:conversationId` - Get all messages in conversation

### Health Check
- `GET /health` - Server status

## Project Structure

```
src/
├── server.js           # Express app & routes
├── db.js              # PostgreSQL connection
├── initDb.js          # Database initialization
├── routes/
│   ├── auth.js        # Authentication endpoints
│   └── messages.js    # Message endpoints
└── services/
    └── claudeService.js   # Claude API integration
```

## Test the Server

Once running, test with:
```bash
curl http://localhost:5000/health
```

You should see: `{"status":"ok","timestamp":"..."}`
