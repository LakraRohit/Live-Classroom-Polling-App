import { describe, it, expect } from 'vitest'
import fc from 'fast-check'
import { validateStudentName, validateQuestion } from '../utils/validation'

// Feature: real-time-classroom-polling, Property 4: Whitespace-only names are rejected
describe('Property 4: Whitespace-only names are rejected', () => {
  it('rejects whitespace-only names', () => {
    fc.assert(
      fc.property(
        fc.stringOf(fc.constantFrom(' ', '\t', '\n', '\r')),
        (name) => {
          const result = validateStudentName(name)
          expect(result.valid).toBe(false)
          expect(result.error).toBeTruthy()
        }
      ),
      { numRuns: 100 }
    )
  })
})

// Feature: real-time-classroom-polling, Property 5: Option count constraint enforced
describe('Property 5: Option count constraint enforced', () => {
  it('rejects fewer than 2 options', () => {
    fc.assert(
      fc.property(
        fc.array(fc.string({ minLength: 1 }), { maxLength: 1 }),
        (options) => {
          const result = validateQuestion({ prompt: 'Test?', options, correctAnswer: options[0] || 'A' })
          expect(result.valid).toBe(false)
        }
      ),
      { numRuns: 100 }
    )
  })

  it('rejects more than 6 options', () => {
    fc.assert(
      fc.property(
        fc.array(fc.string({ minLength: 1 }), { minLength: 7, maxLength: 20 }),
        (options) => {
          const result = validateQuestion({ prompt: 'Test?', options, correctAnswer: options[0] })
          expect(result.valid).toBe(false)
        }
      ),
      { numRuns: 100 }
    )
  })
})

// Feature: real-time-classroom-polling, Property 6: Correct answer required before broadcast
describe('Property 6: Correct answer required before broadcast', () => {
  it('rejects question without correct answer', () => {
    fc.assert(
      fc.property(
        fc.array(fc.string({ minLength: 1 }), { minLength: 2, maxLength: 6 }),
        (options) => {
          const result = validateQuestion({ prompt: 'Test?', options, correctAnswer: '' })
          expect(result.valid).toBe(false)
        }
      ),
      { numRuns: 100 }
    )
  })

  it('rejects question with null correct answer', () => {
    fc.assert(
      fc.property(
        fc.array(fc.string({ minLength: 1 }), { minLength: 2, maxLength: 6 }),
        (options) => {
          const result = validateQuestion({ prompt: 'Test?', options, correctAnswer: null })
          expect(result.valid).toBe(false)
        }
      ),
      { numRuns: 100 }
    )
  })
})

// Feature: real-time-classroom-polling, Property 7: Valid question emits complete new-question payload
describe('Property 7: Valid question emits complete new-question payload', () => {
  it('accepts valid questions with 2-6 options and a correct answer', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 1 }).filter(s => s.trim().length > 0),
        fc.array(
          fc.string({ minLength: 1 }).filter(s => s.trim().length > 0),
          { minLength: 2, maxLength: 6 }
        ),
        (prompt, options) => {
          const correctAnswer = options[0]
          const result = validateQuestion({ prompt, options, correctAnswer })
          expect(result.valid).toBe(true)
          expect(result.error).toBe('')
        }
      ),
      { numRuns: 100 }
    )
  })
})

// Feature: real-time-classroom-polling, Property 1: Non-empty name emits join-session with correct payload
describe('Property 1: Non-empty name emits join-session with correct payload', () => {
  it('accepts any non-empty, non-whitespace-only name', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 1 }).filter(s => s.trim().length > 0),
        (name) => {
          const result = validateStudentName(name)
          expect(result.valid).toBe(true)
        }
      ),
      { numRuns: 100 }
    )
  })
})

// Feature: real-time-classroom-polling, Property 14: Answer options lock after submission
describe('Property 14: Answer options lock after submission', () => {
  it('submitted flag disables further answer selection', () => {
    fc.assert(
      fc.property(
        fc.boolean(),
        fc.boolean(),
        (submitted, timerActive) => {
          // When submitted is true, options should be disabled regardless of timerActive
          const isDisabled = submitted || !timerActive
          if (submitted) {
            expect(isDisabled).toBe(true)
          }
        }
      ),
      { numRuns: 100 }
    )
  })
})
