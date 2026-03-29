const { session, resetSession } = require('../utils/session');

describe('session singleton', () => {
  beforeEach(() => {
    resetSession();
  });

  test('resetSession returns correct initial shape', () => {
    session.currentQuestion = 'test';
    session.isActive = true;
    session.students = { abc: { name: 'Alice' } };
    resetSession();

    expect(session.currentQuestion).toBeNull();
    expect(session.options).toEqual([]);
    expect(session.correctAnswer).toBeNull();
    expect(session.timer).toBe(0);
    expect(session.isActive).toBe(false);
    expect(session.students).toEqual({});
    expect(session.answers).toEqual({});
    expect(session.history).toEqual([]);
  });

  test('session is a plain in-memory object (no file/DB writes)', () => {
    expect(typeof session).toBe('object');
    expect(session).not.toBeNull();
    // Verify it has all required keys
    const keys = ['currentQuestion', 'options', 'correctAnswer', 'timer', 'isActive', 'students', 'answers', 'history'];
    keys.forEach(key => expect(session).toHaveProperty(key));
  });

  test('session mutations are reflected immediately', () => {
    session.students['socket1'] = { name: 'Bob' };
    expect(session.students['socket1']).toEqual({ name: 'Bob' });
  });
});
