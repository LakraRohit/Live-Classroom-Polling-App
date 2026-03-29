# Implementation Plan: Real-Time Classroom Polling

## Overview

Incremental build of a full-stack classroom polling app: Node.js/Express/Socket.IO backend + React/Tailwind frontend. No database. All state in server memory. Each task wires into the previous one so nothing is left orphaned.

## Tasks

- [ ] 1. Scaffold project structure and install dependencies
  - Create `/server` directory with `package.json` (dependencies: express, socket.io, cors, nodemon devDep)
  - Create `/client` directory with Vite + React template (`npm create vite@latest client -- --template react`)
  - Install client dependencies: socket.io-client, react-router-dom, tailwindcss, postcss, autoprefixer
  - Initialize Tailwind: `npx tailwindcss init -p`, configure `tailwind.config.js` content paths, add Tailwind directives to `index.css`
  - Create directory skeletons: `/server/socket/`, `/server/utils/`, `/client/src/pages/`, `/client/src/components/`, `/client/src/context/`, `/client/src/socket/`, `/client/src/__tests__/`, `/server/__tests__/`
  - _Requirements: 11.1, 12.1–12.9_

- [ ] 2. Implement server-side session singleton and event constants
  - [ ] 2.1 Create `/server/utils/session.js` — export `session` object with shape `{ currentQuestion, options, correctAnswer, timer, isActive, students, answers, history }` and `resetSession()` helper
    - _Requirements: 11.1, 11.2, 11.3_
  - [ ]* 2.2 Write unit tests for `session.js` in `/server/__tests__/session.test.js`
    - Test `resetSession()` returns correct initial shape
    - Test that session is a plain in-memory object (no file/DB writes)
    - _Requirements: 11.1, 11.2_
  - [ ] 2.3 Create `/client/src/socket/events.js` — named string constants for all 9 Socket.IO event names
    - _Requirements: 12.1–12.9_

- [ ] 3. Implement server-side timer manager
  - [ ] 3.1 Create `/server/socket/timerManager.js` — `startTimer(io, duration)` using `setInterval`, decrements `session.timer` each second, emits `timer-ended` and sets `session.isActive = false` at zero; `stopTimer()` clears the interval
    - _Requirements: 5.1, 5.3_
  - [ ]* 3.2 Write property test for timer decrement in `/server/__tests__/timer.property.test.js`
    - **Property 10: Timer decrements once per second**
    - **Validates: Requirements 5.1**
    - Use fast-check with `numRuns: 100`; tag comment: `// Feature: real-time-classroom-polling, Property 10: ...`

- [ ] 4. Implement Socket.IO event handlers
  - [ ] 4.1 Create `/server/socket/handlers.js` — register all event listeners on each socket connection: `join-session`, `new-question`, `submit-answer`, `kick-student`, `chat-message`, `disconnect`
    - `join-session`: add to `session.students`, broadcast `student-list-update`
    - `new-question`: guard `isActive`, save previous question to history, store new question, call `startTimer`, emit `question-start` (no `correctAnswer`)
    - `submit-answer`: guard `isActive`, record in `session.answers`
    - `kick-student`: emit `kicked` to target socket, remove from `session.students`, broadcast `student-list-update`
    - `chat-message`: broadcast payload to all clients
    - `disconnect`: remove from `session.students`, broadcast `student-list-update`
    - _Requirements: 2.3, 2.4, 4.2, 4.3, 5.2, 6.3, 6.5, 7.1, 8.5, 9.3, 10.2_
  - [ ]* 4.2 Write property tests in `/server/__tests__/handlers.property.test.js`
    - **Property 2: Student registration round-trip** — Validates: Requirements 2.3
    - **Property 3: Student-list broadcast reflects current state** — Validates: Requirements 2.4, 8.1
    - **Property 8: Server stores question and activates session** — Validates: Requirements 4.2
    - **Property 9: Correct answer excluded from question-start broadcast** — Validates: Requirements 4.3
    - **Property 11: New question blocked while timer is active** — Validates: Requirements 5.2
    - **Property 12: Late answer submissions are ignored** — Validates: Requirements 6.5
    - **Property 13: Answer submission round-trip** — Validates: Requirements 6.3
    - **Property 15: History append on new question** — Validates: Requirements 7.1, 10.2
    - **Property 17: Kick removes student from session** — Validates: Requirements 8.5
    - Use fast-check with `numRuns: 100` per property; tag each with correct comment
  - [ ]* 4.3 Write unit tests in `/server/__tests__/handlers.test.js`
    - Test each server-side guard (ignore `new-question` when active, ignore late `submit-answer`, ignore kick for unknown socket ID)
    - Test disconnect removes student and broadcasts update
    - _Requirements: 5.2, 6.5, 8.5_

- [ ] 5. Bootstrap Express + Socket.IO server
  - Create `/server/server.js` — Express app, CORS config, `http.createServer`, `socket.io` attach, import and call `handlers.js` on each connection, listen on port 4000
  - _Requirements: 11.1, 12.1–12.9_

