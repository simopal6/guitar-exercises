import { describe, expect, it } from 'vitest'
import { STANDARD_TUNING, positionToMidi } from '../../../theory'
import { MAJOR_SHAPES } from '../../../components/scale-box/majorShapes'
import { stringToIndex } from '../../../components/scale-box/pattern'
import {
  generateModeQuestion,
  isCorrectTap,
  positionKey,
  quizShape,
  rootOccurrences,
  type ModeQuizQuestion,
} from '../modeQuestion'

/** Deterministic rng (mulberry32), so a failing draw can be replayed. */
function seeded(seed: number): () => number {
  let a = seed
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const E = quizShape('e')
const A = quizShape('a')
const MAJOR_FORMULA = [0, 2, 4, 5, 7, 9, 11]

/** Independent of the code under test: every written position whose pitch class is the mode's root. */
function expectedRootKeys(shapeId: 'e' | 'a', degree: number): string[] {
  const shape = MAJOR_SHAPES.find((s) => s.id === shapeId)!
  const midiOf = (n: { string: number; fret: number }) =>
    positionToMidi(STANDARD_TUNING, { stringIndex: stringToIndex(n.string), fret: n.fret })
  const rootPc = (midiOf(shape.root) + MAJOR_FORMULA[degree - 1]) % 12
  return shape.notes
    .filter((n) => midiOf(n) % 12 === rootPc)
    .map((n) => `${stringToIndex(n.string)}-${n.fret}`)
    .sort()
}

function draw(count: number, shapes = [E, A], degrees = [1, 2, 3, 4, 5, 6, 7], seed = 42): ModeQuizQuestion[] {
  const rng = seeded(seed)
  return Array.from({ length: count }, () => generateModeQuestion(shapes, degrees, rng))
}

describe('quizShape', () => {
  it('keeps every position of the shared shape (both boxes sit in frets 2-5, no margin notes)', () => {
    for (const shape of [E, A]) {
      const source = MAJOR_SHAPES.find((s) => s.id === shape.id)!
      expect(shape.notes).toHaveLength(source.notes.length)
      expect(shape.rootFret - shape.rootOffsetInBox).toBe(2)
    }
  })
})

describe('rootOccurrences', () => {
  it('finds every occurrence of each mode root, in both shapes', () => {
    for (const shape of [E, A]) {
      for (let degree = 1; degree <= 7; degree++) {
        const keys = rootOccurrences(shape, degree).map(positionKey).sort()
        expect(keys).toEqual(expectedRootKeys(shape.id, degree))
        expect(keys.length).toBeGreaterThan(0)
      }
    }
  })
})

describe('generateModeQuestion', () => {
  const questions = draw(1000)

  it('draws both directions, both shapes and every mode', () => {
    expect(new Set(questions.map((q) => q.direction))).toEqual(new Set(['position-to-mode', 'mode-to-position']))
    expect(new Set(questions.map((q) => q.shape.id))).toEqual(new Set(['e', 'a']))
    expect(new Set(questions.map((q) => q.degree))).toEqual(new Set([1, 2, 3, 4, 5, 6, 7]))
  })

  it('position-to-mode: the highlighted note is always a root of the right mode', () => {
    for (const q of questions) {
      if (q.direction !== 'position-to-mode') continue
      expect(expectedRootKeys(q.shape.id, q.degree)).toContain(positionKey(q.highlighted))
    }
  })

  it('position-to-mode: over many draws, every occurrence gets highlighted, not just the lowest', () => {
    const seen = new Map<string, Set<string>>()
    for (const q of draw(20000, [E, A], [1, 2, 3, 4, 5, 6, 7], 7)) {
      if (q.direction !== 'position-to-mode') continue
      const id = `${q.shape.id}:${q.degree}`
      if (!seen.has(id)) seen.set(id, new Set())
      seen.get(id)!.add(positionKey(q.highlighted))
    }
    for (const shape of ['e', 'a'] as const) {
      for (let degree = 1; degree <= 7; degree++) {
        expect([...(seen.get(`${shape}:${degree}`) ?? [])].sort()).toEqual(expectedRootKeys(shape, degree))
      }
    }
  })

  it('position-to-mode: 4 distinct choices, the right one exactly once, distractors only among the selected modes', () => {
    const selected = [1, 3, 5, 6, 7]
    for (const q of draw(1000, [E, A], selected, 3)) {
      if (q.direction !== 'position-to-mode') continue
      expect(q.choices).toHaveLength(4)
      expect(new Set(q.choices).size).toBe(4)
      expect(q.choices.filter((d) => d === q.degree)).toHaveLength(1)
      expect(q.choices[q.correctIndex]).toBe(q.degree)
      for (const d of q.choices) expect(selected).toContain(d)
    }
  })

  it('mode-to-position: accepts all and only the occurrences of the mode root', () => {
    for (const q of questions) {
      if (q.direction !== 'mode-to-position') continue
      expect([...q.targets].sort()).toEqual(expectedRootKeys(q.shape.id, q.degree))
      for (const note of q.shape.notes) {
        const position = { stringIndex: note.stringIndex, fret: note.fret }
        expect(isCorrectTap(q, position)).toBe(q.targets.includes(positionKey(position)))
      }
    }
  })

  it('only draws the selected shapes and modes', () => {
    for (const q of draw(500, [A], [2, 4, 6, 7], 9)) {
      expect(q.shape.id).toBe('a')
      expect([2, 4, 6, 7]).toContain(q.degree)
    }
  })

  it('refuses fewer than 4 modes', () => {
    expect(() => generateModeQuestion([E], [1, 2, 3], seeded(1))).toThrow(RangeError)
  })
})
