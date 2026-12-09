import { describe, expect, it } from 'vitest'
import { DORIAN_SCALE, MAJOR_SCALE, MAJOR_PENTATONIC_SCALE, MINOR_PENTATONIC_SCALE, PHRYGIAN_SCALE, SCALES, STANDARD_TUNING } from '../../../theory'
import { derivePatternNotes, dropRedundantMarginNotes, type DerivedNote } from '../../../components/scale-box/patternNotes'
import { generateScaleBoxNotes } from '../generateScaleBox'
import { PATTERNS } from '../patterns'
import type { ScalePatternNote } from '../../../components/scale-box/pattern'

const patternA = PATTERNS.find((p) => p.id === 'major-e-shape')!

describe('derivePatternNotes', () => {
  const derived = derivePatternNotes(patternA, MAJOR_SCALE, STANDARD_TUNING)

  it('derives one entry per pattern note', () => {
    expect(derived).toHaveLength(patternA.notes.length)
  })

  it('gives the root position degree 1 and note name G (6th string, 3rd fret)', () => {
    const root = derived.find((n) => n.stringIndex === 0 && n.fret === 3)
    expect(root).toBeDefined()
    expect(root!.degree).toBe(1)
    expect(root!.noteName).toBe('G2')
  })

  it('derives correct degrees for a few known positions (G major scale)', () => {
    // 6th string (index 0), fret 5 = A -> degree 2 (major second above G)
    const d2 = derived.find((n) => n.stringIndex === 0 && n.fret === 5)
    expect(d2!.degree).toBe(2)
    expect(d2!.noteName).toBe('A2')

    // 5th string (index 1), fret 2 = B -> degree 3
    const d3 = derived.find((n) => n.stringIndex === 1 && n.fret === 2)
    expect(d3!.degree).toBe(3)
    expect(d3!.noteName).toBe('B2')
  })

  it('every derived note has a color and the color only depends on degree', () => {
    for (const note of derived) {
      expect(note.color).toMatch(/^#[0-9A-Fa-f]{6}$/)
    }
    const byDegree = new Map<number, string>()
    for (const note of derived) {
      if (byDegree.has(note.degree)) {
        expect(note.color).toBe(byDegree.get(note.degree))
      } else {
        byDegree.set(note.degree, note.color)
      }
    }
  })
})

describe('generateScaleBoxNotes', () => {
  const root: ScalePatternNote = { string: 5, fret: 4 }
  const notes = generateScaleBoxNotes(STANDARD_TUNING, MAJOR_SCALE, root, 2, 6)

  it('only returns positions whose pitch class actually belongs to the scale', () => {
    const derived = derivePatternNotes(
      { root, notes },
      MAJOR_SCALE,
      STANDARD_TUNING,
    )
    expect(derived.length).toBe(notes.length)
    for (const note of derived) {
      expect(note.degree).toBeGreaterThanOrEqual(1)
      expect(note.degree).toBeLessThanOrEqual(7)
    }
  })

  it('stays within the requested fret window on every string', () => {
    for (const note of notes) {
      expect(note.fret).toBeGreaterThanOrEqual(2)
      expect(note.fret).toBeLessThanOrEqual(6)
    }
  })

  it('includes the root position itself', () => {
    expect(notes).toContainEqual(root)
  })
})

describe('dropRedundantMarginNotes', () => {
  function note(partial: Partial<DerivedNote> & Pick<DerivedNote, 'fret' | 'midi'>): DerivedNote {
    return { stringIndex: 0, noteName: '', degree: 1, flat: false, sharp: false, color: '#000000', ...partial }
  }

  it('drops a margin note whose pitch is already present inside the box', () => {
    const inBox = note({ fret: 5, midi: 60, stringIndex: 1 })
    const duplicateInMargin = note({ fret: 8, midi: 60, stringIndex: 2 }) // same pitch, outside [4,7]
    const result = dropRedundantMarginNotes([inBox, duplicateInMargin], 4, 7)
    expect(result).toEqual([inBox])
  })

  it('keeps a margin note whose pitch is not reachable inside the box', () => {
    const inBox = note({ fret: 5, midi: 60 })
    const genuineStretch = note({ fret: 8, midi: 65 }) // different pitch, a real stretch note
    const result = dropRedundantMarginNotes([inBox, genuineStretch], 4, 7)
    expect(result).toEqual([inBox, genuineStretch])
  })

  it('never drops notes that are inside the box, even if duplicated there', () => {
    const a = note({ fret: 4, midi: 60, stringIndex: 0 })
    const b = note({ fret: 6, midi: 60, stringIndex: 1 }) // same pitch, also inside the box
    const result = dropRedundantMarginNotes([a, b], 4, 7)
    expect(result).toEqual([a, b])
  })
})

describe('major-pentatonic (same shape as "Scala maggiore (3)", degrees 4 and 7 removed)', () => {
  const patternPentatonic = PATTERNS.find((p) => p.id === 'major-pentatonic')!

  it('has 12 notes: the 17 of "Scala maggiore (3)" minus the 5 major-only (degree 4 or 7) positions', () => {
    expect(patternPentatonic.notes).toHaveLength(12)
  })

  it('shares the same root (6th string, 3rd fret) as "Scala maggiore (3)"', () => {
    const patternA = PATTERNS.find((p) => p.id === 'major-e-shape')!
    expect(patternPentatonic.root).toEqual(patternA.root)
    expect(patternPentatonic.rootOffsetInBox).toBe(patternA.rootOffsetInBox)
  })

  it('every derived degree is one of the pentatonic scale\'s real degrees: 1, 2, 3, 5, 6', () => {
    const derived = derivePatternNotes(patternPentatonic, MAJOR_PENTATONIC_SCALE, STANDARD_TUNING)
    for (const note of derived) {
      expect([1, 2, 3, 5, 6]).toContain(note.degree)
    }
  })
})

describe('major-e-shape-dorian (same shape as "Scala maggiore (3)", root on the 6th string\'s 4th finger)', () => {
  const patternDorian = PATTERNS.find((p) => p.id === 'major-e-shape-dorian')!
  const derived = derivePatternNotes(patternDorian, DORIAN_SCALE, STANDARD_TUNING)

  function degreeAt(stringNumber: number, fret: number): DerivedNote {
    const note = derived.find((n) => n.stringIndex === 6 - stringNumber && n.fret === fret)
    expect(note).toBeDefined()
    return note!
  }

  it('gives the root (6th string, 5th fret) degree 1, not flat', () => {
    const root = degreeAt(6, 5)
    expect(root.degree).toBe(1)
    expect(root.flat).toBe(false)
  })

  it('marks the 3rd (b3) and 7th (b7) degrees flat, exactly as computed for this shape', () => {
    // 5th string, 3rd fret and 3rd string, 5th fret: the minor-third-above-root positions (b3)
    expect(degreeAt(5, 3)).toMatchObject({ degree: 3, flat: true })
    expect(degreeAt(3, 5)).toMatchObject({ degree: 3, flat: true })
    // 6th string 3rd fret, 4th string 5th fret, 1st string 3rd fret: the minor-seventh-above-root positions (b7) — in the Ionian reading of the same shape, these are the root itself
    expect(degreeAt(6, 3)).toMatchObject({ degree: 7, flat: true })
    expect(degreeAt(4, 5)).toMatchObject({ degree: 7, flat: true })
    expect(degreeAt(1, 3)).toMatchObject({ degree: 7, flat: true })
  })

  it('leaves every other degree (shared with the Ionian reading of this shape) unflagged', () => {
    for (const note of derived) {
      if (note.degree === 3 || note.degree === 7) continue
      expect(note.flat).toBe(false)
    }
  })

  it('keeps the same color as the Ionian reading for every degree, flat or not', () => {
    const ionian = derivePatternNotes(PATTERNS.find((p) => p.id === 'major-e-shape')!, MAJOR_SCALE, STANDARD_TUNING)
    for (const note of derived) {
      const sameDegreeIonianNote = ionian.find((n) => n.degree === note.degree)!
      expect(note.color).toBe(sameDegreeIonianNote.color)
    }
  })
})

describe('major-e-shape-phrygian (same shape as "Scala maggiore (3)", root on the 5th string\'s 1st finger)', () => {
  const patternPhrygian = PATTERNS.find((p) => p.id === 'major-e-shape-phrygian')!
  const derived = derivePatternNotes(patternPhrygian, PHRYGIAN_SCALE, STANDARD_TUNING)

  function degreeAt(stringNumber: number, fret: number): DerivedNote {
    const note = derived.find((n) => n.stringIndex === 6 - stringNumber && n.fret === fret)
    expect(note).toBeDefined()
    return note!
  }

  it('gives the root (5th string, 2nd fret) degree 1, not flat', () => {
    expect(degreeAt(5, 2)).toMatchObject({ degree: 1, flat: false })
    expect(degreeAt(3, 4)).toMatchObject({ degree: 1, flat: false })
  })

  it('marks b2, b3, b6 and b7 flat, exactly as computed for this shape', () => {
    expect(degreeAt(5, 3)).toMatchObject({ degree: 2, flat: true })
    expect(degreeAt(3, 5)).toMatchObject({ degree: 2, flat: true })
    expect(degreeAt(5, 5)).toMatchObject({ degree: 3, flat: true })
    expect(degreeAt(2, 3)).toMatchObject({ degree: 3, flat: true })
    expect(degreeAt(6, 3)).toMatchObject({ degree: 6, flat: true })
    expect(degreeAt(4, 5)).toMatchObject({ degree: 6, flat: true })
    expect(degreeAt(1, 3)).toMatchObject({ degree: 6, flat: true })
    expect(degreeAt(6, 5)).toMatchObject({ degree: 7, flat: true })
    expect(degreeAt(3, 2)).toMatchObject({ degree: 7, flat: true })
    expect(degreeAt(1, 5)).toMatchObject({ degree: 7, flat: true })
  })

  it('leaves the 1st, 4th and 5th degrees unflagged', () => {
    for (const note of derived) {
      expect(note.flat).toBe(![1, 4, 5].includes(note.degree))
    }
    expect(degreeAt(2, 5).degree).toBe(4)
    expect(degreeAt(4, 2).degree).toBe(4)
    expect(degreeAt(6, 2).degree).toBe(5)
  })
})

describe('minor-pentatonic (same shape as "Pentatonica (3)", root on the 4th string\'s 1st finger)', () => {
  const patternMinorPentatonic = PATTERNS.find((p) => p.id === 'minor-pentatonic')!
  const derived = derivePatternNotes(patternMinorPentatonic, MINOR_PENTATONIC_SCALE, STANDARD_TUNING)

  function degreeAt(stringNumber: number, fret: number): DerivedNote {
    const note = derived.find((n) => n.stringIndex === 6 - stringNumber && n.fret === fret)
    expect(note).toBeDefined()
    return note!
  }

  it('gives the roots (4th string 2nd fret, 2nd string 5th fret) degree 1', () => {
    expect(degreeAt(4, 2)).toMatchObject({ degree: 1, flat: false })
    expect(degreeAt(2, 5)).toMatchObject({ degree: 1, flat: false })
  })

  it('uses degrees 1, b3, 4, 5, b7, with only 3 and 7 marked flat', () => {
    expect(degreeAt(6, 3)).toMatchObject({ degree: 3, flat: true })
    expect(degreeAt(6, 5)).toMatchObject({ degree: 4, flat: false })
    expect(degreeAt(5, 2)).toMatchObject({ degree: 5, flat: false })
    expect(degreeAt(5, 5)).toMatchObject({ degree: 7, flat: true })
    for (const note of derived) {
      expect([1, 3, 4, 5, 7]).toContain(note.degree)
      expect(note.flat).toBe(note.degree === 3 || note.degree === 7)
    }
  })
})

describe('the other four modes of "Scala maggiore (3)"', () => {
  const cases = [
    { id: 'major-e-shape-lydian', root: [5, 3], altered: { 4: '#' } },
    { id: 'major-e-shape-mixolydian', root: [5, 5], altered: { 7: 'b' } },
    { id: 'major-e-shape-aeolian', root: [4, 2], altered: { 3: 'b', 6: 'b', 7: 'b' } },
    { id: 'major-e-shape-locrian', root: [6, 2], altered: { 2: 'b', 3: 'b', 5: 'b', 6: 'b', 7: 'b' } },
  ] as const

  for (const { id, root, altered } of cases) {
    it(`${id}: root at string ${root[0]}, fret ${root[1]}, with exactly its own b/# degrees`, () => {
      const pattern = PATTERNS.find((p) => p.id === id)!
      const scale = SCALES.find((s) => s.id === pattern.scaleId)!
      const derived = derivePatternNotes(pattern, scale, STANDARD_TUNING)
      const rootNote = derived.find((n) => n.stringIndex === 6 - root[0] && n.fret === root[1])!
      expect(rootNote.degree).toBe(1)
      for (const note of derived) {
        const mark = note.flat ? 'b' : note.sharp ? '#' : undefined
        expect(mark).toBe((altered as Record<number, string>)[note.degree])
      }
    })
  }
})

describe('major-a-shape ("Scala maggiore (10)", root on the 5th string\'s 4th finger)', () => {
  const pattern = PATTERNS.find((p) => p.id === 'major-a-shape')!

  it('is exactly every major scale note in the [2,5] window, 17 in all', () => {
    const generated = generateScaleBoxNotes(STANDARD_TUNING, MAJOR_SCALE, pattern.root, 2, 5)
    expect(pattern.notes).toEqual(generated)
    expect(pattern.notes).toHaveLength(17)
  })

  it('has its root on the 5th string, on the box\'s last fret', () => {
    expect(pattern.root).toEqual({ string: 5, fret: 5 })
    expect(pattern.root.fret - pattern.rootOffsetInBox).toBe(2)
    const roots = derivePatternNotes(pattern, MAJOR_SCALE, STANDARD_TUNING).filter((n) => n.degree === 1)
    expect(roots.some((n) => n.stringIndex === 1 && n.fret === 5)).toBe(true)
  })
})

describe('the other six modes of "Scala maggiore (10)"', () => {
  const ionian = PATTERNS.find((p) => p.id === 'major-a-shape')!
  const cases: { id: string; root: ScalePatternNote; altered: Record<number, string> }[] = [
    { id: 'major-a-shape-dorian', root: { string: 4, fret: 2 }, altered: { 3: 'b', 7: 'b' } },
    { id: 'major-a-shape-phrygian', root: { string: 6, fret: 2 }, altered: { 2: 'b', 3: 'b', 6: 'b', 7: 'b' } },
    { id: 'major-a-shape-lydian', root: { string: 6, fret: 3 }, altered: { 4: '#' } },
    { id: 'major-a-shape-mixolydian', root: { string: 6, fret: 5 }, altered: { 7: 'b' } },
    { id: 'major-a-shape-aeolian', root: { string: 5, fret: 2 }, altered: { 3: 'b', 6: 'b', 7: 'b' } },
    { id: 'major-a-shape-locrian', root: { string: 5, fret: 4 }, altered: { 2: 'b', 3: 'b', 5: 'b', 6: 'b', 7: 'b' } },
  ]

  for (const { id, root, altered } of cases) {
    it(`${id}: same 17 positions, root at ${root.string}/${root.fret}, alterations ${JSON.stringify(altered)}`, () => {
      const pattern = PATTERNS.find((p) => p.id === id)!
      expect(pattern.shapeId).toBe('major-a-shape')
      expect(pattern.label).toBe('Scala maggiore (10)')
      expect(pattern.notes).toEqual(ionian.notes)
      expect(pattern.root).toEqual(root)
      expect(pattern.root.fret - pattern.rootOffsetInBox).toBe(2)
      const scale = SCALES.find((s) => s.id === pattern.scaleId)!
      for (const note of derivePatternNotes(pattern, scale, STANDARD_TUNING)) {
        const mark = note.flat ? 'b' : note.sharp ? '#' : undefined
        expect(mark).toBe(altered[note.degree])
      }
    })
  }
})

describe('"Pentatonica (10)" (same box as "Scala maggiore (10)", degrees 4 and 7 removed)', () => {
  const major = PATTERNS.find((p) => p.id === 'major-pentatonic-a-shape')!
  const minor = PATTERNS.find((p) => p.id === 'minor-pentatonic-a-shape')!

  it('is exactly every major pentatonic note in the [2,5] window, 12 in all', () => {
    expect(major.notes).toEqual(generateScaleBoxNotes(STANDARD_TUNING, MAJOR_PENTATONIC_SCALE, major.root, 2, 5))
    expect(major.notes).toHaveLength(12)
  })

  it('is "Scala maggiore (10)" minus its degree 4 and 7 positions', () => {
    const aShape = PATTERNS.find((p) => p.id === 'major-a-shape')!
    const kept = derivePatternNotes(aShape, MAJOR_SCALE, STANDARD_TUNING).filter((n) => n.degree !== 4 && n.degree !== 7)
    expect(kept.map((n) => `${6 - n.stringIndex}/${n.fret}`).sort()).toEqual(major.notes.map((n) => `${n.string}/${n.fret}`).sort())
  })

  it('has the major root on the 5th string\'s 4th finger and the minor root on its 1st finger', () => {
    expect(major.root).toEqual({ string: 5, fret: 5 })
    expect(major.root.fret - major.rootOffsetInBox).toBe(2)
    expect(minor.root).toEqual({ string: 5, fret: 2 })
    expect(minor.root.fret - minor.rootOffsetInBox).toBe(2)
    expect(minor.notes).toEqual(major.notes)
    expect(minor.shapeId).toBe(major.shapeId)
  })

  it('marks degrees 3 and 7 flat in the minor reading', () => {
    for (const note of derivePatternNotes(minor, MINOR_PENTATONIC_SCALE, STANDARD_TUNING)) {
      expect(note.flat).toBe(note.degree === 3 || note.degree === 7)
    }
  })
})
