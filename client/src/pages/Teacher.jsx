import { useState, useEffect } from 'react'
import { useSocket } from '../context/SocketContext'
import {
  NEW_QUESTION,
  STUDENT_LIST_UPDATE,
  TIMER_ENDED,
  CHAT_MESSAGE,
  KICK_STUDENT,
} from '../socket/events'
import QuestionForm from '../components/QuestionForm'
import StudentList from '../components/StudentList'
import HistoryPanel from '../components/HistoryPanel'
import ChatPanel from '../components/ChatPanel'
import CountdownTimer from '../components/CountdownTimer'

export default function Teacher() {
  const socket = useSocket()
  const [students, setStudents] = useState({})
  const [history, setHistory] = useState([])
  const [chatMessages, setChatMessages] = useState([])
  const [timerActive, setTimerActive] = useState(false)
  const [timesUp, setTimesUp] = useState(false)
  const [timerSeconds, setTimerSeconds] = useState(0)

  useEffect(() => {
    socket.on(STUDENT_LIST_UPDATE, ({ students }) => {
      setStudents(students)
    })

    socket.on(TIMER_ENDED, () => {
      setTimerActive(false)
      setTimesUp(true)
    })

    socket.on(CHAT_MESSAGE, (msg) => {
      setChatMessages(prev => [...prev, msg])
    })

    return () => {
      socket.off(STUDENT_LIST_UPDATE)
      socket.off(TIMER_ENDED)
      socket.off(CHAT_MESSAGE)
    }
  }, [])

  function handleNewQuestion(payload) {
    socket.emit(NEW_QUESTION, payload)
    setTimerActive(true)
    setTimesUp(false)
    setTimerSeconds(payload.timer)
  }

  // Local countdown mirror — purely for display
  useEffect(() => {
    if (!timerActive) return
    const interval = setInterval(() => {
      setTimerSeconds(prev => {
        if (prev <= 1) { clearInterval(interval); return 0 }
        return prev - 1
      })
    }, 1000)
    return () => clearInterval(interval)
  }, [timerActive])

  function handleSendChat(message) {
    const payload = { senderName: 'Teacher', role: 'teacher', message }
    socket.emit(CHAT_MESSAGE, payload)
  }

  function handleKickFromChat(msg) {
    // Find the student by name in the students map
    const entry = Object.entries(students).find(([, s]) => s.name === msg.senderName)
    if (entry) {
      socket.emit(KICK_STUDENT, { socketId: entry[0] })
    }
  }

  // Listen for history updates via student-list-update (history comes from server state)
  // We track history locally by listening to new-question acknowledgements
  // Actually, history is maintained server-side; we need to receive it somehow.
  // Per design, Teacher page tracks history from question-start events.
  // We'll maintain a local history by tracking questions we broadcast.
  const [localHistory, setLocalHistory] = useState([])
  const [pendingQuestion, setPendingQuestion] = useState(null)

  useEffect(() => {
    // When a new question is broadcast, save the previous one to local history
    // This mirrors server behavior
  }, [])

  function handleNewQuestionWithHistory(payload) {
    if (pendingQuestion) {
      setLocalHistory(prev => [...prev, {
        question: pendingQuestion.question,
        options: pendingQuestion.options,
        correctAnswer: pendingQuestion.correctAnswer,
        responses: {},
      }])
    }
    setPendingQuestion(payload)
    handleNewQuestion(payload)
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 to-blue-100 p-4">
      <div className="max-w-6xl mx-auto">
        <div className="bg-white rounded-2xl shadow px-6 py-4 mb-4 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">Teacher Dashboard</h1>
            <p className="text-gray-500 text-sm">{Object.keys(students).length} student(s) connected</p>
          </div>
          {timerActive && (
            <div className="flex items-center gap-2 bg-indigo-50 text-indigo-700 px-4 py-2 rounded-xl font-semibold text-sm">
              <span>⏱ Question active</span>
              <CountdownTimer seconds={timerSeconds} />
            </div>
          )}
          {timesUp && !timerActive && (
            <div className="bg-amber-100 text-amber-700 px-4 py-2 rounded-xl font-semibold text-sm">
              ⏰ Time's up!
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Left column — form + student list */}
          <div className="flex flex-col gap-4">
            <QuestionForm
              onSubmit={handleNewQuestionWithHistory}
              timerActive={timerActive}
            />
            <StudentList students={students} socket={socket} />
          </div>

          {/* Middle column — history */}
          <div className="flex flex-col gap-4">
            <HistoryPanel history={localHistory} />
          </div>

          {/* Right column — chat */}
          <div className="flex flex-col gap-4">
            <ChatPanel
              messages={chatMessages}
              onSend={handleSendChat}
              role="teacher"
              onKick={handleKickFromChat}
            />
          </div>
        </div>
      </div>
    </div>
  )
}
