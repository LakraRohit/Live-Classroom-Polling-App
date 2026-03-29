import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { validateStudentName } from '../utils/validation'

export default function Landing() {
  const navigate = useNavigate()
  const [showNameInput, setShowNameInput] = useState(false)
  const [name, setName] = useState('')
  const [error, setError] = useState('')

  function handleTeacherClick() {
    navigate('/teacher')
  }

  function handleStudentClick() {
    setShowNameInput(true)
    setError('')
  }

  function handleJoin(e) {
    e.preventDefault()
    const result = validateStudentName(name)
    if (!result.valid) {
      setError(result.error)
      return
    }
    navigate('/student', { state: { name: name.trim() } })
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl p-10 w-full max-w-md text-center">
        <h1 className="text-3xl font-bold text-gray-800 mb-2">Classroom Polling</h1>
        <p className="text-gray-500 mb-8">Choose your role to get started</p>

        {!showNameInput ? (
          <div className="flex flex-col gap-4">
            <button
              onClick={handleTeacherClick}
              className="w-full py-4 bg-indigo-600 hover:bg-indigo-700 text-white text-lg font-semibold rounded-xl transition-colors"
            >
              I'm a Teacher
            </button>
            <button
              onClick={handleStudentClick}
              className="w-full py-4 bg-emerald-500 hover:bg-emerald-600 text-white text-lg font-semibold rounded-xl transition-colors"
            >
              I'm a Student
            </button>
          </div>
        ) : (
          <form onSubmit={handleJoin} className="flex flex-col gap-4">
            <p className="text-gray-600 font-medium">Enter your name to join</p>
            <input
              type="text"
              value={name}
              onChange={(e) => { setName(e.target.value); setError('') }}
              placeholder="Your name"
              className="w-full border border-gray-300 rounded-xl px-4 py-3 text-gray-800 focus:outline-none focus:ring-2 focus:ring-indigo-400"
              autoFocus
            />
            {error && (
              <p className="text-red-500 text-sm">{error}</p>
            )}
            <button
              type="submit"
              className="w-full py-3 bg-emerald-500 hover:bg-emerald-600 text-white font-semibold rounded-xl transition-colors"
            >
              Join Session
            </button>
            <button
              type="button"
              onClick={() => { setShowNameInput(false); setError(''); setName('') }}
              className="text-gray-400 hover:text-gray-600 text-sm"
            >
              Back
            </button>
          </form>
        )}
      </div>
    </div>
  )
}
