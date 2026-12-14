import { colors, type Score } from './model.ts'

const size = 600
const center = size / 2
const tau = Math.PI * 2
const inner = 83
const interval = 32
const radius = (ring: number) => inner + interval * ring
const direction = (step: number, steps: number) => step * tau / steps - Math.PI / 2
type Pen = CanvasRenderingContext2D
export type Cell = { bell: number; step: number }
type Playhead = { step: number; phase: number }

function circle(pen: Pen, x: number, y: number, r: number) {
  pen.beginPath()
  pen.arc(x, y, r, 0, tau)
}

function sector(pen: Pen, r: number, middle: number, half: number, thickness: number) {
  pen.beginPath()
  pen.arc(center, center, r + thickness, middle - half, middle + half)
  pen.arc(center, center, r - thickness, middle + half, middle - half, true)
  pen.closePath()
}

function face() {
  const plate = document.createElement('canvas')
  plate.width = plate.height = size
  const pen = plate.getContext('2d')!

  const trim = pen.createLinearGradient(94, 40, 508, 560)
  trim.addColorStop(0, '#9a7652')
  trim.addColorStop(.24, '#fae5b7')
  trim.addColorStop(.38, '#87684d')
  trim.addColorStop(.56, '#d7bc89')
  trim.addColorStop(.83, '#6d503a')
  trim.addColorStop(1, '#be9561')
  pen.fillStyle = '#100d0b'
  circle(pen, center, center + 2, 294)
  pen.fill()
  pen.fillStyle = trim
  circle(pen, center, center, 287)
  pen.fill()
  pen.strokeStyle = '#fff3d3'
  pen.globalAlpha = .45
  pen.lineWidth = 1.4
  circle(pen, center, center, 282)
  pen.stroke()
  pen.globalAlpha = 1
  const enamel = pen.createRadialGradient(170, 144, 16, center, center, 384)
  enamel.addColorStop(0, '#273c3b')
  enamel.addColorStop(.63, '#182928')
  enamel.addColorStop(1, '#10201f')
  pen.fillStyle = enamel
  circle(pen, center, center, 275)
  pen.fill()
  pen.save()
  pen.clip()
  for (let ring = 3; ring <= 275; ring += 3) {
    pen.strokeStyle = ring % 2 ? '#f5e4bd07' : '#9dd2c00b'
    pen.lineWidth = .55
    circle(pen, center, center, ring)
    pen.stroke()
  }
  pen.restore()
  pen.strokeStyle = '#bfa17e9c'
  pen.lineWidth = 1
  circle(pen, center, center, 273)
  pen.stroke()
  for (const r of [62, 67, 261, 264]) {
    pen.strokeStyle = r === 67 ? '#c1ab8375' : '#829b855b'
    circle(pen, center, center, r)
    pen.stroke()
  }
  return plate
}

export function dialCell(clientX: number, clientY: number, bounds: { left: number; top: number; width: number; height: number }, steps: number): Cell | undefined {
  if (!bounds.width || !bounds.height) return undefined
  const x = (clientX - bounds.left) * size / bounds.width - center
  const y = (clientY - bounds.top) * size / bounds.height - center
  const distance = Math.hypot(x, y)
  const bell = Math.round((distance - inner) / interval)
  if (bell < 0 || bell >= colors.length || Math.abs(distance - radius(bell)) > 15.8) return undefined
  const turns = Math.atan2(y, x) / tau + .25
  const step = (Math.round(turns * steps) + steps) % steps
  return { bell, step }
}

