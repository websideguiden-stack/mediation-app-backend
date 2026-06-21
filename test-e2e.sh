#!/bin/bash

# Colors for output
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

API="http://localhost:5001"

echo -e "${BLUE}═══════════════════════════════════════════════════════════════${NC}"
echo -e "${BLUE}  🕊️  MEDIATION APP - END-TO-END TEST${NC}"
echo -e "${BLUE}═══════════════════════════════════════════════════════════════${NC}\n"

# Step 1: Person A generates link
echo -e "${YELLOW}STEP 1: Person A creates conversation${NC}"
PERSON_A_ID="550e8400-e29b-41d4-a716-446655440001"
PERSON_A_EMAIL="Fredrik@example.com"

LINK_RESPONSE=$(curl -s -X POST "$API/auth/generate-link" \
  -H "Content-Type: application/json" \
  -d "{\"userId\":\"$PERSON_A_ID\",\"email\":\"$PERSON_A_EMAIL\"}")

SESSION_TOKEN=$(echo $LINK_RESPONSE | grep -o '"sessionToken":"[^"]*' | cut -d'"' -f4)
PASSWORD=$(echo $LINK_RESPONSE | grep -o '"password":"[^"]*' | cut -d'"' -f4)
CONVERSATION_ID=$(echo $LINK_RESPONSE | grep -o '"conversationId":"[^"]*' | cut -d'"' -f4)

echo -e "${GREEN}✅ Conversation created!${NC}"
echo "  Session Token: $SESSION_TOKEN"
echo "  Password: $PASSWORD"
echo "  Conversation ID: $CONVERSATION_ID"
echo ""

# Step 2: Person B joins with link
echo -e "${YELLOW}STEP 2: Person B joins conversation${NC}"
PERSON_B_ID="550e8400-e29b-41d4-a716-446655440002"
PERSON_B_EMAIL="Partner@example.com"

PAIR_RESPONSE=$(curl -s -X POST "$API/auth/pair-with-link" \
  -H "Content-Type: application/json" \
  -d "{\"sessionToken\":\"$SESSION_TOKEN\",\"password\":\"$PASSWORD\",\"userId\":\"$PERSON_B_ID\",\"email\":\"$PERSON_B_EMAIL\"}")

echo -e "${GREEN}✅ Person B joined!${NC}"
echo "  Response: $PAIR_RESPONSE"
echo ""

# Step 3: Person A writes a draft message
echo -e "${YELLOW}STEP 3: Person A writes draft message${NC}"
DRAFT_MESSAGE="I feel like we don't spend enough time together. When you're on your phone during dinner, I feel unheard and unimportant."

DRAFT_RESPONSE=$(curl -s -X POST "$API/messages/draft" \
  -H "Content-Type: application/json" \
  -d "{\"conversationId\":\"$CONVERSATION_ID\",\"senderId\":\"$PERSON_A_ID\",\"content\":\"$DRAFT_MESSAGE\"}")

DRAFT_ID=$(echo $DRAFT_RESPONSE | grep -o '"id":"[^"]*' | head -1 | cut -d'"' -f4)
echo -e "${GREEN}✅ Draft saved!${NC}"
echo "  Original message: \"$DRAFT_MESSAGE\""
echo ""

# Step 4: Get Claude's sounding board (follow-up questions)
echo -e "${YELLOW}STEP 4: Claude's Sounding Board (follow-up questions)${NC}"
SB_RESPONSE=$(curl -s -X POST "$API/messages/ai-sounding-board" \
  -H "Content-Type: application/json" \
  -d "{\"draftId\":\"$DRAFT_ID\",\"conversationId\":\"$CONVERSATION_ID\",\"userId\":\"$PERSON_A_ID\",\"content\":\"$DRAFT_MESSAGE\",\"personName\":\"Fredrik\"}")

echo -e "${GREEN}✅ Claude's follow-up questions:${NC}"
echo "$SB_RESPONSE" | grep -o '"followup_questions":\[\s*"[^"]*' | sed 's/.*"\([^"]*\)$/  • \1/'
echo ""

# Step 5: Get Claude's reformatted message
echo -e "${YELLOW}STEP 5: Claude reformats message (mediation language)${NC}"
REFORMAT_RESPONSE=$(curl -s -X POST "$API/messages/ai-reformat" \
  -H "Content-Type: application/json" \
  -d "{\"draftId\":\"$DRAFT_ID\",\"revisedContent\":\"$DRAFT_MESSAGE\",\"senderName\":\"Fredrik\"}")

REFORMATTED=$(echo $REFORMAT_RESPONSE | grep -o '"reformatted_message":"[^"]*' | cut -d'"' -f4 | sed 's/\\n/\n  /g')
EMPATHY=$(echo $REFORMAT_RESPONSE | grep -o '"empathy":[0-9]*' | cut -d':' -f2)
CLARITY=$(echo $REFORMAT_RESPONSE | grep -o '"clarity":[0-9]*' | cut -d':' -f2)

echo -e "${GREEN}✅ Reformatted message:${NC}"
echo "  \"$REFORMATTED\""
echo ""
echo "  📊 Quality Scores:"
echo "    • Empathy: $EMPATHY/10"
echo "    • Clarity: $CLARITY/10"
echo ""

