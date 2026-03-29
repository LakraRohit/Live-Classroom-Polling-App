# Design Document: Real-Time Classroom Polling

## Overview

A full-stack real-time polling application for classroom use. A single Teacher controls timed multiple-choice questions; Students join by name, answer within the countdown window, and chat with the room. All session state lives in server memory. Socket.IO is the exclusive transport for every real-time event — no REST endpoints are needed beyond serving the React app.

The system has two runtime roles:

- **Teacher** — creates questions, monitors answers, reviews history, manages students.
- **Student** — joins by name, answers questions, participates in chat.

There is no authentication, no database, and no persistent storage. A server restart resets everything.

---

## Architecture

```mermaid
graph TD
  subgraph Browser
    LP[Landing.jsx]
    TP[Teacher.jsx]
    SP[Student.jsx]
    SC[SocketContext]
  end

  subgraph Server
    EX[Express HTTP]
    SIO[Socket.IO Server]
    SM[Session Manager\nsession object]
    TM[Timer Module\nsetInterval]
    EH[Event Handlers\n/socket/handlers.js]
  end

  LP -->|navigate| TP
  LP -->|navigate| SP
  TP <-->|Socket.IO| SIO
  SP <-->|Socket.IO| SIO
  SC -->|socket instance| TP
  SC -->|socket instance| SP
  SIO --> EH
  EH --> SM
  EH --> TM
  TM -->|timer-ended| SIO
```

**Key architectural decisions:**

- The server owns the timer (`setInterval` on the server). Clients only display the countdown they receive via events.
- The session object is a module-level singleton — no class, no ORM, just a plain JS object reset on server start.
- The React frontend uses a single `SocketContext` to share one socket connection across all components.
- React Router handles client-side navigation between Landing, Teacher, and Student pages.

---

## Components and Interfaces

### Frontend

```
/client/src/
  pages/
    Landing.jsx          — role selection, routes to /teacher or /student
    Teacher.jsx          — question form, student list, history panel, chat
    Student.jsx          — waiting screen / question display, chat
  components/
    QuestionForm.jsx     — prompt + options + correct answer + timer selector
    StudentList.jsx      — live list with kick buttons
    HistoryPanel.jsx     — past questions with per-student responses
    ChatPanel.jsx        — shared chat, role badge, teacher kick-from-chat
    CountdownTimer.jsx   — displays server-driven countdown
    AnswerOptions.jsx    — selectable options, disabled after submit or timer-end
  context/
    SocketContext.jsx    — creates socket, exposes via useContext
  socket/
    events.js            — named constants for all Socket.IO event strings
```

**SocketContext** creates the socket once on mount and provides it to the tree:

```jsx
const socket = io(SERVER_URL);
const SocketContext = createContext(socket);
export const useSocket = () => useContext(SocketContext);
```

**Landing.jsx** renders two buttons. Teacher click → `navigate('/teacher')`. Student click → shows name input, on submit → `navigate('/student', { state: { name } })`.

**Teacher.jsx** listens for: `student-list-update`, `timer-ended`, `chat-message`. Emits: `new-question`, `kick-student`, `chat-message`.

**Student.jsx** listens for: `question-start`, `timer-ended`, `student-list-update`, `kicked`, `chat-message`. Emits: `join-session`, `submit-answer`, `chat-message`.

### Backend

```
/server/
  server.js              — Express + Socket.IO bootstrap, CORS config
  socket/
    handlers.js          — all Socket.IO event listeners
    timerManager.js      — startTimer(), stopTimer(), clearTimer()
  utils/
    session.js           — session singleton + reset helper
```

**session.js** exports the singleton and a `resetSession()` helper:

```js
const session = {
  currentQuestion: null,
  options: [],
  correctAnswer: null,
  timer: 0,
  isActive: false,
  students: {},      // { socketId: { name } }
  answers: {},       // { socketId: selectedOption }
  history: []        // [{ question, options, correctAnswer, responses }]
};
module.exports = { session, resetSession };
```

**timerManager.js** owns the `setInterval` reference. `startTimer(io, duration)` starts the countdown, emits `timer-ended` when it hits zero, and sets `session.isActive = false`.

**handlers.js** registers all event listeners on each socket connection:

| Event received | Handler action |
|---|---|
| `join-session` | Add to `session.students`, broadcast `student-list-update` |
| `new-question` | Validate `isActive`, store question, start timer, emit `question-start` (no correct answer) |
| `submit-answer` | Validate `isActive`, record in `session.answers` |
| `kick-student` | Emit `kicked` to target, remove from students, broadcast `student-list-update` |
| `chat-message` | Broadcast payload to all clients |
| `disconnect` | Remove from `session.students`, broadcast `student-list-update` |

---

## Data Models

### Session Object (server-side singleton)

```ts
interface Session {
  currentQuestion: string | null;
  options: string[];
  correctAnswer: string | null;
  timer: number;           // seconds remaining
  isActive: boolean;
  students: Record<string, { name: string }>;   // keyed by socket ID
  answers: Record<string, string>;              // socketId → selected option
  history: HistoryEntry[];
}

interface HistoryEntry {
  question: string;
  options: string[];
  correctAnswer: string;
  responses: Record<string, string>;  // socketId → selected option (snapshot)
}
```

