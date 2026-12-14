<script setup lang="ts">
import { useModeQuiz } from './composables/useModeQuiz'
import QuizSetup from './components/QuizSetup.vue'
import QuizQuestion from './components/QuizQuestion.vue'
import SessionResult from '../../components/quiz/SessionResult.vue'
import { formatElapsed } from '../../components/elapsedTime'

const {
  durationSeconds,
  shapeSelection,
  selectedDegrees,
  canStart,
  phase,
  remainingSeconds,
  score,
  bestScore,
  isNewBest,
  currentQuestion,
  answered,
  selectedIndex,
  positionStates,
  setDuration,
  setShapeSelection,
  toggleDegree,
  resetDegrees,
  start,
  answerChoice,
  tapPosition,
  reset,
} = useModeQuiz()
</script>

<template>
  <div class="mx-auto flex max-w-md flex-col gap-6 px-4 pb-8 pt-8">
    <header class="flex items-center justify-between">
      <h1 class="text-xl font-semibold">Quiz modi</h1>
      <div v-if="phase === 'running'" class="text-sm text-slate-500 dark:text-slate-400">
        <span class="font-mono text-base font-semibold text-slate-800 dark:text-slate-100">{{
          formatElapsed(remainingSeconds)
        }}</span>
        · Punteggio <span class="font-semibold text-slate-800 dark:text-slate-100">{{ score }}</span>
      </div>
    </header>

    <QuizSetup
      v-if="phase === 'setup'"
      :shape-selection="shapeSelection"
      :selected-degrees="selectedDegrees"
      :duration-seconds="durationSeconds"
      :best-score="bestScore"
      :can-start="canStart"
      @set-shapes="setShapeSelection"
      @toggle-degree="toggleDegree"
      @reset-degrees="resetDegrees"
      @set-duration="setDuration"
      @start="start"
    />

    <template v-else-if="phase === 'running' && currentQuestion">
      <QuizQuestion
        :question="currentQuestion"
        :answered="answered"
        :selected-index="selectedIndex"
        :position-states="positionStates"
        @choose="answerChoice"
        @tap="tapPosition"
      />
      <button
        type="button"
        class="text-center text-sm font-medium text-slate-500 underline-offset-2 hover:underline dark:text-slate-400"
        @click="reset"
      >
        Interrompi esercizio
      </button>
    </template>

    <SessionResult
      v-else-if="phase === 'finished'"
      :score="score"
      :best-score="bestScore"
      :is-new-best="isNewBest"
      @play-again="start"
      @change-settings="reset"
    />
  </div>
</template>
