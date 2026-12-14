import { dialCell, drawBell, mountDial, type Cell } from '../bells/dial'
import { chordAt, colors, keys, levels, normalize, pitchName, type Level, type Score } from '../bells/model'
import { createPlayer, type State } from '../bells/player'
import { playbackFrame, type BellFrame } from '../bells/timing'
import { choirStyles } from './styles'

type Options = { studio?: boolean; nonce?: string; onChange?: (score: Score) => void }

const ui = `
  <section class="instrument" aria-label="Bell choir instrument">
    <header class="widget-head"><h2></h2><p></p></header>
    <div class="cabinet">
      <div class="voice-panel">
        <div class="tempo"><strong></strong><span></span></div>
        <label class="volume">Volume <input type="range" min="0" max="1" step=".01" value=".74"></label>
      </div>
      <div class="wheel">
        <canvas tabindex="0" class="dial" aria-label="Circular bell score" aria-describedby="dial-hint"></canvas>
        <button type="button" class="hub">
          <span class="hub-glyph" aria-hidden="true">▶</span>
          <span class="hub-label">Play</span>
        </button>
      </div>
      <div class="bar-panel">
        <span class="readout"></span>
        <div class="bar-buttons" role="group" aria-label="Score bars"></div>
        <div class="bar-actions">
          <button type="button" class="button stop">Stop</button>
          <button type="button" class="button undo" aria-label="Undo hit edit">Undo</button>
          <button type="button" class="button redo" aria-label="Redo hit edit">Redo</button>
        </div>
      </div>
    </div>
    <div class="keys" role="group" aria-label="Playable bells"></div>
    <div class="hint-row">
      <span id="dial-hint"></span>
      <span class="cell-status" role="status" aria-live="polite"></span>
    </div>
    <p class="audio-error" role="alert" hidden></p>
  </section>
`

