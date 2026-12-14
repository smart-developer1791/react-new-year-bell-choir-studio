import { limit, type Score } from './model.ts'

type Clock = Pick<Score, 'bpm' | 'swing' | 'steps' | 'bars'>
export const stepLength = (clock: Clock) => 60 / clock.bpm / 4
export const tickTime = (clock: Clock, tick: number) => (tick + (tick % 2 ? clock.swing : 0)) * stepLength(clock)
export const phraseLength = (clock: Clock) => clock.steps * clock.bars

export function playbackFrame(clock: Clock, elapsed: number) {
  const phase = Math.max(0, elapsed) / stepLength(clock)
  const pair = Math.floor(phase / 2)
  const intoPair = phase - pair * 2
  const threshold = 1 + clock.swing
  const second = intoPair >= threshold
  const tick = pair * 2 + Number(second)
  const intoStep = second ? (intoPair - threshold) / (2 - threshold) : intoPair / threshold
  const within = tick % phraseLength(clock)
  return {
    tick, phase: limit(intoStep, 0, 1), loop: Math.floor(tick / phraseLength(clock)),
    step: within % clock.steps, bar: Math.floor(within / clock.steps),
  }
}

export type BellFrame = ReturnType<typeof playbackFrame>
