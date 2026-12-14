import { MAJOR_SCALE, MODE_NAMES, STANDARD_TUNING } from '../../theory'
import { shuffle } from '../../engine/distractors'
import { MAJOR_SHAPES, type MajorShapeId } from '../../components/scale-box/majorShapes'
import { STANDARD_BOX_SIZE } from '../../components/scale-box/pattern'
import { derivePatternNotes, dropRedundantMarginNotes, rootMidiOf, type DerivedNote } from '../../components/scale-box/patternNotes'

export const ALL_DEGREES = [1, 2, 3, 4, 5, 6, 7] as const
export const CHOICE_COUNT = 4

export type QuizDirection = 'position-to-mode' | 'mode-to-position'

export interface QuizPosition {
  stringIndex: number
  fret: number
}

/** One major shape, ready to draw: its box, and where the box sits. */
export interface QuizShape {
  id: MajorShapeId
  label: string
  notes: DerivedNote[]
  rootFret: number
  rootOffsetInBox: number
  /** MIDI pitch of the shape's own (Ionian) root — every mode's root is measured from it. */
  rootMidi: number
}

export type ModeQuizQuestion =
  | {
      direction: 'position-to-mode'
      shape: QuizShape
      degree: number
      highlighted: QuizPosition
      /** Mode degrees (1..7), shuffled; exactly one is `degree`. */
      choices: number[]
      correctIndex: number
    }
  | {
      direction: 'mode-to-position'
      shape: QuizShape
      degree: number
      /** positionKey of every occurrence of the mode's root in the box. */
      targets: string[]
    }

export function positionKey(position: QuizPosition): string {
  return `${position.stringIndex}-${position.fret}`
}

export function modeName(degree: number): string {
  return MODE_NAMES[degree - 1]
}

/** The shape's box as the other sub-apps draw it: same positions, same margin-note rule. */
export function quizShape(id: MajorShapeId): QuizShape {
  const shape = MAJOR_SHAPES.find((s) => s.id === id)!
  const pattern = { notes: shape.notes, root: shape.root }
  const boxStart = shape.root.fret - shape.rootOffsetInBox
  const notes = dropRedundantMarginNotes(
    derivePatternNotes(pattern, MAJOR_SCALE, STANDARD_TUNING),
    boxStart,
    boxStart + STANDARD_BOX_SIZE - 1,
  )
  return {
    id,
    label: shape.label,
    notes,
    rootFret: shape.root.fret,
    rootOffsetInBox: shape.rootOffsetInBox,
    rootMidi: rootMidiOf(pattern, STANDARD_TUNING),
  }
}

/** Every note of the box (any string, any octave) that is the root of the mode on `degree`. */
export function rootOccurrences(shape: QuizShape, degree: number): DerivedNote[] {
  const rootPitchClass = (shape.rootMidi + MAJOR_SCALE.formula[degree - 1]) % 12
  return shape.notes.filter((note) => note.midi % 12 === rootPitchClass)
}

function pick<T>(items: readonly T[], rng: () => number): T {
  return items[Math.floor(rng() * items.length)]
}

/**
 * A random question: a shape among `shapes`, a mode among `degrees` (at least
 * CHOICE_COUNT of them, so position-to-mode can offer 4 different modes) and
 * a direction.
 */
export function generateModeQuestion(shapes: QuizShape[], degrees: number[], rng: () => number = Math.random): ModeQuizQuestion {
  if (degrees.length < CHOICE_COUNT) throw new RangeError(`need at least ${CHOICE_COUNT} modes, got ${degrees.length}`)
  const shape = pick(shapes, rng)
  const degree = pick(degrees, rng)
  const occurrences = rootOccurrences(shape, degree)

  if (rng() < 0.5) {
    const highlighted = pick(occurrences, rng)
    const distractors = shuffle(
      degrees.filter((d) => d !== degree),
      rng,
    ).slice(0, CHOICE_COUNT - 1)
    const choices = shuffle([degree, ...distractors], rng)
    return {
      direction: 'position-to-mode',
      shape,
      degree,
      highlighted: { stringIndex: highlighted.stringIndex, fret: highlighted.fret },
      choices,
      correctIndex: choices.indexOf(degree),
    }
  }
  return { direction: 'mode-to-position', shape, degree, targets: occurrences.map(positionKey) }
}

export function isCorrectTap(question: Extract<ModeQuizQuestion, { direction: 'mode-to-position' }>, position: QuizPosition): boolean {
  return question.targets.includes(positionKey(position))
}
