const { session } = require('../utils/session');

let intervalId = null;

function startTimer(io, duration) {
  stopTimer();
  session.timer = duration;

  intervalId = setInterval(() => {
    session.timer -= 1;

    if (session.timer <= 0) {
      session.timer = 0;
      session.isActive = false;
      stopTimer();
      io.emit('timer-ended', {});
    }
  }, 1000);
}

function stopTimer() {
  if (intervalId !== null) {
    clearInterval(intervalId);
    intervalId = null;
  }
}

module.exports = { startTimer, stopTimer };
