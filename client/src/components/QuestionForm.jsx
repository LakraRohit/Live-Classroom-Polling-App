import { useState } from 'react'
import { validateQuestion } from '../utils/validation'

const TIMER_OPTIONS = [30, 60]

export default function QuestionForm({ onSubmit, timerActive }) {
  const [prompt, setPrompt] = useState('')
  const [options, setOptions] = useState(['', ''])
  const [correctAnswer, setCorrectAnswer] = useState('')
  const [timer, setTimer] = useState(30)
  const [error, setError] = useState('')

  function handleOptionChange(index, value) {
    const updated = [...options]
    updated[index] = value
    setOptions(updated)
    // If the correct answer was this option, clear it
    if (correctAnswer === options[index]) setCorrectAnswer('')
  }

  function addOption() {
    if (options.length < 6) setOptions([...options, ''])
  }

  function removeOption(index) {
    if (options.length <= 2) return
    const updated = options.filter((_, i) => i !== index)
    if (correctAnswer === options[index]) setCorrectAnswer('')
    setOptions(updated)
  }

  function handleSubmit(e) {
    e.preventDefault()
    const filledOptions = options.filter(o => o.trim().length > 0)
    const result = validateQuestion({ prompt, options: filledOptions, correctAnswer })
    if (!result.valid) {
      setError(result.error)
      return
    }
    setError('')
    onSubmit({ question: prompt.trim(), options: filledOptions, correctAnswer, timer })
    // Reset form
    setPrompt('')
    setOptions(['', ''])
    setCorrectAnswer('')
    setTimer(30)
  }

  const disabled = timerActive

  return (
    <form onSubmit={handleSubmit} className="bg-white rounded-xl shadow p-6 flex flex-col gap-4">
      <h2 className="text-xl font-bold text-gray-800">New Question</h2>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Question Prompt</label>
        <input
          type="text"
          value={prompt}
          onChange={e => setPrompt(e.target.value)}
          disabled={disabled}
          placeholder="Enter your question..."
          className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-400 disabled:bg-gray-100 disabled:cursor-not-allowed"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">Answer Options</label>
        {options.map((opt, i) => (
          <div key={i} className="flex items-center gap-2 mb-2">
            <input
              type="radio"
              name="correctAnswer"
              value={opt}
              checked={correctAnswer === opt && opt.trim().length > 0}
              onChange={() => setCorrectAnswer(opt)}
              disabled={disabled || opt.trim().length === 0}
              title="Mark as correct answer"
              className="accent-indigo-600"
            />
            <input
              type="text"
              value={opt}
              onChange={e => handleOptionChange(i, e.target.value)}
              disabled={disabled}
              placeholder={`Option ${i + 1}`}
              className="flex-1 border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-400 disabled:bg-gray-100 disabled:cursor-not-allowed"
            />
            {options.length > 2 && (
              <button
                type="button"
                onClick={() => removeOption(i)}
                disabled={disabled}
                className="text-red-400 hover:text-red-600 font-bold text-lg disabled:opacity-40"
              >
                ×
              </button>
            )}
          </div>
        ))}
        {options.length < 6 && (
          <button
            type="button"
            onClick={addOption}
            disabled={disabled}
            className="text-indigo-600 hover:text-indigo-800 text-sm font-medium disabled:opacity-40"
          >
            + Add Option
          </button>
        )}
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Timer Duration</label>
        <select
          value={timer}
          onChange={e => setTimer(Number(e.target.value))}
          disabled={disabled}
          className="border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-400 disabled:bg-gray-100 disabled:cursor-not-allowed"
        >
          {TIMER_OPTIONS.map(t => (
            <option key={t} value={t}>{t} seconds</option>
          ))}
        </select>
      </div>

      {error && <p className="text-red-500 text-sm">{error}</p>}

      <button
        type="submit"
        disabled={disabled}
        className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed"
      >
        {disabled ? 'Question Active...' : 'Broadcast Question'}
      </button>
    </form>
  )
}
