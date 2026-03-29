# Requirements Document

## Introduction

A real-time classroom polling web application supporting two roles: Teacher and Student. The Teacher creates timed questions with multiple-choice options, broadcasts them to all connected Students, and manages the session. Students join by name, answer questions within the countdown window, and participate in a shared chat. All state is held in server-side memory; Socket.IO drives every real-time event. No database is used.

## Glossary

- **System**: The full-stack classroom polling application (React frontend + Node.js/Express/Socket.IO backend).
- **Server**: The Node.js/Express backend process that owns all session state and timer logic.
- **Client**: Any browser tab running the React frontend.
- **Teacher**: The Client that selects the Teacher role on the Landing Page and controls the session.
- **Student**: A Client that selects the Student role, enters a name, and participates in polls.
- **Session**: The single in-memory object on the Server that holds the current question, student list, answers, and history.
- **Question**: A poll item consisting of a prompt, two or more options, a designated correct answer, and a timer duration.
- **Timer**: A countdown managed exclusively by the Server, measured in whole seconds.
- **Chat**: A real-time message stream visible to all connected Clients.
- **History**: The ordered list of all past Questions with their options, correct answers, and per-Student responses, accessible only to the Teacher.
- **Kick**: A Teacher action that forcibly removes a Student from the Session.

---

## Requirements

### Requirement 1: Role Selection (Landing Page)

**User Story:** As a visitor, I want to choose between Teacher and Student roles on a landing page, so that I am routed to the correct interface.

#### Acceptance Criteria

1. THE System SHALL display a landing page with exactly two selectable roles: Teacher and Student.
2. WHEN a visitor selects the Teacher role, THE System SHALL navigate the Client to the Teacher interface without requiring a name entry.
3. WHEN a visitor selects the Student role, THE System SHALL navigate the Client to a name-entry screen before joining the Session.

---

### Requirement 2: Student Session Join

**User Story:** As a Student, I want to enter my name and join the session, so that the Teacher and other participants can identify me.

#### Acceptance Criteria

1. THE System SHALL present a name-entry field and a join button on the Student entry screen.
2. WHEN a Student submits a non-empty name, THE Client SHALL emit a `join-session` event to the Server containing the Student's name.
3. WHEN the Server receives a `join-session` event, THE Server SHALL register the Student in the Session's student map keyed by socket ID.
4. WHEN a Student is registered, THE Server SHALL broadcast a `student-list-update` event containing the updated student list to all connected Clients.
5. IF a Student submits an empty name, THEN THE System SHALL display a validation error and SHALL NOT emit `join-session`.
6. WHEN a Student has joined, THE System SHALL display a waiting screen until a Question becomes active.

---

### Requirement 3: Question Creation (Teacher)

**User Story:** As a Teacher, I want to create a question with multiple options, a correct answer, and a timer, so that I can run a structured poll.

#### Acceptance Criteria

1. THE Teacher Interface SHALL provide an input field for the question prompt.
2. THE Teacher Interface SHALL allow the Teacher to add between 2 and 6 answer options.
3. THE Teacher Interface SHALL require the Teacher to designate exactly one option as the correct answer before broadcasting.
4. THE Teacher Interface SHALL provide a timer selector with at least the values 30 seconds and 60 seconds.
5. IF the Teacher attempts to broadcast a Question with fewer than 2 options, THEN THE System SHALL display a validation error and SHALL NOT emit `new-question`.
6. IF the Teacher attempts to broadcast a Question without selecting a correct answer, THEN THE System SHALL display a validation error and SHALL NOT emit `new-question`.

---

### Requirement 4: Question Broadcast

**User Story:** As a Teacher, I want to broadcast a question to all Students instantly, so that everyone sees the same question at the same time.

#### Acceptance Criteria

1. WHEN the Teacher submits a valid Question, THE Client SHALL emit a `new-question` event to the Server containing the prompt, options, correct answer, and timer duration.
2. WHEN the Server receives a `new-question` event, THE Server SHALL store the Question as `session.currentQuestion`, set `session.isActive` to true, and start the server-side Timer.
3. WHEN the Server starts a new Question, THE Server SHALL emit a `question-start` event to all connected Clients containing the prompt, options, and timer duration. The Server SHALL NOT include the correct answer in the `question-start` payload.
4. WHEN a Student Client receives a `question-start` event, THE System SHALL display the question prompt, all options, and a countdown timer.
5. WHEN a Student Client receives a `question-start` event, THE System SHALL enable answer submission for that Student.

---

### Requirement 5: Server-Side Timer

**User Story:** As a system operator, I want the timer to be controlled exclusively by the server, so that all clients experience a consistent countdown regardless of network conditions.

#### Acceptance Criteria

1. THE Server SHALL decrement the Timer once per second after a Question starts.
2. WHILE the Timer is running, THE Server SHALL NOT accept `new-question` events from the Teacher.
3. WHEN the Timer reaches zero, THE Server SHALL set `session.isActive` to false and emit a `timer-ended` event to all connected Clients.
4. WHEN a Student Client receives a `timer-ended` event, THE System SHALL disable answer submission and display "Waiting for next question...".
5. WHEN the Teacher Client receives a `timer-ended` event, THE System SHALL display a "Time's up" notification and unlock the question creation controls.

---

### Requirement 6: Answer Submission (Student)

**User Story:** As a Student, I want to select and submit one answer during the active question window, so that my response is recorded.

#### Acceptance Criteria

