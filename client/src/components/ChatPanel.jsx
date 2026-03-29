import { useState, useRef, useEffect } from 'react'

export default function ChatPanel({ messages, onSend, role, onKick }) {
  const [input, setInput] = useState('')
  const bottomRef = useRef(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  function handleSend(e) {
    e.preventDefault()
    if (!input.trim()) return
    onSend(input.trim())
    setInput('')
  }

  return (
    <div className="bg-white rounded-xl shadow flex flex-col h-full max-h-[calc(100vh-8rem)]">
      <div className="px-4 py-3 border-b border-gray-100">
        <h3 className="font-semibold text-gray-700">Chat</h3>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-3 flex flex-col gap-2">
        {messages.length === 0 && (
          <p className="text-gray-400 text-sm text-center mt-4">No messages yet</p>
        )}
        {messages.map((msg, i) => (
          <div key={i} className="flex items-start gap-2">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-semibold text-gray-800 text-sm">{msg.senderName}</span>
                <span className={`text-xs px-2 py-0.5 rounded-full font-medium
                  ${msg.role === 'teacher'
                    ? 'bg-indigo-100 text-indigo-700'
                    : 'bg-emerald-100 text-emerald-700'
                  }`}>
                  {msg.role}
                </span>
              </div>
              <p className="text-gray-700 text-sm break-words">{msg.message}</p>
            </div>
            {role === 'teacher' && onKick && msg.role === 'student' && (
              <button
                onClick={() => onKick(msg)}
                className="text-xs text-red-400 hover:text-red-600 shrink-0 mt-1"
                title="Kick this student"
              >
                Kick
              </button>
            )}
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      <form onSubmit={handleSend} className="px-4 py-3 border-t border-gray-100 flex gap-2">
        <input
          type="text"
          value={input}
          onChange={e => setInput(e.target.value)}
          placeholder="Type a message..."
          className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
        />
        <button
          type="submit"
          className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium rounded-lg transition-colors"
        >
          Send
        </button>
      </form>
    </div>
  )
}
