const fc = require('fast-check');
const { session, resetSession } = require('../utils/session');
const { registerHandlers } = require('../socket/handlers');

function createMockIo() {
  const emitted = [];
  const toEmitted = Object.create(null);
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

function createMockSocket(id) {
  const handlers = {};
  return {
    id,
    on: (event, fn) => { handlers[event] = fn; },
    emit: jest.fn(),
    _trigger: (event, data) => handlers[event] && handlers[event](data),
  };
}

describe('Property 2: Student registration round-trip', () => {
  // Feature: real-time-classroom-polling, Property 2: Student registration round-trip
  it('session.students[socketId] equals { name } after join-session', () => {
    fc.assert(
      fc.property(
        fc.uuid(),
        fc.string({ minLength: 1, maxLength: 30 }),
        (socketId, name) => {
          resetSession();
          const io = createMockIo();
          const socket = createMockSocket(socketId);
          registerHandlers(io, socket);
          socket._trigger('join-session', { name });
          expect(session.students[socketId]).toEqual({ name });
        }
      ),
      { numRuns: 100 }
    );
  });
});

describe('Property 3: Student-list broadcast reflects current state', () => {
  // Feature: real-time-classroom-polling, Property 3: Student-list broadcast reflects current state
  it('student-list-update contains all joined students', () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.record({
            socketId: fc.uuid(),
            name: fc.string({ minLength: 1, maxLength: 20 }),
          }),
          { minLength: 1, maxLength: 5 }
        ),
        (students) => {
          resetSession();
          const io = createMockIo();
          // Use unique socket IDs
          const unique = [];
          const seen = new Set();
          for (const s of students) {
            if (!seen.has(s.socketId)) {
              seen.add(s.socketId);
              unique.push(s);
            }
          }

          for (const { socketId, name } of unique) {
            const socket = createMockSocket(socketId);
            registerHandlers(io, socket);
            socket._trigger('join-session', { name });
          }

          const lastUpdate = [...io._emitted].reverse().find(e => e.event === 'student-list-update');
          expect(lastUpdate).toBeDefined();
          for (const { socketId, name } of unique) {
            expect(lastUpdate.data.students[socketId]).toEqual({ name });
          }
        }
      ),
      { numRuns: 100 }
    );
  });
});

describe('Property 8: Server stores question and activates session', () => {
  // Feature: real-time-classroom-polling, Property 8: Server stores question and activates session
  it('session.currentQuestion and isActive set after new-question', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 1 }),
        fc.array(fc.string({ minLength: 1 }), { minLength: 2, maxLength: 6 }),
        (question, options) => {
          resetSession();
          const io = createMockIo();
          const socket = createMockSocket('teacher1');
          registerHandlers(io, socket);
          socket._trigger('new-question', {
            question,
            options,
            correctAnswer: options[0],
            timer: 30,
          });
          expect(session.currentQuestion).toBe(question);
          expect(session.isActive).toBe(true);
        }
      ),
      { numRuns: 100 }
    );
  });
});

describe('Property 9: Correct answer excluded from question-start broadcast', () => {
  // Feature: real-time-classroom-polling, Property 9: Correct answer excluded from question-start broadcast
  it('question-start payload does not contain correctAnswer', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 1 }),
        fc.array(fc.string({ minLength: 1 }), { minLength: 2, maxLength: 6 }),
        (question, options) => {
          resetSession();
          const io = createMockIo();
          const socket = createMockSocket('teacher1');
          registerHandlers(io, socket);
          socket._trigger('new-question', {
            question,
            options,
            correctAnswer: options[0],
            timer: 30,
          });
          const qs = io._emitted.find(e => e.event === 'question-start');
          expect(qs).toBeDefined();
          expect(qs.data).not.toHaveProperty('correctAnswer');
        }
      ),
      { numRuns: 100 }
    );
  });
});

