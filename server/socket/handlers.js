const { session } = require('../utils/session');
const { startTimer } = require('./timerManager');

function registerHandlers(io, socket) {
  // Student joins the session
  socket.on('join-session', ({ name }) => {
    session.students[socket.id] = { name };
    io.emit('student-list-update', { students: session.students });
  });

  // Teacher broadcasts a new question
  socket.on('new-question', ({ question, options, correctAnswer, timer }) => {
    // Guard: ignore if a question is already active
    if (session.isActive) return;

    // Save previous question to history if one exists
    if (session.currentQuestion !== null) {
      session.history.push({
        question: session.currentQuestion,
        options: session.options,
        correctAnswer: session.correctAnswer,
        responses: { ...session.answers },
      });
    }

    // Store new question
    session.currentQuestion = question;
    session.options = options;
    session.correctAnswer = correctAnswer;
    session.answers = {};
    session.isActive = true;

    // Start server-side timer
    startTimer(io, timer);

    // Broadcast question-start WITHOUT correctAnswer
    io.emit('question-start', {
      question,
      options,
      timer,
    });
  });

  // Student submits an answer
  socket.on('submit-answer', ({ socketId, option }) => {
    // Guard: ignore if session is not active
    if (!session.isActive) return;

    session.answers[socketId] = option;
  });

  // Teacher kicks a student
  socket.on('kick-student', ({ socketId }) => {
    // Guard: ignore if student not in session
    if (!session.students[socketId]) return;

    // Notify the kicked student
    io.to(socketId).emit('kicked', {});

    // Remove from session
    delete session.students[socketId];

    // Broadcast updated student list
    io.emit('student-list-update', { students: session.students });
  });

  // Chat message — broadcast to all
  socket.on('chat-message', (payload) => {
    io.emit('chat-message', payload);
  });

  // Student disconnects
  socket.on('disconnect', () => {
    if (session.students[socket.id]) {
      delete session.students[socket.id];
      io.emit('student-list-update', { students: session.students });
    }
  });
}

module.exports = { registerHandlers };
