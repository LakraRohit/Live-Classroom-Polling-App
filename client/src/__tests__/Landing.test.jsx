import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import Landing from '../pages/Landing'

// Mock useNavigate
const mockNavigate = vi.fn()
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom')
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  }
})

function renderLanding() {
  return render(
    <MemoryRouter>
      <Landing />
    </MemoryRouter>
  )
}

describe('Landing page', () => {
  it('renders two role buttons', () => {
    renderLanding()
    expect(screen.getByText(/teacher/i)).toBeTruthy()
    expect(screen.getByText(/student/i)).toBeTruthy()
  })

  it('Teacher button navigates to /teacher', () => {
    renderLanding()
    fireEvent.click(screen.getByText(/teacher/i))
    expect(mockNavigate).toHaveBeenCalledWith('/teacher')
  })

  it('Student button reveals name input', () => {
    renderLanding()
    fireEvent.click(screen.getByText(/student/i))
    expect(screen.getByPlaceholderText(/your name/i)).toBeTruthy()
  })

  it('empty name shows error and does not navigate', () => {
    renderLanding()
    fireEvent.click(screen.getByText(/student/i))
    const joinBtn = screen.getByText(/join session/i)
    fireEvent.click(joinBtn)
    expect(screen.getByText(/please enter a valid name/i)).toBeTruthy()
    expect(mockNavigate).not.toHaveBeenCalledWith('/student', expect.anything())
  })

  it('whitespace-only name shows error and does not navigate', () => {
    renderLanding()
    fireEvent.click(screen.getByText(/student/i))
    const input = screen.getByPlaceholderText(/your name/i)
    fireEvent.change(input, { target: { value: '   ' } })
    fireEvent.click(screen.getByText(/join session/i))
    expect(screen.getByText(/please enter a valid name/i)).toBeTruthy()
  })

  it('valid name navigates to /student with state', () => {
    renderLanding()
    fireEvent.click(screen.getByText(/student/i))
    const input = screen.getByPlaceholderText(/your name/i)
    fireEvent.change(input, { target: { value: 'Alice' } })
    fireEvent.click(screen.getByText(/join session/i))
    expect(mockNavigate).toHaveBeenCalledWith('/student', { state: { name: 'Alice' } })
  })
})
