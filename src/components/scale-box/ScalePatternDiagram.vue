<script setup lang="ts">
import { computed, watchEffect } from 'vue'
import type { DerivedNote } from './patternNotes'
import { STANDARD_BOX_SIZE } from './pattern'

const props = defineProps<{
  notes: DerivedNote[]
  /** Pitch (midi) to emphasize, or null when nothing is current — every note at this pitch is emphasized, not just one, since the same pitch can legitimately appear twice (see dropRedundantMarginNotes). */
  currentMidi: number | null
  /** The pattern's root fret — anchors the standard 4-fret box, see below. */
  rootFret: number
  /** Row offset (0-3) of the root within the standard box — see ScalePattern.rootOffsetInBox. */
  rootOffsetInBox: number
  /** Labels the standard box's first fret (e.g. "7fr") — needed once the box can sit anywhere on the neck, since the diagram has no other position cue. */
  showFretNumber?: boolean
  /** Every dot in one plain color, with no degree colors and no b/# markers — for a quiz, where they would give the answer away. */
  neutral?: boolean
  /** One exact position to emphasize (bigger, accent color) — unlike currentMidi, never every dot sharing its pitch. */
  highlightedPosition?: { stringIndex: number; fret: number } | null
  /** Feedback colors keyed by positionKey ("stringIndex-fret"); they win over the neutral or degree color. */
  positionStates?: Record<string, 'correct' | 'incorrect'>
  /** Makes every dot tappable, through a hit area much larger than the dot itself. */
  interactive?: boolean
}>()

const emit = defineEmits<{
  'note-click': [note: { stringIndex: number; fret: number; midi: number }]
}>()

const STRING_COUNT = 6
// Sized to fill most of a phone screen's width/height during practice — this
// is the only diagram on screen at that point, unlike ChordDiagram which
// cycles through many in sequence.
const CELL_WIDTH = 48
const CELL_HEIGHT = 54
const TOP_MARGIN = 20
const SIDE_MARGIN = 34
const DOT_RADIUS = 13
// The note to play next is called out by size alone (no border change), so
// it stays readable without relying on a color that must work in both themes.
const CURRENT_DOT_RADIUS = 18
const MARGIN_ROWS = 1 // on each side of the standard box
// Almost half a cell: big enough for a finger on a phone, yet never
// overlapping the neighboring string's target.
const HIT_RADIUS = 22

const DOT_STROKE_WIDTH = 2
const DOT_STROKE_OPACITY = 0.6

// Not a fixed zoom level like ChordDiagram (one chord shown at a time, many
// in sequence): a pattern is static for the whole practice session. The
// window is always exactly "standard box + 1 margin fret on each side" —
// fixed size, so a pattern with a stretch note (reaching outside the 4-fret
// box) looks visibly different from a mistake, not from a shape that keeps
// resizing. Anchored on the root fret (not on the notes' own min/max): only
// the root tells us WHICH side is "standard" vs "stretch" when a pattern
// spans more than 4 frets. Where exactly the root sits within that box
// (rootOffsetInBox) varies per shape — e.g. root on row 2 vs row 4 — so it
// comes from the pattern, not a fixed assumption here.
const standardBoxStart = computed(() => props.rootFret - props.rootOffsetInBox)
const fretStart = computed(() => Math.max(0, standardBoxStart.value - MARGIN_ROWS))
const showsNut = computed(() => fretStart.value === 0)
// Normally always 6 rows (1 margin + 4 standard + 1 margin); clipped only
// when the box reaches the nut, since there's no fret below 0 to reserve.
const windowSize = computed(() => standardBoxStart.value + STANDARD_BOX_SIZE + MARGIN_ROWS - fretStart.value)
// The bottom margin row only exists if it wasn't clipped away at the nut
// (see fretStart above); the top margin row is always the window's last row.
const hasBottomMargin = computed(() => standardBoxStart.value - MARGIN_ROWS >= 0)
const marginRowIndices = computed(() => {
  const rows: number[] = []
  if (hasBottomMargin.value) rows.push(0)
  rows.push(windowSize.value - 1)
  return rows
})

const stringIndices = computed(() => Array.from({ length: STRING_COUNT }, (_, i) => i))
const fretLineIndices = computed(() => Array.from({ length: windowSize.value + 1 }, (_, i) => i))

const boardWidth = computed(() => (STRING_COUNT - 1) * CELL_WIDTH)
const boardHeight = computed(() => windowSize.value * CELL_HEIGHT)
const svgWidth = computed(() => SIDE_MARGIN * 2 + boardWidth.value)
const svgHeight = computed(() => TOP_MARGIN + boardHeight.value + 8)

function stringX(stringIndex: number): number {
  return SIDE_MARGIN + stringIndex * CELL_WIDTH
}
function fretLineY(lineIndex: number): number {
  return TOP_MARGIN + lineIndex * CELL_HEIGHT
}
/** Every fret gets its own full cell — including fretStart — so the dot always sits centered between two fret wires, never on one. */
function fretDotY(fret: number): number {
  return fretLineY(fret - fretStart.value) + CELL_HEIGHT / 2
}

function positionKey(note: { stringIndex: number; fret: number }): string {
  return `${note.stringIndex}-${note.fret}`
}

