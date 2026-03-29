import { KICK_STUDENT } from '../socket/events'

export default function StudentList({ students, socket }) {
  const entries = Object.entries(students || {})

  function handleKick(socketId) {
    socket.emit(KICK_STUDENT, { socketId })
  }

  return (
    <div className="bg-white rounded-xl shadow p-4">
      <h3 className="font-semibold text-gray-700 mb-3">
        Students ({entries.length})
      </h3>
      {entries.length === 0 ? (
        <p className="text-gray-400 text-sm">No students connected</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {entries.map(([socketId, { name }]) => (
            <li key={socketId} className="flex items-center justify-between bg-gray-50 rounded-lg px-3 py-2">
              <span className="text-gray-800 font-medium">{name}</span>
              <button
                onClick={() => handleKick(socketId)}
                className="text-xs text-red-400 hover:text-red-600 font-medium"
              >
                Kick
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
