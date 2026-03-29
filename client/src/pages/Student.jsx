import { useState, useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useSocket } from '../context/SocketContext'
import {
  JOIN_SESSION,
  QUESTION_START,
  TIMER_ENDED,
  STUDENT_LIST_UPDATE,
  KICKED,
  CHAT_MESSAGE,
  SUBMIT_ANSWER,
} from '../socket/events'
import CountdownTimer from '../components/CountdownTimer'
import AnswerOptions from '../components/AnswerOptions'
import ChatPanel from '../components/ChatPanel'

export default function Student() {
  const socket = useSocket()
  const location = useLocation()
  const navigate = useNavigate()
  const name = location.state?.name || 'Anonymous'

  const [joined, setJoined] = useState(false)
  const [currentQuestion, setCurrentQuestion] = useState(null)
  const [options, setOptions] = useState([])
  const [timerSeconds, setTimerSeconds] = useState(0)
  const [timerActive, setTimerActive] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [chatMessages, setChatMessages] = useState([])
  const [kicked, setKicked] = useState(false)

  useEffect(() => {
    // Emit join-session on mount
    socket.emit(JOIN_SESSION, { name })
    setJoined(true)

    socket.on(QUESTION_START, ({ question, options, timer }) => {
      setCurrentQuestion(question)
      setOptions(options)
      setTimerSeconds(timer)
      setTimerActive(true)
      setSubmitted(false)
    })

    socket.on(TIMER_ENDED, () => {
      setTimerActive(false)
    })

    socket.on(STUDENT_LIST_UPDATE, () => {
      // Could update local student count if needed
    })

    socket.on(KICKED, () => {
      setKicked(true)
      // replace: true removes /student from history so back button can't return here
      setTimeout(() => navigate('/', { replace: true }), 3000)
    })

    socket.on(CHAT_MESSAGE, (msg) => {
      setChatMessages(prev => [...prev, msg])
    })

    return () => {
      socket.off(QUESTION_START)
      socket.off(TIMER_ENDED)
      socket.off(STUDENT_LIST_UPDATE)
      socket.off(KICKED)
      socket.off(CHAT_MESSAGE)
    }
  }, [])

  // Local countdown
  useEffect(() => {
    if (!timerActive) return
    const interval = setInterval(() => {
      setTimerSeconds(prev => {
        if (prev <= 1) {
          clearInterval(interval)
          return 0
        }
        return prev - 1
      })
    }, 1000)
    return () => clearInterval(interval)
  }, [timerActive, currentQuestion])

  function handleAnswer(option) {
    if (submitted || !timerActive) return
    socket.emit(SUBMIT_ANSWER, { socketId: socket.id, option })
    setSubmitted(true)
  }

  function handleSendChat(message) {
    const payload = { senderName: name, role: 'student', message }
    socket.emit(CHAT_MESSAGE, payload)
  }

  if (kicked) {
    return (
      <div className="min-h-screen bg-red-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-xl p-10 text-center max-w-md">
          <div className="text-5xl mb-4">🚫</div>
          <h2 className="text-2xl font-bold text-red-600 mb-2">Removed from Session</h2>
          <p className="text-gray-600">You have been removed from the session</p>
          <p className="text-gray-400 text-sm mt-2">Redirecting to home...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 to-teal-100 p-4">
      <div className="max-w-5xl mx-auto flex flex-col gap-4">
        <div className="bg-white rounded-2xl shadow px-6 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-gray-800">Student View</h1>
            <p className="text-gray-500 text-sm">Joined as <span className="font-semibold text-emerald-600">{name}</span></p>
          </div>
          <div className={`w-3 h-3 rounded-full ${joined ? 'bg-green-400' : 'bg-gray-300'}`} title="Connection status" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
          {/* Left — question / waiting */}
          {currentQuestion ? (
            <div className="bg-white rounded-2xl shadow p-6 flex flex-col gap-6">
              <div className="flex items-center justify-between w-full">
                <h2 className="text-lg font-bold text-gray-800 flex-1 mr-4">{currentQuestion}</h2>
                <CountdownTimer seconds={timerSeconds} />
              </div>

              {submitted ? (
                <div className="w-full text-center py-4 bg-emerald-50 rounded-xl">
                  <p className="text-emerald-700 font-semibold">Answer submitted!</p>
                  {!timerActive && (
                    <p className="text-gray-500 text-sm mt-1">Waiting for next question...</p>
                  )}
                </div>
              ) : (
                <AnswerOptions
                  options={options}
                  submitted={submitted}
                  timerActive={timerActive}
                  onSubmit={handleAnswer}
                />
              )}

              {!timerActive && !submitted && (
                <p className="text-gray-500 text-sm text-center">Time's up! Waiting for next question...</p>
              )}
            </div>
          ) : (
            <div className="bg-white rounded-2xl shadow p-10 text-center">
              <div className="text-4xl mb-3">⏳</div>
              <p className="text-gray-600 font-medium">Waiting for next question...</p>
            </div>
          )}

          {/* Right — chat */}
          <ChatPanel
            messages={chatMessages}
            onSend={handleSendChat}
            role="student"
          />
        </div>
      </div>
    </div>
  )
}