1. WHILE a Question is active, THE System SHALL allow a Student to select exactly one option.
2. WHEN a Student selects an option and submits, THE Client SHALL emit a `submit-answer` event to the Server containing the Student's socket ID and the selected option.
3. WHEN the Server receives a `submit-answer` event for an active Question, THE Server SHALL record the answer in `session.answers` keyed by socket ID.
4. WHEN a Student has submitted an answer, THE System SHALL disable further answer selection for that Student for the current Question.
5. IF the Server receives a `submit-answer` event after `session.isActive` is false, THEN THE Server SHALL ignore the event.

---

### Requirement 7: Question History

**User Story:** As a Teacher, I want to review all past questions with student responses, so that I can assess participation and correctness.

#### Acceptance Criteria

1. WHEN the Server starts a new Question and a previous Question exists, THE Server SHALL append the previous Question's prompt, options, correct answer, and all recorded `session.answers` to `session.history`.
2. THE Teacher Interface SHALL display a History Panel listing all entries in `session.history`.
3. THE History Panel SHALL show, for each past Question, the prompt, all options, the correct answer, and each Student's response.
4. THE System SHALL NOT expose the History Panel or its data to Student Clients.

---

### Requirement 8: Student List and Kick

**User Story:** As a Teacher, I want to see connected students and remove disruptive ones, so that I can manage the classroom.

#### Acceptance Criteria

1. THE Teacher Interface SHALL display a real-time list of connected Students, updated on every `student-list-update` event.
2. THE Teacher Interface SHALL show a kick control next to each Student in the list.
3. THE System SHALL NOT render any kick control on Student Clients.
4. WHEN the Teacher activates the kick control for a Student, THE Client SHALL emit a `kick-student` event to the Server containing the target Student's socket ID.
5. WHEN the Server receives a `kick-student` event, THE Server SHALL emit a `kicked` event to the targeted Student's socket, then remove the Student from `session.students`, then broadcast a `student-list-update` event to all remaining Clients.
6. WHEN a Student Client receives a `kicked` event, THE System SHALL display the message "You have been removed from the session", disable all further interaction, and redirect the Client to the Landing Page.

---

### Requirement 9: Real-Time Chat

**User Story:** As a Teacher or Student, I want to send and receive chat messages in real time, so that participants can communicate during the session.

#### Acceptance Criteria

1. THE System SHALL display a chat panel on both the Teacher Interface and the Student Interface.
2. WHEN a user sends a chat message, THE Client SHALL emit a `chat-message` event to the Server containing `senderName`, `role`, and `message`.
3. WHEN the Server receives a `chat-message` event, THE Server SHALL broadcast the event payload to all connected Clients.
4. WHEN a Client receives a `chat-message` event, THE System SHALL append the message to the chat panel displaying the sender's name and a role badge.
5. THE System SHALL NOT provide a kick control within the chat panel on Student Clients.
6. THE Teacher Interface SHALL provide a kick control within the chat panel that allows the Teacher to kick the message sender.

---

### Requirement 10: Next Question Flow

**User Story:** As a Teacher, I want to broadcast a follow-up question after the timer ends, so that the session can continue with multiple rounds.

#### Acceptance Criteria

1. WHILE `session.isActive` is false, THE Teacher Interface SHALL enable the question creation form for a new Question.
2. WHEN the Teacher broadcasts a new Question after a previous one, THE Server SHALL save the previous Question to history before activating the new one (per Requirement 7, Acceptance Criterion 1).
3. WHEN a new `question-start` event is received by Student Clients, THE System SHALL replace the "Waiting for next question..." screen with the new Question display immediately.

---

### Requirement 11: Session State Persistence (In-Memory)

**User Story:** As a system operator, I want all session state stored in server memory only, so that no database dependency exists.

#### Acceptance Criteria

1. THE Server SHALL maintain session state exclusively in a single in-memory JavaScript object with the shape: `{ currentQuestion, options, correctAnswer, timer, isActive, students, answers, history }`.
2. THE Server SHALL NOT write session data to any file, database, or external storage.
3. WHEN the Server process restarts, THE System SHALL start with a fresh empty Session.

---

### Requirement 12: Socket.IO Event Contract

**User Story:** As a developer, I want all real-time communication to use a defined set of Socket.IO events, so that the frontend and backend remain decoupled and consistent.

#### Acceptance Criteria

1. THE System SHALL use the event `join-session` for a Student joining with a name.
2. THE System SHALL use the event `student-list-update` for broadcasting the current student list.
3. THE System SHALL use the event `new-question` for the Teacher submitting a question to the Server.
4. THE System SHALL use the event `question-start` for the Server broadcasting a question to all Clients.
5. THE System SHALL use the event `submit-answer` for a Student submitting an answer.
6. THE System SHALL use the event `timer-ended` for the Server signaling countdown completion.
7. THE System SHALL use the event `chat-message` for bidirectional chat with payload `{ senderName, role, message }`.
8. THE System SHALL use the event `kick-student` for the Teacher requesting a Student removal.
9. THE System SHALL use the event `kicked` for the Server notifying a specific Student of removal.

---

### Requirement 13: Activity Log

**User Story:** As a developer, I want a log file updated after every major step, so that I can trace implementation progress and issues.

#### Acceptance Criteria

1. THE System SHALL include a `log.md` file at the repository root.
2. WHEN a major implementation step is completed, THE log.md SHALL be updated with a dated entry containing: Task, Changes, Notes, and Issues sections.
3. THE log.md entry format SHALL follow: `## [Date & Time]`, `### Task`, `### Changes`, `### Notes`, `### Issues`.
