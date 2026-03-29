export default function HistoryPanel({ history }) {
  if (!history || history.length === 0) {
    return (
      <div className="bg-white rounded-xl shadow p-4">
        <h3 className="font-semibold text-gray-700 mb-2">Question History</h3>
        <p className="text-gray-400 text-sm">No questions yet</p>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-xl shadow p-4 flex flex-col gap-4 h-full max-h-[calc(100vh-8rem)] overflow-y-auto">
      <h3 className="font-semibold text-gray-700 sticky top-0 bg-white pb-1">Question History</h3>
      {history.map((entry, i) => (
        <div key={i} className="border border-gray-200 rounded-lg p-4">
          <p className="font-semibold text-gray-800 mb-2">
            Q{i + 1}: {entry.question}
          </p>
          <ul className="flex flex-col gap-1 mb-3">
            {entry.options.map((opt, j) => (
              <li
                key={j}
                className={`text-sm px-3 py-1 rounded-lg
                  ${opt === entry.correctAnswer
                    ? 'bg-green-100 text-green-800 font-semibold'
                    : 'bg-gray-50 text-gray-700'
                  }`}
              >
                {opt === entry.correctAnswer ? '✓ ' : ''}{opt}
              </li>
            ))}
          </ul>
          {Object.keys(entry.responses || {}).length > 0 && (
            <div>
              <p className="text-xs font-medium text-gray-500 mb-1">Responses:</p>
              <ul className="flex flex-col gap-1">
                {Object.entries(entry.responses).map(([sid, answer]) => (
                  <li key={sid} className="text-xs text-gray-600">
                    <span className="font-mono text-gray-400">{sid.slice(0, 6)}…</span>: {answer}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      ))}
    </div>
  )
}
