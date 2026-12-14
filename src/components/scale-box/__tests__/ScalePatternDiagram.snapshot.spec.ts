import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import ScalePatternDiagram from '../ScalePatternDiagram.vue'
import { DORIAN_SCALE, STANDARD_TUNING, diatonicTriad } from '../../../theory'
import { derivePatternNotes } from '../patternNotes'
import { PATTERNS } from '../../../subapps/scale-trainer/patterns'
import { keyBox, modeBoxNotes } from '../../../subapps/mode-improv/modeBox'

// Guards against regressions in how the existing sub-apps draw the diagram:
// any new, optional feature must leave these renders byte-for-byte unchanged.
describe('ScalePatternDiagram, as the existing sub-apps draw it', () => {
  it('scale trainer: Dorian on "Scala maggiore (3)", with flats and a current note', () => {
    const pattern = PATTERNS.find((p) => p.id === 'major-e-shape-dorian')!
    const notes = derivePatternNotes(pattern, DORIAN_SCALE, STANDARD_TUNING).sort((a, b) => a.midi - b.midi)
    const wrapper = mount(ScalePatternDiagram, {
      props: { notes, currentMidi: notes[3].midi, rootFret: pattern.root.fret, rootOffsetInBox: pattern.rootOffsetInBox },
    })
    expect(wrapper.html()).toMatchSnapshot()
  })

  it('Modi: key C, IV (Lydian) on the A-shape, with the fret number', () => {
    const box = keyBox(0, 'a')
    const notes = modeBoxNotes(box, 4, diatonicTriad(0, 4).root)
    const wrapper = mount(ScalePatternDiagram, {
      props: { notes, currentMidi: null, rootFret: box.keyFret, rootOffsetInBox: box.rootOffsetInBox, showFretNumber: true },
    })
    expect(wrapper.html()).toMatchSnapshot()
  })
})
