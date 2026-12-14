<script setup lang="ts">
import { DURATIONS } from '../composables/useModeQuiz'
import { ALL_DEGREES, CHOICE_COUNT, modeName } from '../modeQuestion'
import { MAJOR_SHAPES } from '../../../components/scale-box/majorShapes'
import type { ShapeSelection } from '../selectionStore'

defineProps<{
  shapeSelection: ShapeSelection
  selectedDegrees: number[]
  durationSeconds: number
  bestScore: number
  canStart: boolean
}>()

const emit = defineEmits<{
  'set-shapes': [selection: ShapeSelection]
  'toggle-degree': [degree: number]
  'reset-degrees': []
  'set-duration': [seconds: number]
  start: []
}>()

const SHAPE_OPTIONS: { id: ShapeSelection; label: string }[] = [
  ...MAJOR_SHAPES.map((s) => ({ id: s.id, label: s.label })),
  { id: 'both', label: 'Entrambe' },
]

const PILL_COLORS = {
  indigo: 'border-indigo-500 bg-indigo-500 text-white',
  amber: 'border-amber-500 bg-amber-500 text-white',
} as const

function pillClass(active: boolean, activeColor: keyof typeof PILL_COLORS): string {
  if (!active) {
    return 'border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
  }
  return PILL_COLORS[activeColor]
}
</script>

<template>
  <div class="flex flex-col gap-6">
    <div>
      <p class="mb-2 text-sm font-medium text-slate-500 dark:text-slate-400">Forme</p>
      <div class="flex flex-wrap gap-2">
        <button
          v-for="option in SHAPE_OPTIONS"
          :key="option.id"
          type="button"
          class="rounded-full border px-3 py-1.5 text-sm font-medium transition-colors"
          :class="pillClass(option.id === shapeSelection, 'indigo')"
          :aria-pressed="option.id === shapeSelection"
          @click="emit('set-shapes', option.id)"
        >
          {{ option.label }}
        </button>
      </div>
    </div>

    <div>
      <p class="mb-2 text-sm font-medium text-slate-500 dark:text-slate-400">Modi</p>
      <div class="grid grid-cols-2 gap-x-4 gap-y-1.5">
        <label
          v-for="degree in ALL_DEGREES"
          :key="degree"
          class="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300"
        >
          <input
            type="checkbox"
            :checked="selectedDegrees.includes(degree)"
            @change="emit('toggle-degree', degree)"
          />
          {{ modeName(degree) }}
        </label>
      </div>
      <button
        type="button"
        class="mt-2 text-left text-sm font-medium text-slate-500 underline-offset-2 hover:underline dark:text-slate-400"
        @click="emit('reset-degrees')"
      >
        Ripristina default
      </button>
    </div>

    <div>
      <p class="mb-2 text-sm font-medium text-slate-500 dark:text-slate-400">Durata</p>
      <div class="flex flex-wrap gap-2">
        <button
          v-for="d in DURATIONS"
          :key="d.seconds"
          type="button"
          class="rounded-full border px-3 py-1.5 text-sm font-medium transition-colors"
          :class="pillClass(d.seconds === durationSeconds, 'amber')"
          @click="emit('set-duration', d.seconds)"
        >
          {{ d.label }}
        </button>
      </div>
    </div>

    <p class="text-sm text-slate-500 dark:text-slate-400">
      Record attuale: <span class="font-semibold text-slate-800 dark:text-slate-100">{{ bestScore }}</span>
    </p>

    <p v-if="!canStart" class="text-sm text-amber-600 dark:text-amber-400">
      Seleziona almeno {{ CHOICE_COUNT }} modi per iniziare.
    </p>

    <button
      type="button"
      class="rounded-xl bg-indigo-600 px-4 py-3 text-center font-semibold text-white hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
      :disabled="!canStart"
      @click="emit('start')"
    >
      Inizia
    </button>
  </div>
</template>