export function mountDial(canvas: HTMLCanvasElement) {
  const pen = canvas.getContext('2d')!
  const plate = face()
  const pattern = document.createElement('canvas')
  pattern.width = pattern.height = size
  const grid = pattern.getContext('2d')!
  let score: Score | undefined
  let barIndex = 0
  let selected: Cell | undefined
  let hover: Cell | undefined
  let playhead: Playhead | undefined
  let scale = 1

  function draw() {
    if (!score) return
    pen.setTransform(scale, 0, 0, scale, 0, 0)
    pen.clearRect(0, 0, size, size)
    pen.drawImage(pattern, 0, 0)
    const steps = score.steps
    if (playhead) {
      const current = direction(playhead.step + playhead.phase, steps)
      const light = pen.createRadialGradient(center, center, 65, center, center, 268)
      light.addColorStop(0, '#f4cd9020')
      light.addColorStop(1, '#f1d4a557')
      pen.fillStyle = light
      sector(pen, 165, current, .034, 103)
      pen.fill()
      pen.fillStyle = '#fff0bd'
      circle(pen, center + Math.cos(current) * 275, center + Math.sin(current) * 275, 4)
      pen.fill()
    }
    if (selected) {
      pen.strokeStyle = '#f6e8be'
      pen.lineWidth = 1.9
      sector(pen, radius(selected.bell), direction(selected.step, steps), tau / steps * .45, 13.7)
      pen.stroke()
    }
    if (hover && (hover.step !== selected?.step || hover.bell !== selected?.bell)) {
      pen.strokeStyle = '#e2f9e48e'
      pen.lineWidth = 2
      sector(pen, radius(hover.bell), direction(hover.step, steps), tau / steps * .43, 13.1)
      pen.stroke()
    }
  }

  function redraw() {
    if (!score) return
    grid.clearRect(0, 0, size, size)
    grid.drawImage(plate, 0, 0)
    grid.textAlign = 'center'
    grid.textBaseline = 'middle'
    grid.font = '650 14px ui-monospace, monospace'
    const { steps } = score
    for (let step = 0; step < steps; step++) {
      const position = direction(step, steps)
      const primary = step % 4 === 0
      grid.strokeStyle = primary ? '#e5c28c' : '#a9bdab90'
      grid.lineWidth = primary ? 1.4 : .8
      grid.beginPath()
      grid.moveTo(center + Math.cos(position) * 258, center + Math.sin(position) * 258)
      grid.lineTo(center + Math.cos(position) * 263, center + Math.sin(position) * 263)
      grid.stroke()
      grid.fillStyle = primary ? '#fff1cb' : '#d5d9bb'
      grid.fillText(String(step + 1), center + Math.cos(position) * 278, center + Math.sin(position) * 278)
      for (const [bell, row] of score.bells.entries()) {
        const level = row.beats[barIndex][step]
        const r = radius(bell)
        const half = tau / steps * .421
        grid.fillStyle = level ? colors[bell] : '#405654'
        grid.globalAlpha = row.muted ? .28 : level === 2 ? .99 : level === 1 ? .67 : .64
        sector(grid, r, position, half, 12.2)
        grid.fill()
        grid.globalAlpha = 1
        grid.strokeStyle = level ? '#e9ead06b' : '#546b6499'
        grid.lineWidth = .76
        grid.stroke()
        if (level === 2) {
          grid.fillStyle = '#fff6db'
          circle(grid, center + Math.cos(position) * r, center + Math.sin(position) * r, 3.2)
          grid.fill()
        }
      }
    }
    draw()
  }

  function resize() {
    const width = canvas.clientWidth
    if (!width) return
    const pixels = Math.min(1150, Math.round(width * Math.min(devicePixelRatio || 1, 1.9)))
    if (canvas.width === pixels && canvas.height === pixels) return
    canvas.width = canvas.height = pixels
    scale = pixels / size
    draw()
  }

  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  resize()

  return {
    set(next: Score, bar: number) { score = next; barIndex = bar; redraw() },
    cursor(cell?: Cell, over?: Cell) { selected = cell; hover = over; draw() },
    moved(next?: Playhead) { playhead = next; draw() },
    destroy() { observer.disconnect() },
  }
}

export function drawBell(canvas: HTMLCanvasElement, tint: string) {
  canvas.width = 124
  canvas.height = 101
  const pen = canvas.getContext('2d')!
  pen.lineJoin = 'round'
  const bell = new Path2D()
  bell.moveTo(20, 72)
  bell.bezierCurveTo(32, 63, 31, 47, 36, 34)
  bell.bezierCurveTo(42, 18, 54, 17, 62, 17)
  bell.bezierCurveTo(75, 17, 85, 24, 90, 37)
  bell.bezierCurveTo(96, 49, 90, 63, 103, 72)
  bell.quadraticCurveTo(110, 82, 62, 86)
  bell.quadraticCurveTo(10, 82, 20, 72)
  bell.closePath()
  const metal = pen.createLinearGradient(24, 16, 110, 86)
  metal.addColorStop(0, '#f8e6b9')
  metal.addColorStop(.25, tint)
  metal.addColorStop(.41, '#ffefce')
  metal.addColorStop(.60, tint)
  metal.addColorStop(1, '#504337')
  pen.strokeStyle = '#d6bb84'
  pen.lineWidth = 3
  pen.beginPath()
  pen.ellipse(62, 14, 8, 10, 0, 0, tau)
  pen.stroke()
  pen.shadowColor = '#1015159b'
  pen.shadowBlur = 7
  pen.shadowOffsetY = 3
  pen.fillStyle = metal
  pen.fill(bell)
  pen.shadowBlur = pen.shadowOffsetY = 0
  pen.strokeStyle = '#edd7aa'
  pen.lineWidth = 1.2
  pen.stroke(bell)
  pen.fillStyle = '#534738'
  pen.beginPath()
  pen.ellipse(62, 77, 41, 8, 0, 0, tau)
  pen.fill()
  pen.strokeStyle = '#f3ddb0'
  pen.stroke()
  pen.fillStyle = tint
  circle(pen, 62, 85, 8)
  pen.fill()
  pen.globalAlpha = .42
  pen.strokeStyle = '#f8e4b7'
  for (const y of [63, 68]) {
    pen.beginPath()
    pen.moveTo(28, y)
    pen.quadraticCurveTo(62, y + 10, 96, y)
    pen.stroke()
  }
}
