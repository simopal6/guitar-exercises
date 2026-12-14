import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import QuizSetup from '../QuizSetup.vue'

const baseProps = {
  shapeSelection: 'both' as const,
  selectedDegrees: [1, 2, 3, 4, 5, 6, 7],
  durationSeconds: 60,
  bestScore: 7,
  canStart: true,
}

const button = (wrapper: ReturnType<typeof mount>, label: string) => wrapper.findAll('button').find((b) => b.text() === label)!

describe('QuizSetup', () => {
  it('offers the two major shapes or both, no pentatonic', () => {
    const wrapper = mount(QuizSetup, { props: baseProps })
    expect(button(wrapper, 'Entrambe').attributes('aria-pressed')).toBe('true')
    expect(button(wrapper, 'Scala maggiore (3)').attributes('aria-pressed')).toBe('false')
    expect(button(wrapper, 'Scala maggiore (10)').exists()).toBe(true)
    expect(wrapper.text()).not.toContain('Pentatonica')
  })

  it('emits the shape selection', async () => {
    const wrapper = mount(QuizSetup, { props: baseProps })
    await button(wrapper, 'Scala maggiore (10)').trigger('click')
    expect(wrapper.emitted('set-shapes')).toEqual([['a']])
  })

  it('shows 7 mode checkboxes, emitting toggle-degree and reset-degrees', async () => {
    const wrapper = mount(QuizSetup, { props: { ...baseProps, selectedDegrees: [1, 2, 3, 5] } })
    const boxes = wrapper.findAll('input[type="checkbox"]')
    expect(boxes).toHaveLength(7)
    expect(wrapper.text()).toContain('Locrian')
    expect((boxes[3].element as HTMLInputElement).checked).toBe(false)
    await boxes[3].trigger('change')
    expect(wrapper.emitted('toggle-degree')).toEqual([[4]])
    await button(wrapper, 'Ripristina default').trigger('click')
    expect(wrapper.emitted('reset-degrees')).toHaveLength(1)
  })

  it('shows the record, and warns + disables Inizia below 4 modes', () => {
    expect(mount(QuizSetup, { props: baseProps }).text()).toContain('Record attuale: 7')
    const wrapper = mount(QuizSetup, { props: { ...baseProps, selectedDegrees: [1, 2, 3], canStart: false } })
    expect(wrapper.text()).toContain('Seleziona almeno 4 modi per iniziare.')
    expect(button(wrapper, 'Inizia').attributes('disabled')).toBeDefined()
  })
})
