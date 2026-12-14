import type { ScalePatternNote } from './pattern'
import { MAJOR_E_SHAPE_NOTES, MAJOR_E_SHAPE_ROOT } from './majorEShape'
import { MAJOR_A_SHAPE_NOTES, MAJOR_A_SHAPE_ROOT } from './majorAShape'

export type MajorShapeId = 'e' | 'a'

export interface MajorShape {
  id: MajorShapeId
  label: string
  /** Where the shape is written: the key's root, at this position. */
  root: ScalePatternNote
  notes: ScalePatternNote[]
  /** The root's row within the 4-fret box (0 = first fret). */
  rootOffsetInBox: number
}

/** The two major scale shapes, in setup order. Both are written in a box starting at the 2nd fret. */
export const MAJOR_SHAPES: MajorShape[] = [
  { id: 'e', label: 'Scala maggiore (3)', root: MAJOR_E_SHAPE_ROOT, notes: MAJOR_E_SHAPE_NOTES, rootOffsetInBox: 1 },
  { id: 'a', label: 'Scala maggiore (10)', root: MAJOR_A_SHAPE_ROOT, notes: MAJOR_A_SHAPE_NOTES, rootOffsetInBox: 3 },
]
