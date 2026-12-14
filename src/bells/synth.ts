import { frequency, type Bell, type Timbre } from './model.ts'

type Partial = [ratio: number, strength: number, decay: number]

const alloy: Record<Timbre, Partial[]> = {
  bronze: [[.50, .17, 1.55], [1, .42, 1.32], [1.196, .15, .81], [1.50, .10, .63], [2.002, .19, .40], [2.55, .058, .29], [3.74, .034, .16]],
  silver: [[1, .52, 1.29], [2.007, .26, .95], [3.009, .15, .54], [4.18, .067, .28], [5.43, .036, .13]],
  glass: [[1, .55, 1.08], [2.019, .19, .74], [2.72, .12, .48], [4.38, .071, .24], [5.096, .039, .13], [7.28, .024, .085]],
}

const bellDuration = 2.85
const roomDuration = 1.2
export const releaseTail = bellDuration + roomDuration

function randomSource(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 0x100000000 * 2 - 1
  }
}

export function bellSample(note: number, timbre: Timbre, rate: number) {
  const output = new Float32Array(Math.round(rate * bellDuration))
  const root = frequency(note)
  const random = randomSource(note * 259 + 19)
  for (const [index, [ratio, strength, decay]] of alloy[timbre].entries()) {
    const radians = root * ratio * Math.PI * 2 / rate
    if (radians >= Math.PI) continue
    const envelope = Math.exp(-5 / (rate * decay))
    let amplitude = strength * .48
    let angle = index * .67
    for (let frame = 0; frame < output.length && amplitude > .000012; frame++) {
      output[frame] += Math.sin(angle) * amplitude
      angle += radians
      amplitude *= envelope
    }
  }
  const strikeLength = Math.floor(rate * .039)
  let noise = 0
  for (let frame = 0; frame < strikeLength; frame++) {
    const next = random()
    noise = noise * .72 + next * .28
    output[frame] += (next - noise) * .075 * Math.exp(-9 * frame / strikeLength)
    if (frame < rate * .002) output[frame] *= frame / (rate * .002)
  }
  const tail = Math.floor(rate * .035)
  for (let frame = 1; frame <= tail; frame++) output[output.length - frame] *= frame / tail
  return output
}

export function makeSound(context: BaseAudioContext) {
  const output = context.createGain()
  const wet = context.createGain()
  const room = context.createConvolver()
  const limiter = context.createDynamicsCompressor()
  limiter.threshold.value = -12
  limiter.knee.value = 18
  limiter.ratio.value = 9
  limiter.attack.value = .004
  limiter.release.value = .19
  const impulse = context.createBuffer(2, Math.ceil(context.sampleRate * roomDuration), context.sampleRate)
  const random = randomSource(91)
  for (let channel = 0; channel < 2; channel++) {
    const track = impulse.getChannelData(channel)
    for (let i = 0; i < track.length; i++) {
      const progress = i / track.length
      track[i] = random() * Math.min(1, progress * 130) * ((1 - progress) ** 4) * .26
    }
  }
  room.buffer = impulse
  room.connect(wet).connect(limiter)
  limiter.connect(output).connect(context.destination)
  const cache = new Map<string, AudioBuffer>()
  const live = new Set<AudioBufferSourceNode>()

  function sample(bell: Bell) {
    const key = bell.note + '/' + bell.timbre
    let sound = cache.get(key)
    if (!sound) {
      const data = bellSample(bell.note, bell.timbre, context.sampleRate)
      sound = context.createBuffer(1, data.length, context.sampleRate)
      sound.copyToChannel(data, 0)
      if (cache.size >= 24) cache.delete(cache.keys().next().value!)
      cache.set(key, sound)
    }
    return sound
  }

  function stop() {
    for (const source of live) {
      try { source.stop() } catch { /* The voice already ended. */ }
    }
    live.clear()
  }

  return {
    mix(volume: number, space: number) { output.gain.value = volume; wet.gain.value = space },
    prepare(bells: Bell[]) { bells.forEach(sample) },
    strike(bell: Bell, level: 1 | 2, when: number) {
      if (!bell.gain) return
      const source = context.createBufferSource()
      const gain = context.createGain()
      const panner = context.createStereoPanner()
      source.buffer = sample(bell)
      gain.gain.value = bell.gain * (level === 2 ? .98 : .60)
      panner.pan.value = bell.pan
      source.connect(gain).connect(panner)
      panner.connect(limiter)
      panner.connect(room)
      live.add(source)
      source.onended = () => {
        live.delete(source)
        source.disconnect()
        gain.disconnect()
        panner.disconnect()
      }
      source.start(when)
    },
    stop,
    destroy() {
      stop()
      room.disconnect()
      wet.disconnect()
      limiter.disconnect()
      output.disconnect()
      cache.clear()
    },
  }
}
