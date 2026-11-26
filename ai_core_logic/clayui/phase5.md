# UNIPILOT AI — PHASE 5: CHAT SCROLL FIX, EXAM RESCUE TIMEOUT & WORKFLOW REORDERING, AND EMBEDDED SUBJECT AI TUTOR

## 1. OBJECTIVE
Resolve three UX and functional issues observed during live testing while preserving the `New_Claymorphism` design system:
1. **Fix AI Assistant Auto-Scroll Jumping (`/user-interaction`):** Sending a message or rendering an inline image currently scrolls the outer page window unpredictably. Restrict scrolling strictly to the internal chat messages container (`scrollTop`) so the layout and bottom prompt composer stay locked in place.
2. **Fix Exam Rescue `timeout of 15000ms exceeded` Error:** The 12-Node Exam Rescue pipeline analyzes multiple PDFs and takes 20–45 seconds, hitting the frontend Axios 15s default timeout. Increase the timeout for long-running AI analysis endpoints (`120000ms`) and display a clear multi-stage progress banner during analysis.
3. **Reorder Exam Rescue Tabs & Embed Subject-Grounded AI Assistant Inside Exam Rescue & Lecture-to-Learning:**
   - Reorder Exam Rescue tabs into the natural student workflow:
     1. **Syllabus & Papers** (Step 1: Upload & verify course materials)
     2. **Overview & Analysis** (Step 2: Run 12-Node Analysis & view exam insights)
     3. **Topic Breakdown**
     4. **Study Timetable**
     5. **Practice & Quizzes**
     6. **Subject AI Tutor** (Embedded contextual AI Assistant grounded in the active subject's uploaded syllabus/notes)
   - Also embed a contextual **Lesson AI Tutor** panel/tab inside **Lecture-to-Learning** (`/lecture-to-learning`) grounded in the active lecture transcript/notes, while keeping the standalone `/user-interaction` route available for general cross-subject chat.

---

## 2. FIX CHAT SCROLL BEHAVIOR (`frontend/src/pages/UserInteractionPage.jsx`)
Inspect `UserInteractionPage.jsx` where `scrollIntoView` or message auto-scrolling is triggered:
1. Replace `messagesEndRef.current?.scrollIntoView(...)` (which scrolls ancestor/window containers) with direct container scrolling on the scrollable message list ref (`chatScrollRef.current`):
   ```js
   if (chatScrollRef.current) {
     chatScrollRef.current.scrollTo({
       top: chatScrollRef.current.scrollHeight,
       behavior: 'smooth',
     });
   }