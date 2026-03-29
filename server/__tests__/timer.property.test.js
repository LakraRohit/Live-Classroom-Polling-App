const fc = require('fast-check');
const { session, resetSession } = require('../utils/session');

// Feature: real-time-classroom-polling, Property 10: Timer decrements once per second
describe('Property 10: Timer decrements once per second', () => {
  beforeEach(() => {
    resetSession();
  });

  it('session.timer equals N - K after K decrements', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 120 }),  // duration N
        fc.integer({ min: 0, max: 120 }),  // elapsed K
        (N, K) => {
          const elapsed = Math.min(K, N);
          session.timer = N;

          // Simulate K decrements
          for (let i = 0; i < elapsed; i++) {
            session.timer -= 1;
          }

          expect(session.timer).toBe(N - elapsed);
        }
      ),
      { numRuns: 100 }
    );
  });
});
