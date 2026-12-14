import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { useModeQuiz } from '../useModeQuiz'
import { getBestScore } from '../../bestScore'
import { getSelectedDegrees, getShapeSelection } from '../../selectionStore'
import type { ModeQuizQuestion } from '../../modeQuestion'

function withSetup<T>(composable: () => T): { result: T; unmount: () => void } {
  let result!: T
  const wrapper = mount({
    setup() {
      result = composable()
      return () => null
    },
  })
  return { result, unmount: () => wrapper.unmount() }
}

/** rng that always answers the same value: < 0.5 → position-to-mode, ≥ 0.5 → mode-to-position. */
const constant = (value: number) => () => value

type Quiz = ReturnType<typeof useModeQuiz>
type ByDirection<D extends ModeQuizQuestion['direction']> = Extract<ModeQuizQuestion, { direction: D }>

function choiceQuestion(quiz: Quiz): ByDirection<'position-to-mode'> {
  const q = quiz.currentQuestion.value!
  if (q.direction !== 'position-to-mode') throw new Error('expected position-to-mode')
  return q
}

function tapQuestion(quiz: Quiz): ByDirection<'mode-to-position'> {
  const q = quiz.currentQuestion.value!
  if (q.direction !== 'mode-to-position') throw new Error('expected mode-to-position')
  return q
}

function positionOf(key: string) {
  const [stringIndex, fret] = key.split('-').map(Number)
  return { stringIndex, fret }
}

beforeEach(() => {
  vi.useFakeTimers()
  localStorage.clear()
})

afterEach(() => {
  vi.useRealTimers()
})

describe('useModeQuiz', () => {
  it('starts in setup with both shapes, all modes, 1 minute', () => {
    const { result } = withSetup(() => useModeQuiz())
    expect(result.phase.value).toBe('setup')
    expect(result.shapeSelection.value).toBe('both')
    expect(result.selectedDegrees.value).toEqual([1, 2, 3, 4, 5, 6, 7])
    expect(result.durationSeconds.value).toBe(60)
    expect(result.canStart.value).toBe(true)
  })

  it('counts down and finishes, recording the score per (duration, shapes)', () => {
    const { result } = withSetup(() => useModeQuiz(constant(0.1)))
    result.setShapeSelection('e')
    result.start()
    result.answerChoice(choiceQuestion(result).correctIndex)
    vi.advanceTimersByTime(30_000)
    expect(result.remainingSeconds.value).toBe(30)
    vi.advanceTimersByTime(30_000)
    expect(result.phase.value).toBe('finished')
    expect(result.isNewBest.value).toBe(true)
    expect(getBestScore({ durationSeconds: 60, shapes: 'e' })).toBe(1)
    expect(getBestScore({ durationSeconds: 60, shapes: 'both' })).toBe(0)
  })

  it('position-to-mode: +1 when right, nothing when wrong; next question after 1 s or 2.5 s', () => {
    const { result } = withSetup(() => useModeQuiz(constant(0.1)))
    result.start()
    const first = choiceQuestion(result)
    result.answerChoice(first.correctIndex)
    expect(result.score.value).toBe(1)
    result.answerChoice(first.correctIndex) // already answered
    expect(result.score.value).toBe(1)
    vi.advanceTimersByTime(999)
    expect(result.currentQuestion.value).toBe(first)
    vi.advanceTimersByTime(1)
    const second = choiceQuestion(result)
    expect(second).not.toBe(first)

    result.answerChoice((second.correctIndex + 1) % 4)
    expect(result.score.value).toBe(1)
    expect(result.selectedIndex.value).toBe((second.correctIndex + 1) % 4)
    vi.advanceTimersByTime(2499)
    expect(result.currentQuestion.value).toBe(second)
    vi.advanceTimersByTime(1)
    expect(result.currentQuestion.value).not.toBe(second)
  })

  it('mode-to-position: a right tap scores and turns every root green', () => {
    const { result } = withSetup(() => useModeQuiz(constant(0.9)))
    result.start()
    const q = tapQuestion(result)
    result.answerChoice(0) // wrong direction: ignored
    expect(result.answered.value).toBe(false)
    result.tapPosition(positionOf(q.targets[0]))
    expect(result.score.value).toBe(1)
    expect(result.positionStates.value).toEqual(Object.fromEntries(q.targets.map((k) => [k, 'correct'])))
  })

  it('mode-to-position: a wrong tap scores nothing, marks it red and still shows every root', () => {
    const { result } = withSetup(() => useModeQuiz(constant(0.9)))
    result.start()
    const q = tapQuestion(result)
    const wrong = q.shape.notes.map((n) => `${n.stringIndex}-${n.fret}`).find((k) => !q.targets.includes(k))!
    result.tapPosition(positionOf(wrong))
    expect(result.score.value).toBe(0)
    expect(result.positionStates.value[wrong]).toBe('incorrect')
    for (const key of q.targets) expect(result.positionStates.value[key]).toBe('correct')
    vi.advanceTimersByTime(2500)
    expect(result.positionStates.value).toEqual({})
  })

  it('reset ("Interrompi") goes back to setup without saving', () => {
    const { result } = withSetup(() => useModeQuiz(constant(0.1)))
    result.start()
    result.answerChoice(choiceQuestion(result).correctIndex)
    result.reset()
    vi.advanceTimersByTime(60_000)
    expect(result.phase.value).toBe('setup')
    expect(getBestScore({ durationSeconds: 60, shapes: 'both' })).toBe(0)
  })

  it('needs at least 4 modes to start', () => {
    const { result } = withSetup(() => useModeQuiz())
    for (const d of [1, 2, 3, 4]) result.toggleDegree(d)
    expect(result.selectedDegrees.value).toEqual([5, 6, 7])
    expect(result.canStart.value).toBe(false)
    result.start()
    expect(result.phase.value).toBe('setup')
    result.resetDegrees()
    expect(result.canStart.value).toBe(true)
  })

  it('saves shapes and modes, and locks every option while running', () => {
    const { result } = withSetup(() => useModeQuiz())
    result.setShapeSelection('a')
    result.toggleDegree(1)
    expect(getShapeSelection()).toBe('a')
    expect(getSelectedDegrees()).toEqual([2, 3, 4, 5, 6, 7])
    result.start()
    result.setShapeSelection('e')
    result.toggleDegree(2)
    result.setDuration(180)
    expect(result.shapeSelection.value).toBe('a')
    expect(result.selectedDegrees.value).toEqual([2, 3, 4, 5, 6, 7])
    expect(result.durationSeconds.value).toBe(60)
  })

  it('only asks about the selected shapes and modes', () => {
    const { result } = withSetup(() => useModeQuiz(Math.random))
    result.setShapeSelection('a')
    for (const d of [1, 3, 5]) result.toggleDegree(d)
    result.start()
    for (let i = 0; i < 100; i++) {
      const q = result.currentQuestion.value!
      expect(q.shape.id).toBe('a')
      expect([2, 4, 6, 7]).toContain(q.degree)
      if (q.direction === 'position-to-mode') result.answerChoice(q.correctIndex)
      else result.tapPosition(positionOf(q.targets[0]))
      vi.advanceTimersByTime(1000)
    }
  })

  it('clears its timers on unmount', () => {
    const { result, unmount } = withSetup(() => useModeQuiz(constant(0.1)))
    result.start()
    result.answerChoice(0)
    const answeredQuestion = result.currentQuestion.value
    unmount()
    vi.advanceTimersByTime(60_000)
    expect(result.phase.value).toBe('running') // the session timer never fired
    expect(result.currentQuestion.value).toBe(answeredQuestion) // nor did the auto-advance
  })
})
