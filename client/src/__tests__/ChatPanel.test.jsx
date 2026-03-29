import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import ChatPanel from '../components/ChatPanel'

const teacherMessages = [
  { senderName: 'Teacher', role: 'teacher', message: 'Hello class' },
  { senderName: 'Alice', role: 'student', message: 'Hi!' },
]

describe('ChatPanel', () => {
  it('renders role badge for teacher message', () => {
    render(<ChatPanel messages={teacherMessages} onSend={vi.fn()} role="student" />)
    const badges = screen.getAllByText('teacher')
    expect(badges.length).toBeGreaterThan(0)
  })

  it('renders role badge for student message', () => {
    render(<ChatPanel messages={teacherMessages} onSend={vi.fn()} role="student" />)
    const badges = screen.getAllByText('student')
    expect(badges.length).toBeGreaterThan(0)
  })

  it('kick button present in Teacher view for student messages', () => {
    const onKick = vi.fn()
    render(<ChatPanel messages={teacherMessages} onSend={vi.fn()} role="teacher" onKick={onKick} />)
    const kickBtns = screen.getAllByText('Kick')
    // Only student messages get kick button
    expect(kickBtns.length).toBe(1)
  })

  it('kick button absent in Student view', () => {
    render(<ChatPanel messages={teacherMessages} onSend={vi.fn()} role="student" />)
    expect(screen.queryByText('Kick')).toBeNull()
  })

  it('empty message is blocked — onSend not called', () => {
    const onSend = vi.fn()
    render(<ChatPanel messages={[]} onSend={onSend} role="student" />)
    fireEvent.click(screen.getByText('Send'))
    expect(onSend).not.toHaveBeenCalled()
  })

  it('non-empty message calls onSend', () => {
    const onSend = vi.fn()
    render(<ChatPanel messages={[]} onSend={onSend} role="student" />)
    const input = screen.getByPlaceholderText(/type a message/i)
    fireEvent.change(input, { target: { value: 'Hello' } })
    fireEvent.click(screen.getByText('Send'))
    expect(onSend).toHaveBeenCalledWith('Hello')
  })
})
