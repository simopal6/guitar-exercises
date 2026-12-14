import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import QuizQuestion from '../QuizQuestion.vue'
import ScalePatternDiagram from '../../../../components/scale-box/ScalePatternDiagram.vue'
import { positionKey, quizShape, rootOccurrences, type ModeQuizQuestion } from '../../modeQuestion'

const shape = quizShape('e')
const dorianRoots = rootOccurrences(shape, 2)

const choiceQuestion: ModeQuizQuestion = {
  direction: 'position-to-mode',
  shape,
  degree: 2,
  highlighted: { stringIndex: dorianRoots[0].stringIndex, fret: dorianRoots[0].fret },
  choices: [4, 2, 6, 1],
  correctIndex: 1,
}

const tapQuestion: ModeQuizQuestion = {
  direction: 'mode-to-position',
  shape,
  degree: 2,
  targets: dorianRoots.map(positionKey),
}

const base = { answered: false, selectedIndex: null, positionStates: {} }

describe('QuizQuestion', () => {
  it('position-to-mode: a neutral diagram with one highlighted note, and 4 mode names', async () => {
    const wrapper = mount(QuizQuestion, { props: { ...base, question: choiceQuestion } })
    const diagram = wrapper.findComponent(ScalePatternDiagram)
    expect(diagram.props('neutral')).toBe(true)
    expect(diagram.props('interactive')).toBe(false)
    expect(diagram.props('highlightedPosition')).toEqual(choiceQuestion.highlighted)
    const answers = wrapper.findAll('button')
    expect(answers.map((b) => b.text())).toEqual(['Lydian', 'Dorian', 'Aeolian', 'Ionian'])
    await answers[2].trigger('click')
    expect(wrapper.emitted('choose')).toEqual([[2]])
  })

  it('position-to-mode: after answering, the right answer is green and the wrong pick red', () => {
    const wrapper = mount(QuizQuestion, { props: { ...base, question: choiceQuestion, answered: true, selectedIndex: 0 } })
    const answers = wrapper.findAll('button')
    expect(answers[1].classes()).toContain('border-emerald-500')
    expect(answers[0].classes()).toContain('border-rose-500')
    expect(answers.every((b) => b.attributes('disabled') !== undefined)).toBe(true)
  })

  it('mode-to-position: the mode name, a tappable neutral diagram and no answer list', async () => {
    const wrapper = mount(QuizQuestion, { props: { ...base, question: tapQuestion } })
    expect(wrapper.get('[data-testid="mode-name"]').text()).toBe('Dorian')
    expect(wrapper.findAll('button')).toHaveLength(0)
    const diagram = wrapper.findComponent(ScalePatternDiagram)
    expect(diagram.props('neutral')).toBe(true)
    expect(diagram.props('highlightedPosition')).toBeNull()
    const targets = wrapper.findAll('[data-testid="note-target"]')
    expect(targets).toHaveLength(shape.notes.length)
    await targets[0].trigger('click')
    expect(wrapper.emitted('tap')).toEqual([[{ stringIndex: shape.notes[0].stringIndex, fret: shape.notes[0].fret }]])
  })

  it('mode-to-position: no more tapping once answered, feedback passed to the diagram', () => {
    const states = { [tapQuestion.targets[0]]: 'correct' as const }
    const wrapper = mount(QuizQuestion, { props: { ...base, question: tapQuestion, answered: true, positionStates: states } })
    expect(wrapper.findAll('[data-testid="note-target"]')).toHaveLength(0)
    expect(wrapper.findComponent(ScalePatternDiagram).props('positionStates')).toEqual(states)
  })
})
