#!/bin/bash

# Colors
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
NC='\033[0m'

API="http://localhost:5001"

echo -e "${BLUE}═══════════════════════════════════════════════════════════════${NC}"
echo -e "${BLUE}  🕊️  MEDIATION COACHING - SMART AI FLOW${NC}"
echo -e "${BLUE}═══════════════════════════════════════════════════════════════${NC}\n"

# Step 1: Initial coaching questions
echo -e "${YELLOW}STEP 1: AI asks initial context${NC}"
INITIAL=$(curl -s -X POST "$API/messages/coaching/initial" \
  -H "Content-Type: application/json" \
  -d "{\"personName\":\"Fredrik\"}")

echo -e "${GREEN}✅ AI Coach${NC}"
echo "$INITIAL" | grep -o '"context":"[^"]*' | cut -d'"' -f4 | sed 's/^/  /'
echo ""
echo "Questions:"
echo "$INITIAL" | grep -o '"questions":\[\s*"[^"]*' | sed 's/.*"\([^"]*\)$/  • \1/'
echo ""

# Step 2: Simulated answers
echo -e "${YELLOW}STEP 2: Fredrik answers (simulated)${NC}"
WHAT_TO_SAY="I feel like we never have quality time together"
RELATIONSHIP_TYPE="spouse"

echo "  What to say: \"$WHAT_TO_SAY\""
echo "  To: $RELATIONSHIP_TYPE"
echo ""

# Step 3: Deep coaching questions
echo -e "${YELLOW}STEP 3: AI gives deep coaching questions${NC}"
DEEP=$(curl -s -X POST "$API/messages/coaching/deep" \
  -H "Content-Type: application/json" \
  -d "{\"personName\":\"Fredrik\",\"whatToSay\":\"$WHAT_TO_SAY\",\"relationshipType\":\"$RELATIONSHIP_TYPE\"}")

echo -e "${GREEN}✅ Deep Coaching Questions:${NC}"
echo "$DEEP" | grep -o '"coaching_questions":\[\s*"[^"]*' | sed 's/.*"\([^"]*\)$/  • \1/'
echo ""
echo "💡 Insight:"
echo "$DEEP" | grep -o '"insight":"[^"]*' | cut -d'"' -f4 | sed 's/^/  /'
echo ""

# Step 4: Simulated coaching answers
echo -e "${YELLOW}STEP 4: Fredrik reflects on coaching questions (simulated)${NC}"
COACHING_ANSWERS="After reflection, I realize I need to be more proactive about planning date nights, and I also need to appreciate the small moments we do share."
echo "  Reflection: \"$COACHING_ANSWERS\""
echo ""

# Step 5: AI composes the message
echo -e "${YELLOW}STEP 5: AI composes authentic message${NC}"
COMPOSED=$(curl -s -X POST "$API/messages/coaching/compose" \
  -H "Content-Type: application/json" \
  -d "{\"personName\":\"Fredrik\",\"relationshipType\":\"$RELATIONSHIP_TYPE\",\"coachingAnswers\":\"$COACHING_ANSWERS\",\"originalThought\":\"$WHAT_TO_SAY\"}")

COMPOSED_MSG=$(echo "$COMPOSED" | grep -o '"composed_message":"[^"]*' | cut -d'"' -f4)
WHY=$(echo "$COMPOSED" | grep -o '"why_this_works":"[^"]*' | cut -d'"' -f4)

echo -e "${GREEN}✅ Composed Message:${NC}"
echo "  \"$COMPOSED_MSG\""
echo ""
echo "  Why this works:"
echo "  $WHY"
echo ""

# Step 6: Message gets sent and encrypted (simulated)
echo -e "${YELLOW}STEP 6: Message sent (🔐 encrypted)${NC}"
echo -e "${GREEN}✅ Message delivered to spouse${NC}"
echo ""

# Step 7: Receiver gets coaching on understanding
echo -e "${YELLOW}STEP 7: AI helps spouse UNDERSTAND the message${NC}"
RECEIVER=$(curl -s -X POST "$API/messages/coaching/receiver" \
  -H "Content-Type: application/json" \
  -d "{\"personName\":\"Partner\",\"receivedMessage\":\"$COMPOSED_MSG\",\"senderName\":\"Fredrik\"}")

echo -e "${GREEN}✅ Comprehension Coaching for Spouse:${NC}"
echo "$RECEIVER" | grep -o '"understanding_questions":\[\s*"[^"]*' | sed 's/.*"\([^"]*\)$/  • \1/'
echo ""
echo "💡 Guidance:"
echo "$RECEIVER" | grep -o '"guidance":"[^"]*' | cut -d'"' -f4 | sed 's/^/  /'
echo ""

# Summary
echo -e "${BLUE}═══════════════════════════════════════════════════════════════${NC}"
echo -e "${GREEN}✅ COACHING FLOW COMPLETE!${NC}"
echo -e "${BLUE}═══════════════════════════════════════════════════════════════${NC}"
echo ""
echo "What happened:"
echo "  1. ✅ AI asked: 'What do you want to say? To whom?'"
echo "  2. ✅ AI asked deep coaching questions"
echo "  3. ✅ Person reflected on questions"
echo "  4. ✅ AI COMPOSED an authentic, warm message"
echo "  5. ✅ Message sent (🔐 encrypted)"
echo "  6. ✅ AI helped receiver UNDERSTAND the message"
echo "  7. ✅ Receiver can now respond with clarity"
echo ""
echo "💡 KEY DIFFERENCE:"
echo "  Old way: Person writes → AI reformats"
echo "  New way: AI coaches → Person clarifies → AI composes"
echo ""
echo "  Result: BETTER understanding, more authentic communication!"
echo ""