function isHighlighted(note: DerivedNote): boolean {
  const target = props.highlightedPosition
  return !!target && target.stringIndex === note.stringIndex && target.fret === note.fret
}

function dotRadius(note: DerivedNote): number {
  return note.midi === props.currentMidi || isHighlighted(note) ? CURRENT_DOT_RADIUS : DOT_RADIUS
}

const STATE_CLASSES = { correct: 'fill-emerald-500', incorrect: 'fill-rose-500' } as const

/** A Tailwind fill class for quiz colors, or null to keep the degree color (inline style). */
function dotFillClass(note: DerivedNote): string | null {
  const state = props.positionStates?.[positionKey(note)]
  if (state) return STATE_CLASSES[state]
  if (isHighlighted(note)) return 'fill-indigo-500'
  if (props.neutral) return 'fill-slate-400 dark:fill-slate-500'
  return null
}

// Drawn after (so on top of) every dot. An empty list rather than a v-if
// keeps the markup of non-interactive diagrams exactly as it was.
const hitTargets = computed(() => (props.interactive ? props.notes : []))

function onNoteClick(note: DerivedNote): void {
  emit('note-click', { stringIndex: note.stringIndex, fret: note.fret, midi: note.midi })
}

// Defensive: a note outside the 6-fret window means the pattern's hard-coded
// positions don't agree with its own root — a data-authoring bug to flag,
// not something to crash the UI over.
watchEffect(() => {
  const outOfRange = props.notes.filter((n) => n.fret < fretStart.value || n.fret > fretStart.value + windowSize.value - 1)
  if (outOfRange.length > 0) {
    console.warn('[ScalePatternDiagram] note(s) outside the 6-fret window around the root:', outOfRange)
  }
})
</script>

<template>
  <div class="flex justify-center">
  <svg
    :viewBox="`0 0 ${svgWidth} ${svgHeight}`"
    :style="{ width: `${svgWidth}px`, maxWidth: '100%', height: 'auto' }"
    class="select-none"
    role="img"
    aria-label="Posizione della scala sul manico"
  >
    <rect
      v-for="row in marginRowIndices"
      :key="`margin-${row}`"
      :x="SIDE_MARGIN"
      :y="fretLineY(row)"
      :width="boardWidth"
      :height="CELL_HEIGHT"
      class="fill-slate-200 dark:fill-slate-700"
    />

    <line
      v-for="i in fretLineIndices"
      :key="`fret-${i}`"
      :x1="SIDE_MARGIN"
      :x2="SIDE_MARGIN + boardWidth"
      :y1="fretLineY(i)"
      :y2="fretLineY(i)"
      class="stroke-slate-500 dark:stroke-slate-400"
      :stroke-width="i === 0 && showsNut ? 5 : 1.5"
    />

    <line
      v-for="i in stringIndices"
      :key="`string-${i}`"
      :x1="stringX(i)"
      :x2="stringX(i)"
      :y1="fretLineY(0)"
      :y2="fretLineY(windowSize)"
      class="stroke-slate-400 dark:stroke-slate-500"
      stroke-width="1.5"
    />

    <text
      v-if="showFretNumber"
      :x="SIDE_MARGIN - 8"
      :y="fretDotY(standardBoxStart)"
      text-anchor="end"
      dominant-baseline="central"
      font-size="12"
      class="fill-slate-500 dark:fill-slate-400"
      data-testid="fret-number"
    >{{ standardBoxStart }}fr</text>

    <template v-for="note in notes" :key="`${note.stringIndex}-${note.fret}`">
      <circle
        :cx="stringX(note.stringIndex)"
        :cy="fretDotY(note.fret)"
        :r="dotRadius(note)"
        :style="dotFillClass(note) ? undefined : { fill: note.color }"
        :stroke-width="DOT_STROKE_WIDTH"
        :stroke-opacity="DOT_STROKE_OPACITY"
        :class="['stroke-white dark:stroke-slate-950', dotFillClass(note)]"
        :aria-label="neutral ? 'Nota' : note.noteName"
      />
      <!-- Marks a flattened (e.g. Dorian's b3/b7) or raised (Lydian's #4) degree without touching its color, which stays keyed to the plain degree number.
           White fill with a black outline (via stroke + paint-order) keeps the sign legible against any of the 7 degree colors. -->
      <text
        v-if="!neutral && (note.flat || note.sharp)"
        :x="stringX(note.stringIndex)"
        :y="fretDotY(note.fret)"
        text-anchor="middle"
        dominant-baseline="central"
        class="pointer-events-none select-none"
        font-size="13"
        font-weight="bold"
        fill="white"
        stroke="black"
        stroke-width="3"
        paint-order="stroke"
      >{{ note.flat ? 'b' : '#' }}</text>
    </template>

    <circle
      v-for="note in hitTargets"
      :key="`target-${note.stringIndex}-${note.fret}`"
      :cx="stringX(note.stringIndex)"
      :cy="fretDotY(note.fret)"
      :r="HIT_RADIUS"
      fill="transparent"
      class="cursor-pointer outline-none"
      role="button"
      tabindex="0"
      aria-label="Tocca questa nota"
      data-testid="note-target"
      @click="onNoteClick(note)"
      @keydown.enter.prevent="onNoteClick(note)"
    />
  </svg>
  </div>
</template>
