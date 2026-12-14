import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import ScalePatternDiagram from '../ScalePatternDiagram.vue'
import { DORIAN_SCALE, MAJOR_SCALE, STANDARD_TUNING } from '../../../theory'
import { derivePatternNotes, type DerivedNote } from '../patternNotes'
import { PATTERNS } from '../../../subapps/scale-trainer/patterns'

const patternA = PATTERNS.find((p) => p.id === 'major-e-shape')! // root fret 3, no stretch notes
const notesA = derivePatternNotes(patternA, MAJOR_SCALE, STANDARD_TUNING).sort((a, b) => a.midi - b.midi)

/** A minimal, synthetic note — not tied to any real pattern — for testing margin/stretch behavior in isolation. */
function fakeNote(partial: Partial<DerivedNote> & Pick<DerivedNote, 'stringIndex' | 'fret' | 'midi'>): DerivedNote {
  return { noteName: '', degree: 1, flat: false, sharp: false, color: '#123456', ...partial }
}

describe('ScalePatternDiagram', () => {
  it('draws one dot per note', () => {
    const wrapper = mount(ScalePatternDiagram, { props: { notes: notesA, currentMidi: null, rootFret: patternA.root.fret, rootOffsetInBox: patternA.rootOffsetInBox } })
    expect(wrapper.findAll('circle')).toHaveLength(notesA.length)
  })

  it('fills each dot with its degree color, via inline style (not a Tailwind class)', () => {
    const wrapper = mount(ScalePatternDiagram, { props: { notes: notesA, currentMidi: null, rootFret: patternA.root.fret, rootOffsetInBox: patternA.rootOffsetInBox } })
    const circles = wrapper.findAll('circle')
    circles.forEach((circle, i) => {
      expect(circle.attributes('style')).toContain(notesA[i].color)
    })
  })

  it('gives only the current note a bigger radius, same fill color and border as the rest', () => {
    const wrapper = mount(ScalePatternDiagram, { props: { notes: notesA, currentMidi: notesA[2].midi, rootFret: patternA.root.fret, rootOffsetInBox: patternA.rootOffsetInBox } })
    const circles = wrapper.findAll('circle')
    const currentRadius = Number(circles[2].attributes('r'))
    const otherRadius = Number(circles[0].attributes('r'))
    expect(currentRadius).toBeGreaterThan(otherRadius)
    // border styling is identical regardless of which note is current — size alone marks it
    expect(circles[2].attributes('stroke-width')).toBe(circles[0].attributes('stroke-width'))
    expect(circles[2].classes()).toEqual(circles[0].classes())
    // fill (degree color) is unaffected by which note is current
    expect(circles[2].attributes('style')).toContain(notesA[2].color)
  })

  it('shows a thick nut line when the standard box reaches the nut', () => {
    const wrapper = mount(ScalePatternDiagram, { props: { notes: notesA, currentMidi: null, rootFret: 2, rootOffsetInBox: 1 } })
    const nutLine = wrapper.findAll('line').filter((l) => l.attributes('y1') === l.attributes('y2'))[0]
    expect(Number(nutLine.attributes('stroke-width'))).toBeGreaterThan(1.5)
  })

  it('centers every dot inside its fret cell — never exactly on a fret-wire line, even for the lowest fret in the window', () => {
    const wrapper = mount(ScalePatternDiagram, { props: { notes: notesA, currentMidi: null, rootFret: patternA.root.fret, rootOffsetInBox: patternA.rootOffsetInBox } })
    const lineYs = new Set(wrapper.findAll('line').filter((l) => l.attributes('y1') === l.attributes('y2')).map((l) => l.attributes('y1')))
    const dotYs = wrapper.findAll('circle').map((c) => c.attributes('cy'))
    expect(dotYs.length).toBeGreaterThan(0)
    for (const y of dotYs) {
      expect(lineYs).not.toContain(y)
    }
  })

  it('gives every distinct fret its own row, evenly spaced', () => {
    const wrapper = mount(ScalePatternDiagram, { props: { notes: notesA, currentMidi: null, rootFret: patternA.root.fret, rootOffsetInBox: patternA.rootOffsetInBox } })
    const byFret = new Map<number, number>()
    wrapper.findAll('circle').forEach((c, i) => {
      byFret.set(notesA[i].fret, Number(c.attributes('cy')))
    })
    const frets = [...byFret.keys()].sort((a, b) => a - b)
    const ys = frets.map((f) => byFret.get(f)!)
    for (let i = 1; i < ys.length; i++) {
      expect(ys[i] - ys[i - 1]).toBeCloseTo(ys[1] - ys[0], 5) // constant row height
      expect(ys[i]).toBeGreaterThan(ys[i - 1]) // higher fret -> further down
    }
  })

  describe('always-6-fret window with margins', () => {
    it('shows exactly 6 rows for a pattern with no stretch notes (both margins empty)', () => {
      const wrapper = mount(ScalePatternDiagram, { props: { notes: notesA, currentMidi: null, rootFret: patternA.root.fret, rootOffsetInBox: patternA.rootOffsetInBox } })
      const fretLines = wrapper.findAll('line').filter((l) => l.attributes('y1') === l.attributes('y2'))
      expect(fretLines).toHaveLength(7) // 6 rows = 7 boundary lines
    })

    it('shows exactly 6 rows regardless of root position (window size depends only on root/offset, not on the notes)', () => {
      // root fret 7, offset 3 -> box [4,7]; empty notes on purpose, the row count doesn't depend on them
      const wrapper = mount(ScalePatternDiagram, { props: { notes: [], currentMidi: null, rootFret: 7, rootOffsetInBox: 3 } })
      const fretLines = wrapper.findAll('line').filter((l) => l.attributes('y1') === l.attributes('y2'))
      expect(fretLines).toHaveLength(7)
    })

    it('gives the first and last row a gray margin background, and no others', () => {
      const wrapper = mount(ScalePatternDiagram, { props: { notes: notesA, currentMidi: null, rootFret: patternA.root.fret, rootOffsetInBox: patternA.rootOffsetInBox } })
      const rects = wrapper.findAll('rect')
      expect(rects).toHaveLength(2)
    })

    it('highlights a note sitting in the margin row exactly like any other current note', () => {
      // root fret 4, offset 1 -> box [3,6], margins at fret 2 and fret 7
      const boxNote = fakeNote({ stringIndex: 0, fret: 3, midi: 40 })
      const stretchNote = fakeNote({ stringIndex: 1, fret: 7, midi: 50 }) // margin, above the box
      const wrapper = mount(ScalePatternDiagram, {
        props: { notes: [boxNote, stretchNote], currentMidi: stretchNote.midi, rootFret: 4, rootOffsetInBox: 1 },
      })
      const circles = wrapper.findAll('circle')
      const currentRadius = Number(circles[1].attributes('r'))
      const otherRadius = Number(circles[0].attributes('r'))
      expect(currentRadius).toBeGreaterThan(otherRadius)
    })

    it('highlights every dot sharing the current pitch at once, not just one, when the same scale tone stretches past both margins', () => {
      // root fret 5, offset 2 -> box [3,6], margins at fret 2 and fret 7: two different strings, same pitch, both outside the box
      const marginLow = fakeNote({ stringIndex: 0, fret: 2, midi: 48 })
      const marginHigh = fakeNote({ stringIndex: 1, fret: 7, midi: 48 })
      const boxNote = fakeNote({ stringIndex: 2, fret: 4, midi: 50 })
      const wrapper = mount(ScalePatternDiagram, {
        props: { notes: [marginLow, marginHigh, boxNote], currentMidi: 48, rootFret: 5, rootOffsetInBox: 2 },
      })
      const circles = wrapper.findAll('circle')
      const highlightedCount = circles.filter((c) => Number(c.attributes('r')) > 13).length
      expect(highlightedCount).toBe(2)
    })
  })

  describe('flat ("b") marker', () => {
    it('draws no "b" text when no note is flat', () => {
      const wrapper = mount(ScalePatternDiagram, { props: { notes: notesA, currentMidi: null, rootFret: patternA.root.fret, rootOffsetInBox: patternA.rootOffsetInBox } })
      expect(wrapper.findAll('text').filter((t) => t.text() === 'b')).toHaveLength(0)
    })

    it('draws a "b" only on top of flat notes, same position as their dot', () => {
      const flatNote = fakeNote({ stringIndex: 2, fret: 4, midi: 59, flat: true })
      const naturalNote = fakeNote({ stringIndex: 3, fret: 2, midi: 57, flat: false })
      const wrapper = mount(ScalePatternDiagram, {
        props: { notes: [flatNote, naturalNote], currentMidi: null, rootFret: 3, rootOffsetInBox: 1 },
      })
      const bTexts = wrapper.findAll('text').filter((t) => t.text() === 'b')
      expect(bTexts).toHaveLength(1)
      const flatCircle = wrapper.findAll('circle')[0]
      expect(bTexts[0].attributes('x')).toBe(flatCircle.attributes('cx'))
      expect(bTexts[0].attributes('y')).toBe(flatCircle.attributes('cy'))
    })
  })

  describe('out-of-window data', () => {
    beforeEach(() => {
      vi.spyOn(console, 'warn').mockImplementation(() => {})
    })
    afterEach(() => {
      vi.restoreAllMocks()
    })

    it('warns (but does not throw) when a note falls outside the 6-fret window around the root', () => {
      const badNotes = [...notesA, { ...notesA[0], fret: notesA[0].fret + 10 }]
      expect(() =>
        mount(ScalePatternDiagram, { props: { notes: badNotes, currentMidi: null, rootFret: patternA.root.fret, rootOffsetInBox: patternA.rootOffsetInBox } }),
      ).not.toThrow()
      expect(console.warn).toHaveBeenCalled()
    })

    it('does not warn when every note is within the window', () => {
      mount(ScalePatternDiagram, { props: { notes: notesA, currentMidi: null, rootFret: patternA.root.fret, rootOffsetInBox: patternA.rootOffsetInBox } })
      expect(console.warn).not.toHaveBeenCalled()
    })
  })

  describe('sharp ("#") marker and fret number', () => {
    it('draws a "#" on a sharp note and a "b" on a flat one', () => {
      const sharpNote = fakeNote({ stringIndex: 1, fret: 4, midi: 49, sharp: true })
      const flatNote = fakeNote({ stringIndex: 2, fret: 4, midi: 54, flat: true })
      const wrapper = mount(ScalePatternDiagram, {
        props: { notes: [sharpNote, flatNote], currentMidi: null, rootFret: 3, rootOffsetInBox: 1 },
      })
      expect(wrapper.findAll('text').map((t) => t.text())).toEqual(['#', 'b'])
    })

    it('labels the box\'s first fret only when asked', () => {
      const props = { notes: [], currentMidi: null, rootFret: 13, rootOffsetInBox: 1 }
      expect(mount(ScalePatternDiagram, { props }).find('[data-testid="fret-number"]').exists()).toBe(false)
      const labelled = mount(ScalePatternDiagram, { props: { ...props, showFretNumber: true } })
      expect(labelled.find('[data-testid="fret-number"]').text()).toBe('12fr')
    })
  })

  describe('quiz options (neutral, highlighted position, feedback states, interactive)', () => {
    const base = { notes: notesA, currentMidi: null, rootFret: patternA.root.fret, rootOffsetInBox: patternA.rootOffsetInBox }
    const dorian = PATTERNS.find((p) => p.id === 'major-e-shape-dorian')!
    const dorianNotes = derivePatternNotes(dorian, DORIAN_SCALE, STANDARD_TUNING)
    const dorianBase = { notes: dorianNotes, currentMidi: null, rootFret: dorian.root.fret, rootOffsetInBox: dorian.rootOffsetInBox }
    const dots = (wrapper: ReturnType<typeof mount>) => wrapper.findAll('circle').filter((c) => c.attributes('data-testid') !== 'note-target')

    it('neutral: no degree colors, no b/# markers, no note names', () => {
      const wrapper = mount(ScalePatternDiagram, { props: { ...dorianBase, neutral: true } })
      expect(wrapper.findAll('text')).toHaveLength(0)
      for (const dot of dots(wrapper)) {
        expect(dot.attributes('style')).toBeUndefined()
        expect(dot.classes()).toContain('fill-slate-400')
        expect(dot.attributes('aria-label')).toBe('Nota')
      }
    })

    it('highlightedPosition enlarges exactly one dot, even if another shares its pitch', () => {
      const a = fakeNote({ stringIndex: 2, fret: 2, midi: 52 })
      const b = fakeNote({ stringIndex: 1, fret: 7, midi: 52 })
      const wrapper = mount(ScalePatternDiagram, {
        props: { notes: [a, b], currentMidi: null, rootFret: 3, rootOffsetInBox: 1, neutral: true, highlightedPosition: { stringIndex: 2, fret: 2 } },
      })
      const radii = dots(wrapper).map((d) => d.attributes('r'))
      expect(radii).toEqual(['18', '13'])
      expect(dots(wrapper)[0].classes()).toContain('fill-indigo-500')
    })

    it('positionStates color dots green or red, over the neutral color', () => {
      const [first, second] = notesA
      const wrapper = mount(ScalePatternDiagram, {
        props: {
          ...base,
          neutral: true,
          positionStates: { [`${first.stringIndex}-${first.fret}`]: 'correct', [`${second.stringIndex}-${second.fret}`]: 'incorrect' },
        },
      })
      expect(dots(wrapper)[0].classes()).toContain('fill-emerald-500')
      expect(dots(wrapper)[1].classes()).toContain('fill-rose-500')
      expect(dots(wrapper)[2].classes()).toContain('fill-slate-400')
    })

    it('draws no tap targets unless interactive', () => {
      expect(mount(ScalePatternDiagram, { props: base }).findAll('[data-testid="note-target"]')).toHaveLength(0)
    })

    it('interactive: one large tap target per dot, emitting note-click on click and on Enter', async () => {
      const wrapper = mount(ScalePatternDiagram, { props: { ...base, interactive: true } })
      const targets = wrapper.findAll('[data-testid="note-target"]')
      expect(targets).toHaveLength(notesA.length)
      expect(Number(targets[0].attributes('r'))).toBeGreaterThan(18)
      await targets[0].trigger('click')
      await targets[1].trigger('keydown', { key: 'Enter' })
      expect(wrapper.emitted('note-click')).toEqual([
        [{ stringIndex: notesA[0].stringIndex, fret: notesA[0].fret, midi: notesA[0].midi }],
        [{ stringIndex: notesA[1].stringIndex, fret: notesA[1].fret, midi: notesA[1].midi }],
      ])
    })
  })
})
