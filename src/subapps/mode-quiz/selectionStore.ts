import { ALL_DEGREES } from './modeQuestion'

const SHAPES_STORAGE_KEY = 'guitar-exercises.mode-quiz.selected-shapes'
const DEGREES_STORAGE_KEY = 'guitar-exercises.mode-quiz.selected-degrees'

export type ShapeSelection = 'e' | 'a' | 'both'

export const DEFAULT_SHAPES: ShapeSelection = 'both'
export const DEFAULT_DEGREES: number[] = [...ALL_DEGREES]

function isShapeSelection(value: unknown): value is ShapeSelection {
  return value === 'e' || value === 'a' || value === 'both'
}

function isValidDegreeList(value: unknown): value is number[] {
  return (
    Array.isArray(value) &&
    value.every((n) => Number.isInteger(n) && n >= 1 && n <= 7) &&
    new Set(value).size === value.length
  )
}

export function getShapeSelection(): ShapeSelection {
  try {
    const raw = localStorage.getItem(SHAPES_STORAGE_KEY)
    return isShapeSelection(raw) ? raw : DEFAULT_SHAPES
  } catch {
    return DEFAULT_SHAPES
  }
}

export function setShapeSelection(selection: ShapeSelection): void {
  try {
    localStorage.setItem(SHAPES_STORAGE_KEY, selection)
  } catch {
    // localStorage unavailable — selection just won't persist
  }
}

export function getSelectedDegrees(): number[] {
  try {
    const raw = localStorage.getItem(DEGREES_STORAGE_KEY)
    if (!raw) return DEFAULT_DEGREES
    const parsed = JSON.parse(raw)
    return isValidDegreeList(parsed) ? parsed : DEFAULT_DEGREES
  } catch {
    return DEFAULT_DEGREES
  }
}

export function setSelectedDegrees(degrees: number[]): void {
  try {
    localStorage.setItem(DEGREES_STORAGE_KEY, JSON.stringify(degrees))
  } catch {
    // localStorage unavailable — selection just won't persist
  }
}

export function resetSelectedDegrees(): void {
  setSelectedDegrees(DEFAULT_DEGREES)
}
