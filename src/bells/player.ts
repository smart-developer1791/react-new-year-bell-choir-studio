import { chordAt, type Score } from './model'
import { makeSound } from './synth'
import { phraseLength, playbackFrame, tickTime, type BellFrame } from './timing'

export type State = 'ready' | 'starting' | 'playing' | 'paused' | 'complete'
type Listeners = {
  state: (state: State) => void
  frame: (frame: BellFrame) => void
  phrase: (cycle: number) => void
  error: (message: string) => void
}

export function createPlayer(initial: Score, events: Listeners) {
  let score = initial
  let context: AudioContext | undefined
  let sound: ReturnType<typeof makeSound> | undefined
  let volume = .74
  let state: State = 'ready'
  let origin = 0
  let elapsed = 0
  let queued = 0
  let cycle = 0
  let timer = 0
  let animation = 0
  let generation = 0
  let disposed = false

  function setState(next: State) {
    if (state !== next) { state = next; events.state(next) }
  }

  async function activate() {
    if (!window.AudioContext) throw new Error('Audio playback is unavailable in this browser.')
    context ??= new AudioContext()
    if (context.state !== 'running') await context.resume()
    if (disposed || context.state !== 'running') throw new Error('Audio could not start. Press Play again to retry.')
    sound ??= makeSound(context)
    sound.mix(volume, score.space)
    return { context, sound }
  }

  function cancel() {
    if (timer) window.clearInterval(timer)
    if (animation) cancelAnimationFrame(animation)
    timer = animation = 0
  }

  function fill() {
    if (state !== 'playing' || !context || !sound) return
    const now = context.currentTime
    const limit = phraseLength(score)
    // Audio events use the audio clock while the timer supplies short batches in advance.
    while ((score.loop || queued < limit) && origin + tickTime(score, queued) < now + .137) {
      const when = origin + tickTime(score, queued)
      if (when >= now - .031) for (const { bell, level } of chordAt(score, queued)) {
        sound.strike(bell, level, Math.max(now, when))
      }
      queued++
      if (when < now - .8) queued = Math.max(queued, playbackFrame(score, now - origin - .14).tick)
    }
  }

  function animate() {
    if (state !== 'playing' || !context) return
    const clock = context.currentTime - origin
    if (clock < 0) {
      animation = requestAnimationFrame(animate)
      return
    }
    const frame = playbackFrame(score, clock)
    const end = tickTime(score, phraseLength(score))
    if (!score.loop && clock >= end) {
      cancel()
      elapsed = 0
      cycle = 0
      setState('complete')
      events.frame(playbackFrame(score, 0))
      events.phrase(1)
      return
    }
    if (frame.loop > cycle) {
      cycle = frame.loop
      events.phrase(cycle)
    }
    events.frame(frame)
    if (state === 'playing') animation = requestAnimationFrame(animate)
  }

  function pause() {
    generation++
    if (state === 'playing' && context) elapsed = Math.max(0, context.currentTime - origin)
    cancel()
    sound?.stop()
    if (state === 'playing' || state === 'starting') setState('paused')
  }

  function reset() {
    pause()
    elapsed = 0
    cycle = 0
    setState('ready')
    events.frame(playbackFrame(score, 0))
  }

  return {
    get state() { return state },
    async play() {
      if (state === 'playing' || state === 'starting' || disposed) return
      const token = ++generation
      setState('starting')
      try {
        const audio = await activate()
        if (token !== generation) return
        audio.sound.prepare(score.bells)
        const frame = playbackFrame(score, elapsed)
        cycle = frame.loop
        queued = elapsed ? frame.tick + 1 : 0
        origin = audio.context.currentTime + .048 - elapsed
        setState('playing')
        fill()
        timer = window.setInterval(fill, 26)
        animation = requestAnimationFrame(animate)
      } catch (problem) {
        if (token !== generation) return
        setState('ready')
        events.error(problem instanceof Error ? problem.message : 'Audio could not start.')
      }
    },
    pause,
    reset,
    async strike(index: number, level: 1 | 2 = 2) {
      try {
        const audio = await activate()
        if (disposed) return
        const bell = score.bells[index]
        if (bell) audio.sound.strike(bell, level, audio.context.currentTime + .012)
      } catch (problem) {
        if (!disposed) events.error(problem instanceof Error ? problem.message : 'The bell could not ring.')
      }
    },
    update(next: Score) {
      const clockChanged = score.bpm !== next.bpm || score.steps !== next.steps || score.swing !== next.swing ||
        score.bars !== next.bars || score.loop !== next.loop
      score = next
      if (clockChanged) reset()
      sound?.mix(volume, score.space)
    },
    volume(value: number) {
      volume = value
      sound?.mix(volume, score.space)
    },
    destroy() {
      disposed = true
      generation++
      cancel()
      sound?.destroy()
      if (context && context.state !== 'closed') void context.close().catch(() => undefined)
    },
  }
}
