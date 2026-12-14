import { beforeEach, describe, expect, it } from 'vitest'
import { getBestScore, recordScore } from '../bestScore'

beforeEach(() => {
  localStorage.clear()
})

describe('mode quiz bestScore', () => {
  it('starts at 0 and keeps the highest score', () => {
    const record = { durationSeconds: 60, shapes: 'both' as const }
    expect(getBestScore(record)).toBe(0)
    expect(recordScore(record, 5)).toEqual({ best: 5, isNewBest: true })
    expect(recordScore(record, 3)).toEqual({ best: 5, isNewBest: false })
    expect(getBestScore(record)).toBe(5)
  })

  it('keeps one record per (duration, shapes)', () => {
    recordScore({ durationSeconds: 60, shapes: 'e' }, 4)
    expect(getBestScore({ durationSeconds: 60, shapes: 'a' })).toBe(0)
    expect(getBestScore({ durationSeconds: 180, shapes: 'e' })).toBe(0)
    expect(getBestScore({ durationSeconds: 60, shapes: 'e' })).toBe(4)
  })
})
