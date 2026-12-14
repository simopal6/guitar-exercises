<script setup lang="ts">
import type { FaceValue } from '../../../engine/types'
import AnswerButton, { type AnswerState } from '../../../components/quiz/AnswerButton.vue'
import { faceValueLabel } from '../format'
import ShapeFretboard from './ShapeFretboard.vue'

withDefaults(
  defineProps<{
    choice: FaceValue
    state: AnswerState
    disabled?: boolean
  }>(),
  { disabled: false },
)
</script>

<template>
  <AnswerButton
    :state="state"
    :disabled="disabled"
    :layout="choice.face === 'shape' ? 'flex justify-center' : 'text-left text-lg'"
  >
    <ShapeFretboard v-if="choice.face === 'shape'" :shape="choice.value" />
    <template v-else>{{ faceValueLabel(choice) }}</template>
  </AnswerButton>
</template>