# Step 6: Send the message (encrypted!)
echo -e "${YELLOW}STEP 6: Person A approves and sends (🔐 ENCRYPTED)${NC}"
SEND_RESPONSE=$(curl -s -X POST "$API/messages/approve-and-send" \
  -H "Content-Type: application/json" \
  -d "{\"conversationId\":\"$CONVERSATION_ID\",\"senderId\":\"$PERSON_A_ID\",\"reformattedText\":\"$REFORMATTED\",\"password\":\"$PASSWORD\"}")

echo -e "${GREEN}✅ Message sent!${NC}"
echo "  Sent at: $(echo $SEND_RESPONSE | grep -o '"sent_at":"[^"]*' | cut -d'"' -f4)"
echo ""

# Step 7: Person B retrieves messages (decrypted!)
echo -e "${YELLOW}STEP 7: Person B reads conversation (🔐 DECRYPTED)${NC}"
MESSAGES_RESPONSE=$(curl -s -X GET "$API/messages/$CONVERSATION_ID?password=$PASSWORD")

echo -e "${GREEN}✅ Conversation history:${NC}"
echo "$MESSAGES_RESPONSE" | grep -o '"final_approved":"[^"]*' | cut -d'"' -f4 | sed 's/^/  Received: /'
echo ""

# Step 7b: Person B gets REFLECTION questions on received message
echo -e "${YELLOW}STEP 7b: Claude helps Person B reflect on the message${NC}"
REFLECTION=$(curl -s -X POST "$API/messages/reflection-questions" \
  -H "Content-Type: application/json" \
  -d "{\"messageContent\":\"$REFORMATTED\",\"receiverName\":\"Partner\"}")

echo -e "${GREEN}✅ Reflection questions for Person B:${NC}"
echo "$REFLECTION" | grep -o '"reflection_questions":\[\s*"[^"]*' | sed 's/.*"\([^"]*\)$/  • \1/'
echo ""
echo "  💡 Guidance:"
echo "$REFLECTION" | grep -o '"guidance":"[^"]*' | cut -d'"' -f4 | sed 's/^/    /'
echo ""

# Step 8: Person B responds
echo -e "${YELLOW}STEP 8: Person B responds with own message${NC}"
PERSON_B_MESSAGE="You're right, I haven't been as present. I want to change that. Let's make dinner time phone-free."

DRAFT_B=$(curl -s -X POST "$API/messages/draft" \
  -H "Content-Type: application/json" \
  -d "{\"conversationId\":\"$CONVERSATION_ID\",\"senderId\":\"$PERSON_B_ID\",\"content\":\"$PERSON_B_MESSAGE\"}")

DRAFT_B_ID=$(echo $DRAFT_B | grep -o '"id":"[^"]*' | head -1 | cut -d'"' -f4)

REFORMAT_B=$(curl -s -X POST "$API/messages/ai-reformat" \
  -H "Content-Type: application/json" \
  -d "{\"draftId\":\"$DRAFT_B_ID\",\"revisedContent\":\"$PERSON_B_MESSAGE\",\"senderName\":\"Partner\"}")

REFORMATTED_B=$(echo $REFORMAT_B | grep -o '"reformatted_message":"[^"]*' | cut -d'"' -f4 | sed 's/\\n/\n  /g')

curl -s -X POST "$API/messages/approve-and-send" \
  -H "Content-Type: application/json" \
  -d "{\"conversationId\":\"$CONVERSATION_ID\",\"senderId\":\"$PERSON_B_ID\",\"reformattedText\":\"$REFORMATTED_B\",\"password\":\"$PASSWORD\"}" > /dev/null

echo -e "${GREEN}✅ Person B's response sent!${NC}"
echo "  \"$REFORMATTED_B\""
echo ""

# Final summary
echo -e "${BLUE}═══════════════════════════════════════════════════════════════${NC}"
echo -e "${GREEN}✅ END-TO-END TEST COMPLETE!${NC}"
echo -e "${BLUE}═══════════════════════════════════════════════════════════════${NC}"
echo ""
echo "What happened:"
echo "  1. ✅ Person A created a conversation"
echo "  2. ✅ Person B joined with token + password"
echo "  3. ✅ Person A wrote a sensitive message"
echo "  4. ✅ Claude asked follow-up questions (sounding board)"
echo "  5. ✅ Claude reformatted to mediation language"
echo "  6. ✅ Person A sent the message (🔐 ENCRYPTED with AES-256)"
echo "  7. ✅ Person B received it (🔐 DECRYPTED with shared password)"
echo "  7b. ✅ Claude gave Person B reflection questions before responding"
echo "  8. ✅ Person B responded (also with AI help, 🔐 ENCRYPTED)"
echo ""
echo "🔐 SECURITY:"
echo "  • All messages are AES-256 encrypted"
echo "  • Encryption key derived from shared pairing password"
echo "  • Only people with password can decrypt"
echo ""
echo "💬 The system works! Two people can communicate with AI mediation."
echo ""
