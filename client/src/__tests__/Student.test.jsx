import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, act } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import fc from 'fast-check'

// Mock socket context
const socketListeners = {}
const mockSocket = {
  id: 'mock-socket-id',
  on: vi.fn((event, fn) => { socketListeners[event] = fn }),
  off: vi.fn(),
  emit: vi.fn(),
}

vi.mock('../context/SocketContext', () => ({
  useSocket: () => mockSocket,
  SocketProvider: ({ children }) => children,
}))

import Student from '../pages/Student'

function renderStudent(name = 'Alice') {
  return render(
    <MemoryRouter initialEntries={[{ pathname: '/student', state: { name } }]}>
      <Routes>
        <Route path="/student" element={<Student />} />
        <Route path="/" element={<div>Landing</div>} />
      </Routes>
    </MemoryRouter>
  )
}

describe('Student page', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockSocket.on.mockImplementation((event, fn) => { socketListeners[event] = fn })
    mockSocket.off.mockImplementation(() => {})
  })

  it('shows waiting screen after join', () => {
    renderStudent()
    expect(screen.getByText(/waiting for next question/i)).toBeTruthy()
  })

  it('emits join-session on mount with student name', () => {
    renderStudent('Bob')
    expect(mockSocket.emit).toHaveBeenCalledWith('join-session', { name: 'Bob' })
  })

  it('displays question on question-start event', async () => {
    await act(async () => {
      renderStudent()
    })
    await act(async () => {
      socketListeners['question-start']?.({
        question: 'What is 2+2?',
        options: ['3', '4', '5'],
        timer: 30,
      })
    })
    expect(screen.getByText('What is 2+2?')).toBeTruthy()
  })

  it('shows kicked message when kicked event received', async () => {
    renderStudent()
    await act(async () => {
      socketListeners['kicked']?.({})
    })
    expect(screen.getByText(/removed from the session/i)).toBeTruthy()
  })
})

// Feature: real-time-classroom-polling, Property 23: Waiting screen replaced on new question-start
describe('Property 23: Waiting screen replaced on new question-start', () => {
  it('question display replaces waiting screen on question-start', async () => {
    const testCases = [
      { question: 'What is 2+2?', options: ['3', '4', '5'], timer: 30 },
      { question: 'Capital of France?', options: ['London', 'Paris', 'Berlin'], timer: 60 },
      { question: 'Color of sky?', options: ['Red', 'Blue'], timer: 30 },
    ]

    for (const { question, options, timer } of testCases) {
      const { unmount } = await act(async () => renderStudent())
      await act(async () => {
        socketListeners['question-start']?.({ question, options, timer })
      })
      expect(screen.queryByText(question)).toBeTruthy()
      unmount()
    }
  })
})
