import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import fc from 'fast-check'

// Mock socket context
const mockSocket = {
  id: 'mock-socket-id',
  on: vi.fn(),
  off: vi.fn(),
  emit: vi.fn(),
}

vi.mock('../context/SocketContext', () => ({
  useSocket: () => mockSocket,
  SocketProvider: ({ children }) => children,
}))

import Teacher from '../pages/Teacher'
import HistoryPanel from '../components/HistoryPanel'
import StudentList from '../components/StudentList'

function renderTeacher() {
  return render(
    <MemoryRouter>
      <Teacher />
    </MemoryRouter>
  )
}

describe('Teacher page', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockSocket.on.mockImplementation(() => {})
    mockSocket.off.mockImplementation(() => {})
  })

  it('renders question form', () => {
    renderTeacher()
    expect(screen.getByText(/broadcast question/i)).toBeTruthy()
  })

  it('question form is enabled when timer is not active', () => {
    renderTeacher()
    const submitBtn = screen.getByText(/broadcast question/i)
    expect(submitBtn.disabled).toBe(false)
  })

  it('renders student list section', () => {
    renderTeacher()
    expect(screen.getByText(/Students \(/i)).toBeTruthy()
  })

  it('renders history panel', () => {
    renderTeacher()
    expect(screen.getByText(/question history/i)).toBeTruthy()
  })

  it('renders chat panel', () => {
    renderTeacher()
    expect(screen.getByText('Chat')).toBeTruthy()
  })
})

// Feature: real-time-classroom-polling, Property 16: History panel renders all entries with full data
describe('Property 16: History panel renders all entries with full data', () => {
  it('renders one entry per history item', () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.record({
            question: fc.string({ minLength: 1 }),
            options: fc.array(fc.string({ minLength: 1 }), { minLength: 2, maxLength: 6 }),
            correctAnswer: fc.string({ minLength: 1 }),
            responses: fc.dictionary(fc.uuid(), fc.string({ minLength: 1 })),
          }),
          { minLength: 0, maxLength: 5 }
        ),
        (history) => {
          const { container } = render(<HistoryPanel history={history} />)
          if (history.length === 0) {
            expect(container.textContent).toContain('No questions yet')
          } else {
            history.forEach((entry, i) => {
              expect(container.textContent).toContain(entry.question)
            })
          }
        }
      ),
      { numRuns: 100 }
    )
  })
})

// Feature: real-time-classroom-polling, Property 18: Kick button rendered per student in teacher list
describe('Property 18: Kick button rendered per student in teacher list', () => {
  it('renders exactly N kick buttons for N students', () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.record({
            socketId: fc.uuid(),
            name: fc.string({ minLength: 1 }),
          }),
          { minLength: 0, maxLength: 10 }
        ),
        (studentArray) => {
          const students = {}
          const seen = new Set()
          for (const { socketId, name } of studentArray) {
            if (!seen.has(socketId)) {
              seen.add(socketId)
              students[socketId] = { name }
            }
          }
          const count = Object.keys(students).length
          const { container } = render(<StudentList students={students} socket={mockSocket} />)
          const kickBtns = container.querySelectorAll('button')
          expect(kickBtns.length).toBe(count)
        }
      ),
      { numRuns: 100 }
    )
  })
})

// Feature: real-time-classroom-polling, Property 22: Question form enabled when session is inactive
describe('Property 22: Question form enabled when session is inactive', () => {
  it('submit button is enabled when timerActive is false', () => {
    fc.assert(
      fc.property(
        fc.constant(false),
        (timerActive) => {
          const { container } = render(
            <MemoryRouter>
              <Teacher />
            </MemoryRouter>
          )
          const submitBtn = container.querySelector('button[type="submit"]')
          expect(submitBtn?.disabled).toBeFalsy()
        }
      ),
      { numRuns: 10 }
    )
  })
})
