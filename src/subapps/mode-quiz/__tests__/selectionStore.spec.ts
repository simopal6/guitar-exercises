import { beforeEach, describe, expect, it } from 'vitest'
import {
  DEFAULT_DEGREES,
  getSelectedDegrees,
  getShapeSelection,
  resetSelectedDegrees,
  setSelectedDegrees,
  setShapeSelection,
} from '../selectionStore'

beforeEach(() => {
  localStorage.clear()
})

describe('selectionStore', () => {
  it('defaults to both shapes and all 7 modes', () => {
    expect(getShapeSelection()).toBe('both')
    expect(getSelectedDegrees()).toEqual([1, 2, 3, 4, 5, 6, 7])
  })

  it('persists the shape selection and the modes', () => {
    setShapeSelection('a')
    setSelectedDegrees([2, 4, 6, 7])
    expect(getShapeSelection()).toBe('a')
    expect(getSelectedDegrees()).toEqual([2, 4, 6, 7])
  })

  it('falls back to the defaults on invalid stored values', () => {
    localStorage.setItem('guitar-exercises.mode-quiz.selected-shapes', 'pentatonic')
    localStorage.setItem('guitar-exercises.mode-quiz.selected-degrees', JSON.stringify([1, 8]))
    expect(getShapeSelection()).toBe('both')
    expect(getSelectedDegrees()).toEqual(DEFAULT_DEGREES)
    localStorage.setItem('guitar-exercises.mode-quiz.selected-degrees', 'not json')
    expect(getSelectedDegrees()).toEqual(DEFAULT_DEGREES)
  })

  it('resetSelectedDegrees restores all 7 modes', () => {
    setSelectedDegrees([1, 2, 3, 4])
    resetSelectedDegrees()
    expect(getSelectedDegrees()).toEqual(DEFAULT_DEGREES)
  })
})
