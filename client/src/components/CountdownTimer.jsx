export default function CountdownTimer({ seconds }) {
  const display = Math.max(0, seconds)
  const isUrgent = display <= 10

  return (
    <div className={`flex items-center justify-center w-20 h-20 rounded-full border-4 font-bold text-2xl
      ${isUrgent ? 'border-red-500 text-red-600' : 'border-indigo-500 text-indigo-700'}`}>
      {display}
    </div>
  )
}
