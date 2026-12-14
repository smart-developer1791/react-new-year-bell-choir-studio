import { chordAt, type Score } from './model.ts'
import { makeSound, releaseTail } from './synth.ts'
import { phraseLength, tickTime } from './timing.ts'

export function pcmWav(samples: Float32Array[], rate: number) {
  const channels = samples.length
  const frames = samples[0].length
  const size = frames * 2 * channels
  const buffer = new ArrayBuffer(44 + size)
  const view = new DataView(buffer)
  const label = (offset: number, text: string) => {
    for (let i = 0; i < text.length; i++) view.setUint8(offset + i, text.charCodeAt(i))
  }
  label(0, 'RIFF')
  view.setUint32(4, size + 36, true)
  label(8, 'WAVE')
  label(12, 'fmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, channels, true)
  view.setUint32(24, rate, true)
  view.setUint32(28, rate * channels * 2, true)
  view.setUint16(32, channels * 2, true)
  view.setUint16(34, 16, true)
  label(36, 'data')
  view.setUint32(40, size, true)
  let offset = 44
  for (let frame = 0; frame < frames; frame++) {
    for (const channel of samples) {
      const sample = Math.min(1, Math.max(-1, channel[frame]))
      view.setInt16(offset, Math.round(sample * (sample < 0 ? 32768 : 32767)), true)
      offset += 2
    }
  }
  return buffer
}

export async function renderWav(score: Score, cycles: number) {
  if (!window.OfflineAudioContext) throw new Error('WAV rendering is unavailable in this browser.')
  const rate = 44_100
  const count = phraseLength(score) * cycles
  const duration = tickTime(score, count) + releaseTail
  const context = new OfflineAudioContext(2, Math.ceil(duration * rate), rate)
  const graph = makeSound(context)
  graph.mix(.86, score.space)
  graph.prepare(score.bells)
  for (let tick = 0; tick < count; tick++) {
    for (const { bell, level } of chordAt(score, tick)) graph.strike(bell, level, tickTime(score, tick))
  }
  try {
    const output = await context.startRendering()
    return pcmWav([output.getChannelData(0), output.getChannelData(1)], rate)
  } finally {
    graph.destroy()
  }
}
