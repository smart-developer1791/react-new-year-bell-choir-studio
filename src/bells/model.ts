export const timbres = { bronze: 'Cast bronze', silver: 'Silver chime', glass: 'Frosted glass' } as const
export const colors = ['#e9ad70', '#e7cc7c', '#9cddab', '#77ced7', '#a8aff3', '#e5a4ce'] as const
export const keys = ['A', 'S', 'D', 'F', 'G', 'H'] as const
export type Timbre = keyof typeof timbres
export type Level = 0 | 1 | 2
export type Meter = 12 | 16
export type Bars = 1 | 2 | 4
export type Bell = { note: number; timbre: Timbre; gain: number; pan: number; muted: boolean; solo: boolean; beats: Level[][] }
export type Score = {
  title: string; greeting: string; bpm: number; steps: Meter; bars: Bars; swing: number; space: number;
  loop: boolean; remix: boolean; bells: Bell[]
}

export const levels = ['Off', 'Hit', 'Accent'] as const
export const limit = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n))
export const frequency = (midi: number) => 440 * 2 ** ((midi - 69) / 12)
const notes = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B']
export const pitchName = (midi: number) => notes[midi % 12] + (Math.floor(midi / 12) - 1)

type Hit = [step: number, bell: number, accent?: 2]

function choir(pitches: number[], types: Timbre[], beats: Hit[][], steps: Meter): Bell[] {
  return pitches.map((note, index) => ({
    note,
    timbre: types[index],
    gain: index === 0 ? .7 : .78,
    pan: [-.49, .43, -.31, .29, -.14, .11][index],
    muted: false, solo: false,
    beats: beats.map(bar => Array.from({ length: steps }, (_, step): Level => {
      const hit = bar.find(([at, bell]) => at === step && bell === index)
      return hit ? hit[2] ?? 1 : 0
    })),
  }))
}

const first: Hit[][] = [
  [[0, 0, 2], [0, 2], [0, 4], [3, 5], [4, 1], [4, 4], [6, 3], [8, 2, 2], [8, 1], [10, 4], [12, 3], [14, 2]],
  [[0, 0], [0, 4], [2, 5, 2], [4, 4], [5, 3], [8, 1, 2], [8, 2], [10, 3], [12, 0], [12, 4, 2], [14, 5]],
]

export const defaultScore: Score = {
  title: 'Midnight Carol',
  greeting: 'May the new year ring in bright.',
  bpm: 86, steps: 16, bars: 2, swing: .12, space: .34, loop: true, remix: false,
  bells: choir([60, 64, 67, 69, 72, 76], ['bronze', 'bronze', 'silver', 'silver', 'glass', 'glass'], first, 16),
}

export const presets: Score[] = [
  defaultScore,
  {
    ...defaultScore, title: 'Winter Waltz', bpm: 76, steps: 12, bars: 2, swing: .04, space: .52,
    bells: choir([57, 60, 64, 67, 69, 72], ['bronze', 'bronze', 'bronze', 'silver', 'glass', 'glass'], [
      [[0, 0, 2], [0, 4], [3, 5], [4, 1], [4, 2], [7, 4], [8, 2], [8, 3], [10, 2]],
      [[0, 0, 2], [0, 3], [2, 4], [4, 1], [4, 5, 2], [6, 4], [8, 2], [8, 3], [10, 2]],
    ], 12),
  },
  {
    ...defaultScore, title: 'Silver Rounds', bpm: 108, steps: 16, bars: 2, swing: .31, space: .25,
    bells: choir([62, 66, 69, 71, 74, 78], ['bronze', 'silver', 'silver', 'silver', 'glass', 'glass'], [
      [[0, 0, 2], [0, 4], [2, 2], [4, 5], [4, 1], [7, 3], [8, 2, 2], [10, 4], [12, 0], [12, 3], [15, 2]],
      [[0, 4, 2], [0, 0], [2, 5], [4, 3], [6, 2], [8, 4], [8, 1], [10, 5], [12, 2, 2], [12, 0]],
    ], 16),
  },
  {
    ...defaultScore, title: 'Untitled Choir',
    bells: choir([60, 64, 67, 69, 72, 76], ['bronze', 'bronze', 'silver', 'silver', 'glass', 'glass'], [[], []], 16),
  },
]

export function record(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {}
}

function text(value: unknown, fallback: string, length: number) {
  return typeof value === 'string' ? Array.from(value.replace(/\s+/gu, ' ').trim()).slice(0, length).join('') || fallback : fallback
}

function number(value: unknown, fallback: number, min: number, max: number) {
  return typeof value === 'number' && Number.isFinite(value) ? limit(value, min, max) : fallback
}

export function normalize(value: unknown): Score {
  const raw = record(value)
  const steps = raw.steps === 12 ? 12 : 16
  const bars = raw.bars === 1 || raw.bars === 4 ? raw.bars : 2
  const bells = Array.isArray(raw.bells) ? raw.bells : defaultScore.bells
  return {
    title: text(raw.title, defaultScore.title, 64),
    greeting: typeof raw.greeting === 'string' ? text(raw.greeting, '', 110) : defaultScore.greeting,
    bpm: Math.round(number(raw.bpm, defaultScore.bpm, 48, 168)),
    steps, bars,
    swing: number(raw.swing, defaultScore.swing, 0, .4),
    space: number(raw.space, defaultScore.space, 0, .78),
    loop: raw.loop !== false,
    remix: raw.remix === true,
    bells: Array.from({ length: colors.length }, (_, index): Bell => {
      const data = record(bells[index])
      const fallback = defaultScore.bells[index]
      const pattern = Array.isArray(data.beats) ? data.beats : []
      return {
        note: Math.round(number(data.note, fallback.note, 48, 88)),
        timbre: typeof data.timbre === 'string' && Object.hasOwn(timbres, data.timbre) ? data.timbre as Timbre : fallback.timbre,
        gain: number(data.gain, fallback.gain, 0, 1),
        pan: number(data.pan, fallback.pan, -1, 1),
        muted: data.muted === true,
        solo: data.solo === true,
        beats: Array.from({ length: bars }, (_, bar) => Array.from({ length: steps }, (_, step): Level => {
          const value = Array.isArray(pattern[bar]) ? pattern[bar][step] : 0
          return value === 1 || value === 2 ? value : 0
        })),
      }
    }),
  }
}

export function chordAt(score: Score, pulse: number) {
  const tick = pulse % (score.steps * score.bars)
  const bar = Math.floor(tick / score.steps)
  const step = tick % score.steps
  const solo = score.bells.some(bell => bell.solo && !bell.muted)
  return score.bells.flatMap((bell, index) => {
    const level = bell.beats[bar][step]
    return level && !bell.muted && (!solo || bell.solo) && bell.gain > 0 ? [{ bell, index, level }] : []
  })
}
