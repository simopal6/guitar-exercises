<script setup lang="ts">
import ScalePatternDiagram from '../../../components/scale-box/ScalePatternDiagram.vue'
import AnswerButton, { type AnswerState } from '../../../components/quiz/AnswerButton.vue'
import { modeName, type ModeQuizQuestion, type QuizPosition } from '../modeQuestion'

const props = defineProps<{
  question: ModeQuizQuestion
  answered: boolean
  selectedIndex: number | null
  positionStates: Record<string, 'correct' | 'incorrect'>
}>()

const emit = defineEmits<{
  choose: [index: number]
  tap: [position: QuizPosition]
}>()

function choiceState(index: number): AnswerState {
  if (props.question.direction !== 'position-to-mode' || !props.answered) return 'idle'
  if (index === props.question.correctIndex) return 'correct'
  if (index === props.selectedIndex) return 'incorrect'
  return 'idle'
}
</script>

<template>
  <div class="flex flex-col gap-4">
    <div class="rounded-2xl bg-white p-4 text-center shadow-sm dark:bg-slate-900">
      <p class="text-sm uppercase tracking-wide text-slate-400">
        {{ question.direction === 'position-to-mode' ? 'Di che modo è questa fondamentale?' : 'Tocca una fondamentale del modo' }}
      </p>
      <p
        v-if="question.direction === 'mode-to-position'"
        class="mt-1 text-3xl font-semibold text-slate-900 dark:text-slate-50"
        data-testid="mode-name"
      >
        {{ modeName(question.degree) }}
      </p>
      <p class="mt-1 text-sm text-slate-500 dark:text-slate-400">{{ question.shape.label }}</p>
      <div class="mt-3">
        <ScalePatternDiagram
          :notes="question.shape.notes"
          :current-midi="null"
          :root-fret="question.shape.rootFret"
          :root-offset-in-box="question.shape.rootOffsetInBox"
          neutral
          :highlighted-position="question.direction === 'position-to-mode' ? question.highlighted : null"
          :position-states="positionStates"
          :interactive="question.direction === 'mode-to-position' && !answered"
          @note-click="emit('tap', { stringIndex: $event.stringIndex, fret: $event.fret })"
        />
      </div>
    </div>

    <div v-if="question.direction === 'position-to-mode'" class="flex flex-col gap-3">
      <AnswerButton
        v-for="(degree, index) in question.choices"
        :key="degree"
        :state="choiceState(index)"
        :disabled="answered"
        layout="text-left text-lg"
        @click="emit('choose', index)"
      >
        {{ modeName(degree) }}
      </AnswerButton>
    </div>
  </div>
</template>