describe('Property 11: New question blocked while timer is active', () => {
  // Feature: real-time-classroom-polling, Property 11: New question blocked while timer is active
  it('session.currentQuestion unchanged when isActive is true', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 1 }),
        fc.string({ minLength: 1 }),
        (originalQuestion, newQuestion) => {
          resetSession();
          session.isActive = true;
          session.currentQuestion = originalQuestion;
          const io = createMockIo();
          const socket = createMockSocket('teacher1');
          registerHandlers(io, socket);
          socket._trigger('new-question', {
            question: newQuestion,
            options: ['A', 'B'],
            correctAnswer: 'A',
            timer: 30,
          });
          expect(session.currentQuestion).toBe(originalQuestion);
        }
      ),
      { numRuns: 100 }
    );
  });
});

describe('Property 12: Late answer submissions are ignored', () => {
  // Feature: real-time-classroom-polling, Property 12: Late answer submissions are ignored
  it('session.answers unchanged when isActive is false', () => {
    // Use UUIDs-like strings to avoid prototype property name collisions
    fc.assert(
      fc.property(
        fc.uuid(),
        fc.string({ minLength: 1 }),
        (socketId, option) => {
          resetSession();
          session.isActive = false;
          const io = createMockIo();
          const socket = createMockSocket(socketId);
          registerHandlers(io, socket);
          socket._trigger('submit-answer', { socketId, option });
          expect(Object.prototype.hasOwnProperty.call(session.answers, socketId)).toBe(false);
        }
      ),
      { numRuns: 100 }
    );
  });
});

describe('Property 13: Answer submission round-trip', () => {
  // Feature: real-time-classroom-polling, Property 13: Answer submission round-trip
  it('session.answers[socketId] equals selected option after submit-answer', () => {
    fc.assert(
      fc.property(
        fc.uuid(),
        fc.string({ minLength: 1 }),
        (socketId, option) => {
          resetSession();
          session.isActive = true;
          const io = createMockIo();
          const socket = createMockSocket(socketId);
          registerHandlers(io, socket);
          socket._trigger('submit-answer', { socketId, option });
          expect(session.answers[socketId]).toBe(option);
        }
      ),
      { numRuns: 100 }
    );
  });
});

describe('Property 15: History append on new question', () => {
  // Feature: real-time-classroom-polling, Property 15: History append on new question
  it('previous question appended to history when new question is broadcast', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 1 }),
        fc.array(fc.string({ minLength: 1 }), { minLength: 2, maxLength: 6 }),
        fc.string({ minLength: 1 }),
        fc.array(fc.string({ minLength: 1 }), { minLength: 2, maxLength: 6 }),
        (q1, opts1, q2, opts2) => {
          resetSession();
          const io = createMockIo();
          const socket = createMockSocket('teacher1');
          registerHandlers(io, socket);

          // Broadcast first question
          socket._trigger('new-question', {
            question: q1,
            options: opts1,
            correctAnswer: opts1[0],
            timer: 30,
          });

          // Deactivate session to allow second question
          session.isActive = false;

          // Broadcast second question
          socket._trigger('new-question', {
            question: q2,
            options: opts2,
            correctAnswer: opts2[0],
            timer: 30,
          });

          expect(session.history).toHaveLength(1);
          expect(session.history[0].question).toBe(q1);
          expect(session.history[0].correctAnswer).toBe(opts1[0]);
        }
      ),
      { numRuns: 100 }
    );
  });
});

describe('Property 17: Kick removes student from session', () => {
  // Feature: real-time-classroom-polling, Property 17: Kick removes student from session
  it('student removed from session.students after kick-student', () => {
    fc.assert(
      fc.property(
        fc.uuid(),
        fc.string({ minLength: 1 }),
        (socketId, name) => {
          resetSession();
          session.students[socketId] = { name };
          const io = createMockIo();
          const socket = createMockSocket('teacher1');
          registerHandlers(io, socket);
          socket._trigger('kick-student', { socketId });
          expect(session.students[socketId]).toBeUndefined();
          const update = io._emitted.find(e => e.event === 'student-list-update');
          expect(update).toBeDefined();
        }
      ),
      { numRuns: 100 }
    );
  });
});
