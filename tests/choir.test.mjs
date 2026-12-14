import assert from 'node:assert/strict'
import test from 'node:test'
import { dialCell } from '../src/bells/dial.ts'
import { chordAt, defaultScore, frequency, normalize, pitchName, presets } from '../src/bells/model.ts'
import { bellSample } from '../src/bells/synth.ts'
import { phraseLength, playbackFrame, stepLength, tickTime } from '../src/bells/timing.ts'
import { pcmWav } from '../src/bells/wav.ts'
import { embedSnippet, testPage } from '../src/studio/export.ts'
import { packProject, unpackProject } from '../src/studio/project.ts'

test('resizing preserves retained hits and clears malformed levels', () => {
  const score = normalize({
    ...defaultScore, title: '  Winter   bells  ', greeting: '', bpm: 254, steps: 12, bars: 4, swing: .9, space: -1,
    bells: [{ ...defaultScore.bells[0], note: 12, gain: 2, pan: -8, timbre: 'constructor', beats: [[2, '1', 3]] }],
  })
  assert.equal(score.title, 'Winter bells')
  assert.equal(score.greeting, '')
  assert.equal(score.bpm, 168)
  assert.equal(score.swing, .4)
  assert.equal(score.space, 0)
  assert.equal(score.bells.length, 6)
  assert.deepEqual(score.bells[0].beats[0].slice(0, 3), [2, 0, 0])
  assert.equal(score.bells[0].timbre, 'bronze')
  assert.deepEqual([score.bells[0].note, score.bells[0].gain, score.bells[0].pan], [48, 1, -1])
  for (const bell of score.bells) assert.deepEqual(bell.beats.map(bar => bar.length), [12, 12, 12, 12])
  assert.deepEqual(score.bells[0].beats[3], Array(12).fill(0))
  assert.deepEqual(normalize({ ...defaultScore, bars: 1, steps: 12 }).bells[2].beats[0], defaultScore.bells[2].beats[0].slice(0, 12))
})

test('swing shifts odd steps while bars and phrases retain their length', () => {
  const score = { ...defaultScore, bpm: 120, swing: .4, steps: 12, bars: 2 }
  assert.equal(stepLength(score), .125)
  assert.equal(phraseLength(score), 24)
  assert.equal(tickTime(score, 2), .25)
  assert.equal(tickTime(score, 24), 3)
  assert.ok(tickTime(score, 1) > tickTime({ ...score, swing: 0 }, 1))
  assert.equal(playbackFrame(score, tickTime(score, 1) - 1e-8).step, 0)
  assert.equal(playbackFrame(score, tickTime(score, 1) + 1e-8).step, 1)
  assert.deepEqual(playbackFrame(score, 1.5), { tick: 12, phase: 0, loop: 0, step: 0, bar: 1 })
  assert.deepEqual(playbackFrame(score, 3), { tick: 24, phase: 0, loop: 1, step: 0, bar: 0 })
})

test('the score plays accents, advances bars, and applies mute and solo', () => {
  const score = normalize(defaultScore)
  const hits = pulse => chordAt(score, pulse).map(({ index, level }) => [index, level])
  assert.deepEqual(hits(0), [[0, 2], [2, 1], [4, 1]])
  assert.deepEqual(hits(16), [[0, 1], [4, 1]])
  assert.deepEqual(hits(32), hits(0))
  score.bells[0].muted = true
  score.bells[0].solo = true
  assert.deepEqual(hits(0), [[2, 1], [4, 1]])
  score.bells[4].solo = true
  assert.deepEqual(hits(0), [[4, 1]])
  score.bells[4].gain = 0
  assert.deepEqual(hits(0), [])
  assert.ok(presets.at(-1).bells.every(bell => bell.beats.flat().every(level => !level)))
})

test('dial hit detection follows its rendered size and meter', () => {
  const bounds = { left: 32, top: 44, width: 320, height: 300 }
  const pick = (x, y, steps) => dialCell(bounds.left + x * 320 / 600, bounds.top + y / 2, bounds, steps)
  assert.deepEqual(pick(300, 217, 16), { bell: 0, step: 0 })
  assert.deepEqual(pick(543, 300, 16), { bell: 5, step: 4 })
  assert.deepEqual(pick(300, 415, 12), { bell: 1, step: 6 })
  assert.deepEqual(pick(153, 300, 12), { bell: 2, step: 9 })
  assert.equal(pick(300, 300, 16), undefined)
  assert.equal(pick(598, 300, 16), undefined)
})

test('bell synthesis has a deterministic strike, decay, and three distinct timbres', () => {
  assert.equal(frequency(69), 440)
  assert.equal(pitchName(73), 'C♯5')
  const [bronze, silver, glass] = ['bronze', 'silver', 'glass'].map(timbre => bellSample(60, timbre, 44_100))
  const energy = samples => samples.reduce((sum, value) => sum + value * value, 0)
  assert.equal(bronze.length, 125_685)
  assert.deepEqual(bronze, bellSample(60, 'bronze', 44_100))
  assert.notDeepEqual(bronze.slice(0, 256), silver.slice(0, 256))
  assert.notDeepEqual(silver.slice(0, 256), glass.slice(0, 256))
  assert.ok(energy(bronze.slice(0, 4_410)) > 1)
  assert.ok(energy(bronze.slice(-4_410)) < .001)
})

test('WAV encodes interleaved stereo PCM, clipping peaks to signed 16-bit integers', () => {
  const wav = pcmWav([Float32Array.of(1.2, .5), Float32Array.of(-1.3, -.25)], 44_100)
  const header = new DataView(wav)
  const name = offset => Buffer.from(wav, offset, 4).toString('ascii')
  assert.deepEqual([name(0), name(8), name(12), name(36)], ['RIFF', 'WAVE', 'fmt ', 'data'])
  assert.equal(header.getUint32(4, true), wav.byteLength - 8)
  assert.equal(header.getUint16(20, true), 1)
  assert.equal(header.getUint16(22, true), 2)
  assert.equal(header.getUint32(24, true), 44_100)
  assert.equal(header.getUint16(34, true), 16)
  assert.equal(header.getUint32(40, true), 8)
  assert.deepEqual([44, 46, 48, 50].map(offset => header.getInt16(offset, true)), [32_767, -32_768, 16_384, -8_192])
})

test('versioned projects round-trip and reject invalid dimensions or project types', () => {
  for (const score of presets) assert.deepEqual(unpackProject(packProject(score)), score)
  const file = JSON.parse(packProject(defaultScore))
  assert.throws(() => unpackProject(JSON.stringify({ ...file, version: 2 })), /project JSON/)
  assert.throws(() => unpackProject(JSON.stringify({ ...file, score: { ...file.score, steps: '12' } })), /project JSON/)
})

test('embed snippets validate addresses and target IDs and inline the offline runtime', () => {
  const snippet = embedSnippet('/assets/choir.js?v=1&edition=2', 'choir-2')
  assert.match(snippet, /src="\/assets\/choir\.js\?v=1&amp;edition=2" data-target="#choir-2"/)
  assert.throws(() => embedSnippet('javascript:alert(1)', 'choir'), /HTTP/)
  assert.throws(() => embedSnippet('/choir.js', 'a " onclick'), /element ID/)
  const page = testPage('window.echo = "</script>";')
  assert.ok(page.includes('window.echo = "<\\/script>";'))
  assert.ok(page.includes('data-target="#choir-mount"'))
  assert.ok(page.includes('new-year-bell-choir:phrase'))
})
