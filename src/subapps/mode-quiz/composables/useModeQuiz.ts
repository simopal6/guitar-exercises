import { computed, onUnmounted, ref, watch } from 'vue'
import {
  CHOICE_COUNT,
  generateModeQuestion,
  isCorrectTap,
  positionKey,
  quizShape,
  type ModeQuizQuestion,
  type QuizPosition,
} from '../modeQuestion'
import { getBestScore, recordScore } from '../bestScore'
import {
  getSelectedDegrees,
  getShapeSelection,
  resetSelectedDegrees,
  setSelectedDegrees as setSelectedDegreesStore,
  setShapeSelection as setShapeSelectionStore,
  type ShapeSelection,
} from '../selectionStore'

export const DURATIONS = [
  { seconds: 60, label: '1 minuto' },
  { seconds: 180, label: '3 minuti' },
] as const

const CORRECT_ADVANCE_DELAY_MS = 1000
const INCORRECT_ADVANCE_DELAY_MS = 2500
const TIMER_TICK_MS = 250

export type SessionPhase = 'setup' | 'running' | 'finished'

const SHAPES = { e: quizShape('e'), a: quizShape('a') }

/**
 * Same session mechanics as the interval trainer (timed, no penalty,
 * auto-advance, best score per combination); only the questions differ —
 * and "mode-to-position" is answered by tapping the diagram, not a choice.
 */
export function useModeQuiz(rng: () => number = Math.random) {
  const durationSeconds = ref<number>(DURATIONS[0].seconds)
  const shapeSelection = ref<ShapeSelection>(getShapeSelection())
  const selectedDegrees = ref<number[]>(getSelectedDegrees())

  const activeShapes = computed(() =>
    shapeSelection.value === 'both' ? [SHAPES.e, SHAPES.a] : [SHAPES[shapeSelection.value]],
  )
  // Fewer than 4 modes can't fill position-to-mode's 4 different answers.
  const canStart = computed(() => selectedDegrees.value.length >= CHOICE_COUNT)

  const phase = ref<SessionPhase>('setup')
  const remainingSeconds = ref(durationSeconds.value)
  const score = ref(0)
  const isNewBest = ref(false)

  // Plain ref, refreshed explicitly: a computed over getBestScore() can't
  // notice that recordScore() wrote to localStorage.
  const bestScore = ref(0)
  function refreshBestScore() {
    bestScore.value = getBestScore({ durationSeconds: durationSeconds.value, shapes: shapeSelection.value })
  }
  watch([durationSeconds, shapeSelection], refreshBestScore, { immediate: true })

  const currentQuestion = ref<ModeQuizQuestion | null>(null)
  const answered = ref(false)
  /** position-to-mode: the choice tapped. */
  const selectedIndex = ref<number | null>(null)
  /** mode-to-position: the dot tapped. */
  const tappedKey = ref<string | null>(null)

  /** mode-to-position feedback: every root green, the tapped dot red if it wasn't one. */
  const positionStates = computed<Record<string, 'correct' | 'incorrect'>>(() => {
    const question = currentQuestion.value
    if (!question || question.direction !== 'mode-to-position' || !answered.value) return {}
    const states: Record<string, 'correct' | 'incorrect'> = {}
    for (const key of question.targets) states[key] = 'correct'
    if (tappedKey.value && !question.targets.includes(tappedKey.value)) states[tappedKey.value] = 'incorrect'
    return states
  })

  let sessionTimer: ReturnType<typeof setInterval> | null = null
  let autoAdvanceTimer: ReturnType<typeof setTimeout> | null = null
  let endAt = 0

  function clearTimers() {
    if (sessionTimer !== null) {
      clearInterval(sessionTimer)
      sessionTimer = null
    }
    if (autoAdvanceTimer !== null) {
      clearTimeout(autoAdvanceTimer)
      autoAdvanceTimer = null
    }
  }

  function loadNextQuestion() {
    currentQuestion.value = generateModeQuestion(activeShapes.value, selectedDegrees.value, rng)
    answered.value = false
    selectedIndex.value = null
    tappedKey.value = null
  }

  function tick() {
    // Re-derived from Date.now(), so a throttled background tab never drifts.
    remainingSeconds.value = Math.max(0, Math.ceil((endAt - Date.now()) / 1000))
    if (endAt - Date.now() <= 0) finish()
  }

  function start() {
    if (!canStart.value) return
    clearTimers()
    score.value = 0
    isNewBest.value = false
    phase.value = 'running'
    remainingSeconds.value = durationSeconds.value
    endAt = Date.now() + durationSeconds.value * 1000
    loadNextQuestion()
    sessionTimer = setInterval(tick, TIMER_TICK_MS)
  }

  function finish() {
    if (phase.value !== 'running') return
    clearTimers()
    phase.value = 'finished'
    const result = recordScore({ durationSeconds: durationSeconds.value, shapes: shapeSelection.value }, score.value)
    bestScore.value = result.best
    isNewBest.value = result.isNewBest
  }

  function settle(correct: boolean) {
    answered.value = true
    if (correct) score.value += 1
    autoAdvanceTimer = setTimeout(
      () => {
        if (phase.value === 'running') loadNextQuestion()
      },
      correct ? CORRECT_ADVANCE_DELAY_MS : INCORRECT_ADVANCE_DELAY_MS,
    )
  }

  function answerChoice(choiceIndex: number) {
    const question = currentQuestion.value
    if (phase.value !== 'running' || answered.value || question?.direction !== 'position-to-mode') return
    selectedIndex.value = choiceIndex
    settle(choiceIndex === question.correctIndex)
  }

  function tapPosition(position: QuizPosition) {
    const question = currentQuestion.value
    if (phase.value !== 'running' || answered.value || question?.direction !== 'mode-to-position') return
    tappedKey.value = positionKey(position)
    settle(isCorrectTap(question, position))
  }

  function reset() {
    clearTimers()
    phase.value = 'setup'
    currentQuestion.value = null
  }

  function setDuration(seconds: number) {
    if (phase.value !== 'setup') return
    durationSeconds.value = seconds
    remainingSeconds.value = seconds
  }

  function setShapeSelection(selection: ShapeSelection) {
    if (phase.value !== 'setup') return
    shapeSelection.value = selection
    setShapeSelectionStore(selection)
  }

  function toggleDegree(degree: number) {
    if (phase.value !== 'setup') return
    const next = selectedDegrees.value.includes(degree)
      ? selectedDegrees.value.filter((d) => d !== degree)
      : [...selectedDegrees.value, degree].sort((a, b) => a - b)
    selectedDegrees.value = next
    setSelectedDegreesStore(next)
  }

  function resetDegrees() {
    if (phase.value !== 'setup') return
    resetSelectedDegrees()
    selectedDegrees.value = getSelectedDegrees()
  }

  onUnmounted(clearTimers)

  return {
    durationSeconds,
    shapeSelection,
    selectedDegrees,
    canStart,
    phase,
    remainingSeconds,
    score,
    bestScore,
    isNewBest,
    currentQuestion,
    answered,
    selectedIndex,
    tappedKey,
    positionStates,
    setDuration,
    setShapeSelection,
    toggleDegree,
    resetDegrees,
    start,
    answerChoice,
    tapPosition,
    reset,
  }
}
