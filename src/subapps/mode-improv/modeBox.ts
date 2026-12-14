import { modeScale, positionToMidi, STANDARD_TUNING, type PitchClass } from '../../theory'
import { MAJOR_SHAPES, type MajorShape, type MajorShapeId } from '../../components/scale-box/majorShapes'
import { STANDARD_BOX_SIZE, stringToIndex, type ScalePatternNote } from '../../components/scale-box/pattern'
import { derivePatternNotes, dropRedundantMarginNotes, type DerivedNote } from '../../components/scale-box/patternNotes'

export { MAJOR_SHAPES, type MajorShape, type MajorShapeId }

/** Lowest fret a box may start on: any lower and it would touch the nut. */
const LOWEST_BOX_START = 2

export interface KeyBox {
  /** Fret of the key's root on the shape's root string: 3..14 for the E-shape (6th string), 5..16 for the A-shape (5th string). */
  keyFret: number
  /** The key's root row within the 4-fret box. */
  rootOffsetInBox: number
  /** The shape's box, moved so its root is the key's. */
  notes: ScalePatternNote[]
}

/** The chosen shape's box moved to `keyRoot`, so that it starts between the 2nd and 13th fret and never touches the nut. */
export function keyBox(keyRoot: PitchClass, shapeId: MajorShapeId = 'e'): KeyBox {
  const shape = MAJOR_SHAPES.find((s) => s.id === shapeId)!
  const openPitchClass = STANDARD_TUNING[stringToIndex(shape.root.string)] % 12
  let keyFret = (keyRoot - openPitchClass + 12) % 12
  if (keyFret < LOWEST_BOX_START + shape.rootOffsetInBox) keyFret += 12
  const shift = keyFret - shape.root.fret
  return {
    keyFret,
    rootOffsetInBox: shape.rootOffsetInBox,
    notes: shape.notes.map((n) => ({ string: n.string, fret: n.fret + shift })),
  }
}

/**
 * The same box, read as the mode on `degree`: degree 1 (red) is the chord's
 * root, not the key's, and every other note is numbered and marked (b/#)
 * relative to that mode.
 */
export function modeBoxNotes(box: KeyBox, degree: number, chordRoot: PitchClass): DerivedNote[] {
  const root = box.notes.find((n) => positionToMidi(STANDARD_TUNING, { stringIndex: stringToIndex(n.string), fret: n.fret }) % 12 === chordRoot)
  if (!root) throw new RangeError(`chord root ${chordRoot} is not in the key's box`)
  const derived = derivePatternNotes({ notes: box.notes, root }, modeScale(degree), STANDARD_TUNING)
  const boxStart = box.keyFret - box.rootOffsetInBox
  return dropRedundantMarginNotes(derived, boxStart, boxStart + STANDARD_BOX_SIZE - 1)
}
