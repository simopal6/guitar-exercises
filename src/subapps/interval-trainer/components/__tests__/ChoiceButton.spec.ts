import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import ChoiceButton from '../ChoiceButton.vue'
import type { FaceValue } from '../../../../engine/types'

const STATES = ['idle', 'selected', 'correct', 'incorrect'] as const

const textChoice: FaceValue = { face: 'semitones', value: 3 }
const shapeChoice: FaceValue = {
  face: 'shape',
  value: {
    rootPosition: { stringIndex: 0, fret: 3 },
    targetPosition: { stringIndex: 1, fret: 5 },
    semitones: 7,
    intervalName: 'Perfect Fifth',
  },
}

// Locks the rendered markup, so moving the generic button out of this
// sub-app can't change how the interval answers look.
describe('ChoiceButton', () => {
  for (const state of STATES) {
    it(`renders a text choice, state ${state}`, () => {
      expect(mount(ChoiceButton, { props: { choice: textChoice, state } }).html()).toMatchSnapshot()
    })
    it(`renders a shape choice, state ${state}, disabled`, () => {
      expect(mount(ChoiceButton, { props: { choice: shapeChoice, state, disabled: true } }).html()).toMatchSnapshot()
    })
  }

  it('emits click', async () => {
    const wrapper = mount(ChoiceButton, { props: { choice: textChoice, state: 'idle' } })
    await wrapper.trigger('click')
    expect(wrapper.emitted('click')).toHaveLength(1)
  })
})