- [ ] 6. Checkpoint — verify server starts and events wire correctly
  - Ensure all server-side tests pass, ask the user if questions arise.

- [ ] 7. Implement SocketContext and client event constants
  - [ ] 7.1 Create `/client/src/context/SocketContext.jsx` — create socket with `io(SERVER_URL)`, expose via `SocketContext` and `useSocket()` hook, wrap app in provider
    - _Requirements: 12.1–12.9_
  - [ ] 7.2 Set up React Router in `/client/src/main.jsx` — wrap app in `<BrowserRouter>`, define routes: `/` → `Landing`, `/teacher` → `Teacher`, `/student` → `Student`
    - _Requirements: 1.2, 1.3_

- [ ] 8. Implement Landing page
  - [ ] 8.1 Create `/client/src/pages/Landing.jsx` — two role buttons (Teacher, Student); Teacher click navigates to `/teacher`; Student click shows inline name input; on non-empty name submit navigates to `/student` with `{ state: { name } }`; empty/whitespace name shows validation error and blocks navigation
    - _Requirements: 1.1, 1.2, 1.3, 2.1, 2.5_
  - [ ]* 8.2 Write property tests in `/client/src/__tests__/validation.property.test.js`
    - **Property 4: Whitespace-only names are rejected** — Validates: Requirements 2.5
    - **Property 5: Option count constraint enforced** — Validates: Requirements 3.2, 3.5
    - **Property 6: Correct answer required before broadcast** — Validates: Requirements 3.3, 3.6
    - **Property 7: Valid question emits complete new-question payload** — Validates: Requirements 4.1
    - Use fast-check with `numRuns: 100` per property
  - [ ]* 8.3 Write unit tests in `/client/src/__tests__/Landing.test.jsx`
    - Test two role buttons render
    - Test Teacher button navigates to `/teacher`
    - Test Student button reveals name input
    - Test empty name shows error and does not navigate
    - _Requirements: 1.1, 1.2, 1.3, 2.5_

- [ ] 9. Implement shared validation helpers
  - Create `/client/src/utils/validation.js` — `validateStudentName(name)`, `validateQuestion({ prompt, options, correctAnswer })` returning `{ valid, error }`
  - These are the pure functions targeted by property tests in task 8.2
  - _Requirements: 2.5, 3.2, 3.3, 3.5, 3.6_

- [ ] 10. Implement QuestionForm component
  - [ ] 10.1 Create `/client/src/components/QuestionForm.jsx` — prompt input, dynamic option list (add/remove, 2–6 options), correct-answer radio selector, timer dropdown (30s / 60s), submit button; calls `validateQuestion` before emitting `new-question`; shows inline validation errors; disabled when `timerActive` prop is true
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 4.1, 5.2, 10.1_
  - [ ]* 10.2 Write property test for `Property 1: Non-empty name emits join-session with correct payload` in `/client/src/__tests__/validation.property.test.js`
    - **Property 1: Non-empty name emits join-session with correct payload** — Validates: Requirements 2.2
    - (Extend the file created in task 8.2)

- [ ] 11. Implement CountdownTimer and AnswerOptions components
  - [ ] 11.1 Create `/client/src/components/CountdownTimer.jsx` — accepts `seconds` prop, displays countdown; shows 0 when expired
    - _Requirements: 4.4, 5.1_
  - [ ] 11.2 Create `/client/src/components/AnswerOptions.jsx` — renders option buttons from `options` prop; single-select; disabled when `submitted` or `timerActive` is false (timer ended); calls `onSubmit` callback with selected option
    - _Requirements: 6.1, 6.2, 6.4_
  - [ ]* 11.3 Write property test for answer locking in `/client/src/__tests__/validation.property.test.js`
    - **Property 14: Answer options lock after submission** — Validates: Requirements 6.4
    - (Extend the file created in task 8.2)

- [ ] 12. Implement ChatPanel component
  - [ ] 12.1 Create `/client/src/components/ChatPanel.jsx` — message list with sender name and role badge; message input + send button; accepts `messages`, `onSend`, `role`, `onKick` (optional) props; Teacher view shows kick button per message; Student view omits kick button; blocks empty message emit
    - _Requirements: 9.1, 9.2, 9.4, 9.5, 9.6_
  - [ ]* 12.2 Write property tests in `/client/src/__tests__/chat.property.test.js`
    - **Property 19: Chat message broadcast preserves payload** — Validates: Requirements 9.3
    - **Property 20: Chat panel renders sender name and role badge** — Validates: Requirements 9.4
    - **Property 21: Chat message emission includes all required fields** — Validates: Requirements 9.2
    - Use fast-check with `numRuns: 100` per property
  - [ ]* 12.3 Write unit tests in `/client/src/__tests__/ChatPanel.test.jsx`
    - Test role badge renders for teacher and student messages
    - Test kick button present in Teacher view, absent in Student view
    - Test empty message is blocked
    - _Requirements: 9.4, 9.5, 9.6_

