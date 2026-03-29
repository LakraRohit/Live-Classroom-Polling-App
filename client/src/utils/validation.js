/**
 * Validates a student name.
 * @param {string} name
 * @returns {{ valid: boolean, error: string }}
 */
export function validateStudentName(name) {
  if (!name || name.trim().length === 0) {
    return { valid: false, error: 'Please enter a valid name' };
  }
  return { valid: true, error: '' };
}

/**
 * Validates a question payload before emitting new-question.
 * @param {{ prompt: string, options: string[], correctAnswer: string }} param
 * @returns {{ valid: boolean, error: string }}
 */
export function validateQuestion({ prompt, options, correctAnswer }) {
  if (!prompt || prompt.trim().length === 0) {
    return { valid: false, error: 'Please enter a question' };
  }
  if (!options || options.length < 2) {
    return { valid: false, error: 'Add at least 2 answer options' };
  }
  if (options.length > 6) {
    return { valid: false, error: 'Maximum 6 options allowed' };
  }
  if (!correctAnswer) {
    return { valid: false, error: 'Please select the correct answer' };
  }
  return { valid: true, error: '' };
}
