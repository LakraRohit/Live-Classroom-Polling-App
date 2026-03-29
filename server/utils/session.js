const session = {
  currentQuestion: null,
  options: [],
  correctAnswer: null,
  timer: 0,
  isActive: false,
  students: {},  // { socketId: { name } }
  answers: {},   // { socketId: selectedOption }
  history: [],   // [{ question, options, correctAnswer, responses }]
};

function resetSession() {
  session.currentQuestion = null;
  session.options = [];
  session.correctAnswer = null;
  session.timer = 0;
  session.isActive = false;
  session.students = {};
  session.answers = {};
  session.history = [];
}

module.exports = { session, resetSession };