- [ ] 13. Implement StudentList and HistoryPanel components
  - [ ] 13.1 Create `/client/src/components/StudentList.jsx` — renders list of students from `students` prop; kick button per entry; emits `kick-student` via socket; accepts `socket` prop
    - _Requirements: 8.1, 8.2, 8.3_
  - [ ] 13.2 Create `/client/src/components/HistoryPanel.jsx` — renders `history` array; each entry shows prompt, all options, correct answer highlighted, per-student responses
    - _Requirements: 7.2, 7.3, 7.4_
  - [ ]* 13.3 Write property tests for teacher UI in `/client/src/__tests__/Teacher.test.jsx`
    - **Property 16: History panel renders all entries with full data** — Validates: Requirements 7.2, 7.3
    - **Property 18: Kick button rendered per student in teacher list** — Validates: Requirements 8.2
    - Use fast-check with `numRuns: 100` per property

- [ ] 14. Implement Student page
  - [ ] 14.1 Create `/client/src/pages/Student.jsx` — on mount emit `join-session` with name from router state; listen for `question-start` (show question + `AnswerOptions` + `CountdownTimer`), `timer-ended` (disable submission, show waiting), `student-list-update`, `kicked` (show removal message, disable all interaction, redirect to `/`), `chat-message`; emit `submit-answer` on answer select; render `ChatPanel`
    - _Requirements: 2.2, 2.3, 2.6, 4.4, 4.5, 5.4, 6.1, 6.2, 8.6, 9.1, 10.3_
  - [ ]* 14.2 Write property tests in `/client/src/__tests__/Student.test.jsx`
    - **Property 23: Waiting screen replaced on new question-start** — Validates: Requirements 10.3
    - Use fast-check with `numRuns: 100`
  - [ ]* 14.3 Write unit tests in `/client/src/__tests__/Student.test.jsx`
    - Test waiting screen shown after join
    - Test question display on `question-start` event
    - Test answer options disabled after submit
    - Test kicked state shows removal message and redirects
    - _Requirements: 2.6, 4.4, 6.4, 8.6_

- [ ] 15. Implement Teacher page
  - [ ] 15.1 Create `/client/src/pages/Teacher.jsx` — render `QuestionForm` (disabled when `timerActive`), `StudentList`, `HistoryPanel`, `ChatPanel`; listen for `student-list-update`, `timer-ended` (show "Time's up", unlock form), `chat-message`; emit `new-question`, `kick-student`, `chat-message`
    - _Requirements: 3.1–3.6, 4.1, 5.5, 7.2, 7.3, 8.1, 8.2, 9.1, 9.6, 10.1_
  - [ ]* 15.2 Write unit tests in `/client/src/__tests__/Teacher.test.jsx`
    - Test question form disabled while timer active
    - Test "Time's up" notification on `timer-ended`
    - Test history panel absent from Student view (import Student and assert no HistoryPanel)
    - _Requirements: 5.5, 7.4, 10.1_
  - [ ]* 15.3 Write property test for question form state in `/client/src/__tests__/Teacher.test.jsx`
    - **Property 22: Question form enabled when session is inactive** — Validates: Requirements 10.1
    - Use fast-check with `numRuns: 100`

- [ ] 16. Checkpoint — verify full client-server integration
  - Ensure all client and server tests pass, ask the user if questions arise.

- [ ] 17. Apply Tailwind styling across all components
  - Style `Landing.jsx` — centered card, two large role buttons
  - Style `Teacher.jsx` — two-column layout (left: form + student list, right: history + chat)
  - Style `Student.jsx` — centered question card, answer option buttons, waiting screen
  - Style `QuestionForm.jsx`, `StudentList.jsx`, `HistoryPanel.jsx`, `ChatPanel.jsx`, `CountdownTimer.jsx`, `AnswerOptions.jsx`
  - Ensure role badges in chat are visually distinct (e.g., colored pill)
  - _Requirements: 1.1, 4.4, 8.2, 9.4_

- [ ] 18. Update log.md
  - Append a dated entry to `/log.md` with sections: Task, Changes, Notes, Issues
  - Entry should document completion of the real-time-classroom-polling implementation
  - _Requirements: 13.1, 13.2, 13.3_

- [ ] 19. Final checkpoint — all tests pass, project is complete
  - Ensure all 23 property-based tests and all unit tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for a faster MVP
- Each task references specific requirements for traceability
- Property tests use fast-check with `numRuns: 100` minimum; each tagged with `// Feature: real-time-classroom-polling, Property N: ...`
- Server runs on port 4000; client Vite dev server proxies `/socket.io` to avoid CORS issues in development
- Session state resets on every server restart — this is by design (Requirement 11.3)
- The `correctAnswer` field must never appear in `question-start` payloads (Property 9 / Requirement 4.3)
