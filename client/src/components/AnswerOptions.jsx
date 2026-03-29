export default function AnswerOptions({ options, submitted, timerActive, onSubmit }) {
  const isDisabled = submitted || !timerActive

  return (
    <div className="flex flex-col gap-3 w-full">
      {options.map((option, i) => (
        <button
          key={i}
          onClick={() => !isDisabled && onSubmit(option)}
          disabled={isDisabled}
          className={`w-full py-3 px-5 rounded-xl border-2 text-left font-medium transition-colors
            ${isDisabled
              ? 'border-gray-200 bg-gray-100 text-gray-400 cursor-not-allowed'
              : 'border-indigo-300 bg-white hover:bg-indigo-50 hover:border-indigo-500 text-gray-800 cursor-pointer'
            }`}
        >
          {option}
        </button>
      ))}
    </div>
  )
}