### Socket.IO Event Payloads

```ts
// Client → Server
join-session:    { name: string }
new-question:    { question: string, options: string[], correctAnswer: string, timer: number }
submit-answer:   { socketId: string, option: string }
kick-student:    { socketId: string }
chat-message:    { senderName: string, role: 'teacher' | 'student', message: string }

// Server → Client(s)
student-list-update: { students: Record<string, { name: string }> }
question-start:      { question: string, options: string[], timer: number }
timer-ended:         {}
kicked:              {}
chat-message:        { senderName: string, role: 'teacher' | 'student', message: string }
```

### Frontend State (per component)

**Teacher.jsx local state:**
```ts
{ students, history, chatMessages, timerActive, currentTimer }
```

**Student.jsx local state:**
```ts
{ name, joined, currentQuestion, options, selectedOption, submitted, timerActive, chatMessages, kicked }
```

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Non-empty name emits join-session with correct payload

*For any* non-empty string used as a student name, submitting the join form should cause the client to emit a `join-session` event whose payload contains exactly that name.

**Validates: Requirements 2.2**

---

### Property 2: Student registration round-trip

*For any* socket ID and name, after the server processes a `join-session` event, `session.students[socketId]` should equal `{ name }`.

**Validates: Requirements 2.3**

---

### Property 3: Student-list broadcast reflects current state

*For any* sequence of join events, each `student-list-update` broadcast should contain every currently registered student and no students that have not yet joined or have been removed.

**Validates: Requirements 2.4, 8.1**

---

### Property 4: Whitespace-only names are rejected

*For any* string composed entirely of whitespace characters (including the empty string), submitting it as a student name should be rejected by the client — no `join-session` event should be emitted and a validation error should be displayed.

**Validates: Requirements 2.5**

---

### Property 5: Option count constraint enforced

*For any* question submission with fewer than 2 or more than 6 options, the client should reject it — no `new-question` event should be emitted and a validation error should be displayed.

**Validates: Requirements 3.2, 3.5**

---

### Property 6: Correct answer required before broadcast

*For any* question submission where no option has been designated as the correct answer, the client should reject it — no `new-question` event should be emitted and a validation error should be displayed.

**Validates: Requirements 3.3, 3.6**

---

### Property 7: Valid question emits complete new-question payload

*For any* valid question (non-empty prompt, 2–6 options, correct answer designated, valid timer), submitting should emit a `new-question` event containing all four fields: prompt, options array, correctAnswer, and timer duration.

**Validates: Requirements 4.1**

---

### Property 8: Server stores question and activates session

*For any* valid `new-question` payload received by the server, after processing: `session.currentQuestion` should equal the prompt, `session.isActive` should be `true`, and the timer should be running.

**Validates: Requirements 4.2**

---

### Property 9: Correct answer excluded from question-start broadcast

*For any* question broadcast, the `question-start` event payload received by clients should contain the prompt, options, and timer — but should NOT contain the `correctAnswer` field.

**Validates: Requirements 4.3**

---

### Property 10: Timer decrements once per second

*For any* timer duration N, after K seconds have elapsed (K ≤ N), `session.timer` should equal N − K.

**Validates: Requirements 5.1**

---

### Property 11: New question blocked while timer is active

*For any* `new-question` event received by the server while `session.isActive` is `true`, the server should ignore the event — `session.currentQuestion` should remain unchanged.

**Validates: Requirements 5.2**

---

### Property 12: Late answer submissions are ignored

*For any* `submit-answer` event received by the server when `session.isActive` is `false`, `session.answers` should remain unchanged.

**Validates: Requirements 6.5**

---

### Property 13: Answer submission round-trip

*For any* socket ID and selected option submitted during an active question, after the server processes `submit-answer`, `session.answers[socketId]` should equal the selected option.

**Validates: Requirements 6.3**

---

### Property 14: Answer options lock after submission

*For any* student who has submitted an answer, the answer option controls should be disabled — no further selection or submission should be possible for the current question.

**Validates: Requirements 6.4**

---

### Property 15: History append on new question

*For any* sequence of questions where a previous question exists, broadcasting a new question should append the previous question's prompt, options, correctAnswer, and full `session.answers` snapshot to `session.history` before the new question becomes active.

**Validates: Requirements 7.1, 10.2**

---

### Property 16: History panel renders all entries with full data

*For any* `session.history` array, the Teacher's History Panel should render one entry per item, and each entry should display the prompt, all options, the correct answer, and each student's response.

**Validates: Requirements 7.2, 7.3**

---

### Property 17: Kick removes student from session

*For any* socket ID present in `session.students`, after the server processes a `kick-student` event targeting that socket ID, the socket ID should no longer appear in `session.students`, and a `student-list-update` should be broadcast reflecting the removal.

**Validates: Requirements 8.5**

---

### Property 18: Kick button rendered per student in teacher list