export function mountChoir(container: HTMLElement, value?: unknown, options: Options = {}) {
  const root = container.shadowRoot ?? container.attachShadow({ mode: 'open' })
  const style = document.createElement('style')
  if (options.nonce) style.nonce = options.nonce
  style.textContent = choirStyles
  const template = document.createElement('template')
  template.innerHTML = ui
  root.replaceChildren(style, template.content)
  container.dataset.newYearBellChoir = ''
  const find = <T extends HTMLElement>(selector: string) => root.querySelector<T>(selector)!
  const scope = new AbortController()
  const listen = { signal: scope.signal }
  const canvas = find<HTMLCanvasElement>('.dial')
  const dial = mountDial(canvas)
  const instrument = find('.instrument')
  const hub = find<HTMLButtonElement>('.hub')
  const bars = find('.bar-buttons')
  const rack = find('.keys')
  const notice = find('.cell-status')
  const error = find('.audio-error')
  const readout = find('.readout')
  const undo = find<HTMLButtonElement>('.undo')
  const redo = find<HTMLButtonElement>('.redo')
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  const back: Score[] = []
  const ahead: Score[] = []
  const glow: number[] = colors.map(() => 0)
  const pads: HTMLButtonElement[] = []
  let score = normalize(value)
  let state: State = 'ready'
  let shown = 0
  let marked: Cell | undefined
  let lastTick = -1
  let frame = playbackFrame(score, 0)
  let lastReadout = ''
  const editable = () => options.studio || score.remix

  function report(message = '') {
    error.textContent = message
    error.hidden = !message
  }

  function setReadout() {
    const label = state === 'playing' ? 'Bar ' + (frame.bar + 1) + ' · Step ' + (frame.step + 1) : 'Bar ' + (shown + 1) + ' of ' + score.bars
    if (label !== lastReadout) {
      lastReadout = label
      readout.textContent = label
    }
  }

  function selectBar(index: number) {
    shown = index
    for (const [i, button] of Array.from(bars.children).entries()) button.setAttribute('aria-pressed', String(i === shown))
    dial.set(score, shown)
    setReadout()
  }

  function stateChanged(next: State) {
    state = next
    instrument.dataset.playback = state
    const playing = next === 'playing'
    find('.hub-glyph').textContent = playing ? 'Ⅱ' : '▶'
    find('.hub-label').textContent = playing ? 'Pause' : next === 'paused' ? 'Resume' : next === 'complete' ? 'Replay' : next === 'starting' ? 'Opening' : 'Play'
    hub.disabled = next === 'starting'
    if (!playing) dial.moved(undefined)
    if (next === 'ready') lastTick = -1
    setReadout()
  }

  function light(index: number) {
    const pad = pads[index]
    if (!pad) return
    window.clearTimeout(glow[index])
    pad.dataset.ring = 'true'
    glow[index] = window.setTimeout(() => { delete pad.dataset.ring }, 235)
  }

  function renderFrame(next: BellFrame) {
    frame = next
    if (state !== 'playing') return
    if (shown !== next.bar) selectBar(next.bar)
    dial.moved({ step: next.step, phase: motion.matches ? 0 : next.phase })
    if (next.tick !== lastTick) {
      chordAt(score, next.tick).forEach(({ index }) => light(index))
      lastTick = next.tick
      setReadout()
    }
  }

  const player = createPlayer(score, {
    state: stateChanged,
    frame: renderFrame,
    error: report,
    phrase(cycle) {
      notice.textContent = 'Phrase ' + cycle + ' complete.'
      container.dispatchEvent(new CustomEvent('new-year-bell-choir:phrase', {
        bubbles: true, composed: true, detail: { title: score.title, bars: score.bars, steps: score.steps, cycle },
      }))
    },
  })

  function mark(cell?: Cell) {
    marked = cell
    dial.cursor(editable() ? cell : undefined)
    if (!cell) {
      canvas.setAttribute('aria-label', 'Circular bell score')
      notice.textContent = ''
      return
    }
    const label = pitchName(score.bells[cell.bell].note) + ' · step ' + (cell.step + 1) + ' · ' + levels[score.bells[cell.bell].beats[shown][cell.step]]
    canvas.setAttribute('aria-label', 'Circular bell score. ' + label)
    notice.textContent = label
  }

  function refresh() {
    find('.widget-head').hidden = !!options.studio
    find('h2').textContent = score.title
    const greeting = find('.widget-head p')
    greeting.textContent = score.greeting
    greeting.hidden = !score.greeting
    find('.tempo strong').textContent = score.bpm + ' BPM'
    find('.tempo span').textContent = score.steps / 4 + '/4 · ' + Math.round(score.swing * 100) + '% swing'
    find('#dial-hint').textContent = editable()
      ? 'Tap a segment to cycle Off, Hit, and Accent. Use the arrow keys to select a segment.'
      : 'Tap a bell or use its key while the instrument has focus.'
    canvas.tabIndex = editable() ? 0 : -1
    undo.hidden = redo.hidden = !editable()
    undo.disabled = !back.length
    redo.disabled = !ahead.length
    if (bars.children.length !== score.bars) {
      bars.replaceChildren(...Array.from({ length: score.bars }, (_, i) => {
        const button = document.createElement('button')
        button.type = 'button'
        button.className = 'button'
        button.textContent = 'Bar ' + (i + 1)
        button.dataset.bar = String(i)
        return button
      }))
    }
    for (const [index, bell] of score.bells.entries()) {
      const pitch = pitchName(bell.note)
      pads[index].setAttribute('aria-label', 'Strike bell ' + (index + 1) + ' ' + pitch)
      pads[index].querySelector('strong')!.textContent = pitch
    }
    selectBar(Math.min(shown, score.bars - 1))
    if (marked && marked.step >= score.steps) marked = { ...marked, step: score.steps - 1 }
    mark(marked)
  }

  function apply(next: Score) {
    score = next
    player.update(score)
    refresh()
    options.onChange?.(score)
  }

  function edit(cell: Cell, previous = false, clear = false) {
    if (!editable()) { playBell(cell.bell); return }
    const before = score.bells[cell.bell].beats[shown][cell.step]
    const level = clear ? 0 : ((before + (previous ? 2 : 1)) % 3) as Level
    if (level === before) return
    const next = {
      ...score,
      bells: score.bells.map((bell, index) => index !== cell.bell ? bell : {
        ...bell, beats: bell.beats.map((row, bar) => bar !== shown ? row : row.map((value, step) => step === cell.step ? level : value)),
      }),
    }
    back.push(score)
    if (back.length > 40) back.shift()
    ahead.length = 0
    marked = cell
    apply(next)
    if (level && state !== 'playing') playBell(cell.bell, level)
  }

  function travel(from: Score[], to: Score[]) {
    const prior = from.pop()
    if (!prior) return
    to.push(score)
    apply(prior)
  }

  function playBell(index: number, level: 1 | 2 = 2) {
    report()
    light(index)
    void player.strike(index, level)
  }

  function rewind() {
    player.reset()
    selectBar(0)
    mark(undefined)
  }

  for (const [index, color] of colors.entries()) {
    const pad = document.createElement('button')
    pad.type = 'button'
    pad.className = 'bell-key'
    pad.style.setProperty('--color', color)
    pad.innerHTML = '<canvas aria-hidden="true"></canvas><strong></strong><kbd></kbd>'
    drawBell(pad.querySelector('canvas')!, color)
    pad.querySelector('kbd')!.textContent = keys[index]
    pad.addEventListener('click', () => playBell(index), listen)
    pads.push(pad)
    rack.append(pad)
  }

  hub.addEventListener('click', () => {
    report()
    if (state === 'playing') player.pause()
    else void player.play()
  }, listen)
  find('.stop').addEventListener('click', rewind, listen)
  find<HTMLInputElement>('input').addEventListener('input', event => player.volume(Number((event.currentTarget as HTMLInputElement).value)), listen)
  undo.addEventListener('click', () => travel(back, ahead), listen)
  redo.addEventListener('click', () => travel(ahead, back), listen)
  bars.addEventListener('click', event => {
    const button = (event.target as HTMLElement).closest('button[data-bar]') as HTMLButtonElement | null
    if (!button) return
    if (state === 'playing' || state === 'starting') player.pause()
    selectBar(Number(button.dataset.bar))
    mark(undefined)
  }, listen)
  canvas.addEventListener('click', event => {
    const cell = dialCell(event.clientX, event.clientY, canvas.getBoundingClientRect(), score.steps)
    if (cell) edit(cell, event.shiftKey)
  }, listen)
  canvas.addEventListener('pointermove', event => {
    if (editable() && event.pointerType !== 'touch') dial.cursor(marked, dialCell(event.clientX, event.clientY, canvas.getBoundingClientRect(), score.steps))
  }, listen)
  canvas.addEventListener('pointerleave', () => dial.cursor(editable() ? marked : undefined), listen)
  canvas.addEventListener('keydown', event => {
    if (!editable()) return
    const cell = marked ?? { bell: 0, step: 0 }
    if (event.key === 'Enter' || event.key === ' ' || event.key === 'Delete') {
      event.preventDefault()
      edit(cell, event.shiftKey, event.key === 'Delete')
      return
    }
    const movements: Record<string, [number, number]> = { ArrowRight: [0, 1], ArrowLeft: [0, -1], ArrowUp: [1, 0], ArrowDown: [-1, 0] }
    const direction = movements[event.key]
    if (direction) {
      event.preventDefault()
      mark({
        bell: (cell.bell + direction[0] + colors.length) % colors.length,
        step: (cell.step + direction[1] + score.steps) % score.steps,
      })
    }
  }, listen)
  instrument.addEventListener('keydown', event => {
    if (event.repeat || event.ctrlKey || event.metaKey || event.altKey || (event.target as HTMLElement).matches('input, select, textarea')) return
    const key = keys.findIndex(key => key === event.key.toUpperCase())
    if (key >= 0) { event.preventDefault(); playBell(key) }
  }, listen)
  document.addEventListener('visibilitychange', () => { if (document.hidden && state === 'playing') player.pause() }, listen)
  refresh()
  stateChanged('ready')

  return {
    strike: playBell,
    pause: player.pause,
    rewind,
    update(value: unknown) {
      const next = normalize(value)
      if (JSON.stringify(score) === JSON.stringify(next)) return
      back.length = ahead.length = 0
      apply(next)
    },
    destroy() {
      scope.abort()
      player.destroy()
      dial.destroy()
      glow.forEach(timeout => clearTimeout(timeout))
      root.replaceChildren()
      delete container.dataset.newYearBellChoir
    },
  }
}
