const { session, resetSession } = require('../utils/session');
const { registerHandlers } = require('../socket/handlers');

// Mock io and socket
function createMockIo() {
  const emitted = [];
  const toEmitted = {};
  return {
    emit: (event, data) => emitted.push({ event, data }),
    to: (socketId) => ({
      emit: (event, data) => {
        if (!toEmitted[socketId]) toEmitted[socketId] = [];
        toEmitted[socketId].push({ event, data });
      },
    }),
    _emitted: emitted,
    _toEmitted: toEmitted,
  };
}

function createMockSocket(id = 'socket1') {
  const handlers = {};
  return {
    id,
    on: (event, fn) => { handlers[event] = fn; },
    emit: jest.fn(),
    _trigger: (event, data) => handlers[event] && handlers[event](data),
    _handlers: handlers,
  };
}

describe('handlers', () => {
  let io, socket;

  beforeEach(() => {
    resetSession();
    io = createMockIo();
    socket = createMockSocket('socket1');
    registerHandlers(io, socket);
  });

  describe('join-session', () => {
    test('adds student to session.students', () => {
      socket._trigger('join-session', { name: 'Alice' });
      expect(session.students['socket1']).toEqual({ name: 'Alice' });
    });

    test('broadcasts student-list-update', () => {
      socket._trigger('join-session', { name: 'Alice' });
      const update = io._emitted.find(e => e.event === 'student-list-update');
      expect(update).toBeDefined();
      expect(update.data.students['socket1']).toEqual({ name: 'Alice' });
    });
  });

  describe('new-question', () => {
    test('stores question and activates session when not active', () => {
      socket._trigger('new-question', {
        question: 'What is 2+2?',
        options: ['3', '4', '5'],
        correctAnswer: '4',
        timer: 30,
      });
      expect(session.currentQuestion).toBe('What is 2+2?');
      expect(session.isActive).toBe(true);
    });

    test('ignores new-question when session is already active', () => {
      session.isActive = true;
      session.currentQuestion = 'Original question';
      socket._trigger('new-question', {
        question: 'New question',
        options: ['A', 'B'],
        correctAnswer: 'A',
        timer: 30,
      });
      expect(session.currentQuestion).toBe('Original question');
    });

    test('emits question-start without correctAnswer', () => {
      socket._trigger('new-question', {
        question: 'Test?',
        options: ['A', 'B'],
        correctAnswer: 'A',
        timer: 30,
      });
      const qs = io._emitted.find(e => e.event === 'question-start');
      expect(qs).toBeDefined();
      expect(qs.data).not.toHaveProperty('correctAnswer');
      expect(qs.data).toHaveProperty('question', 'Test?');
      expect(qs.data).toHaveProperty('options');
      expect(qs.data).toHaveProperty('timer', 30);
    });

    test('saves previous question to history when broadcasting new one', () => {
      // Set up a previous question
      session.currentQuestion = 'Old question';
      session.options = ['A', 'B'];
      session.correctAnswer = 'A';
      session.answers = { socket1: 'A' };
      session.isActive = false;

      socket._trigger('new-question', {
        question: 'New question',
        options: ['X', 'Y'],
        correctAnswer: 'X',
        timer: 30,
      });

      expect(session.history).toHaveLength(1);
      expect(session.history[0].question).toBe('Old question');
      expect(session.history[0].correctAnswer).toBe('A');
      expect(session.history[0].responses).toEqual({ socket1: 'A' });
    });
  });

  describe('submit-answer', () => {
    test('records answer when session is active', () => {
      session.isActive = true;
      socket._trigger('submit-answer', { socketId: 'socket1', option: 'B' });
      expect(session.answers['socket1']).toBe('B');
    });

    test('ignores submit-answer when session is not active', () => {
      session.isActive = false;
      socket._trigger('submit-answer', { socketId: 'socket1', option: 'B' });
      expect(session.answers['socket1']).toBeUndefined();
    });
  });

  describe('kick-student', () => {
    test('emits kicked to target socket and removes from session', () => {
      session.students['target123'] = { name: 'Bob' };
      socket._trigger('kick-student', { socketId: 'target123' });
      expect(session.students['target123']).toBeUndefined();
      const kicked = io._toEmitted['target123'];
      expect(kicked).toBeDefined();
      expect(kicked[0].event).toBe('kicked');
    });

    test('ignores kick for unknown socket ID', () => {
      socket._trigger('kick-student', { socketId: 'unknown999' });
      // Should not throw, session unchanged
      expect(session.students['unknown999']).toBeUndefined();
    });

    test('broadcasts student-list-update after kick', () => {
      session.students['target123'] = { name: 'Bob' };
      const prevCount = io._emitted.length;
      socket._trigger('kick-student', { socketId: 'target123' });
      const updates = io._emitted.slice(prevCount).filter(e => e.event === 'student-list-update');
      expect(updates).toHaveLength(1);
    });
  });

  describe('disconnect', () => {
    test('removes student from session on disconnect', () => {
      session.students['socket1'] = { name: 'Alice' };
      socket._trigger('disconnect');
      expect(session.students['socket1']).toBeUndefined();
    });

    test('broadcasts student-list-update on disconnect', () => {
      session.students['socket1'] = { name: 'Alice' };
      const prevCount = io._emitted.length;
      socket._trigger('disconnect');
      const updates = io._emitted.slice(prevCount).filter(e => e.event === 'student-list-update');
      expect(updates).toHaveLength(1);
    });

    test('does not throw if disconnecting socket was not in session', () => {
      expect(() => socket._trigger('disconnect')).not.toThrow();
    });
  });
});