*For any* student list of size N, the Teacher's student list panel should render exactly N kick controls — one per student entry.

**Validates: Requirements 8.2**

---

### Property 19: Chat message broadcast preserves payload

*For any* `chat-message` payload `{ senderName, role, message }`, after the server receives and broadcasts it, all connected clients should receive an identical payload with all three fields intact.

**Validates: Requirements 9.3**

---

### Property 20: Chat panel renders sender name and role badge

*For any* `chat-message` event received by a client, the chat panel should display the sender's name and a role badge corresponding to the `role` field.

**Validates: Requirements 9.4**

---

### Property 21: Chat message emission includes all required fields

*For any* chat message sent by a user (teacher or student), the emitted `chat-message` event should contain `senderName`, `role`, and `message` — all non-empty.

**Validates: Requirements 9.2**

---

### Property 22: Question form enabled when session is inactive

*For any* state where `session.isActive` is `false`, the Teacher's question creation form should be enabled and interactive.

**Validates: Requirements 10.1**

---

### Property 23: Waiting screen replaced on new question-start

*For any* `question-start` event received by a Student client while in the "Waiting for next question..." state, the UI should immediately replace the waiting screen with the new question display.

**Validates: Requirements 10.3**

---

## Error Handling

### Client-Side Validation Errors

| Condition | Error Message | Action |
|---|---|---|
| Student submits empty/whitespace name | "Please enter a valid name" | Block `join-session` emit |
| Teacher submits question with < 2 options | "Add at least 2 answer options" | Block `new-question` emit |
| Teacher submits question with > 6 options | "Maximum 6 options allowed" | Block add-option action |
| Teacher submits without correct answer | "Please select the correct answer" | Block `new-question` emit |
| Teacher submits empty question prompt | "Please enter a question" | Block `new-question` emit |
| Student submits empty chat message | Silently block | Block `chat-message` emit |

### Server-Side Guards

| Condition | Server Action |
|---|---|
| `new-question` received while `isActive` is true | Ignore event, no response |
| `submit-answer` received while `isActive` is false | Ignore event, no response |
| `submit-answer` for unknown socket ID | Ignore event |
| `kick-student` for socket ID not in `session.students` | Ignore event |
| Socket disconnects unexpectedly | Remove from `session.students`, broadcast `student-list-update` |

### Socket Connection Errors

- If the socket connection drops, the client should display a reconnection indicator.
- Socket.IO's built-in reconnection handles transient disconnects automatically.
- On reconnect, a Student must re-emit `join-session` to re-register (session state is not restored per socket ID after reconnect since the socket ID changes).

---

## Testing Strategy

### Dual Testing Approach

Both unit tests and property-based tests are required. They are complementary:

- **Unit tests** cover specific examples, integration points, and edge cases.
- **Property-based tests** verify universal correctness across randomized inputs.

### Property-Based Testing

**Library**: [fast-check](https://github.com/dubzzz/fast-check) (JavaScript/TypeScript, works with Jest/Vitest)

Each property-based test must:
- Run a minimum of **100 iterations**
- Be tagged with a comment referencing the design property
- Tag format: `// Feature: real-time-classroom-polling, Property N: <property_text>`

Each correctness property in this document maps to exactly one property-based test.

**Example test structure:**

```js
// Feature: real-time-classroom-polling, Property 4: Whitespace-only names are rejected
it('rejects whitespace-only names', () => {
  fc.assert(
    fc.property(
      fc.stringOf(fc.constantFrom(' ', '\t', '\n')),
      (name) => {
        const result = validateStudentName(name);
        expect(result.valid).toBe(false);
      }
    ),
    { numRuns: 100 }
  );
});
```

### Unit Testing

Unit tests should focus on:

- **Specific examples**: Landing page renders two role buttons; history panel is absent from Student view; kicked student sees removal message.
- **Integration points**: Socket event handler wiring; timer start/stop lifecycle; session reset on server start.
- **Edge cases**: Timer at exactly 0; student list with 0 students; history with 0 entries; question with exactly 2 options; question with exactly 6 options.

**Avoid** writing unit tests that duplicate what property tests already cover (e.g., don't write 10 unit tests for different name lengths when a property test covers all of them).

### Test File Organization

```
/client/src/__tests__/
  Landing.test.jsx          — role selection examples
  Teacher.test.jsx          — form validation, history panel, kick controls
  Student.test.jsx          — join flow, answer submission, kicked state
  ChatPanel.test.jsx        — message rendering, role badge
  validation.property.test.js  — Properties 4, 5, 6, 7
  chat.property.test.js        — Properties 19, 20, 21

/server/__tests__/
  session.test.js           — resetSession shape, in-memory only
  handlers.test.js          — all socket event handler unit tests
  handlers.property.test.js — Properties 2, 3, 8, 11, 12, 13, 15, 17
  timer.property.test.js    — Property 10
```

### Coverage Targets

- All 23 correctness properties must have a corresponding property-based test.
- All acceptance criteria marked "yes - example" must have a corresponding unit test.
- Server-side error guards must each have a unit test verifying the ignore behavior.
