import { BLUEPRINTS, layoutBlueprint, SHEET } from '../data/blueprints'
import { PROJECTS } from '../data/portfolio'

export const PLAN = { paper: '#173f8f', grid: 'rgba(214,228,255,.09)', line: '#a9c4ff', text: '#ffffff', soft: '#cfdfff', box: '#1f4ca6' }
const DETAIL = 1.5 // pixels per unit of the sheet

/** The blueprint as a picture for the wall. components/work/Blueprint.jsx lays the same drawing over it, ready to click. */
export async function drawBlueprint(id) {
  await Promise.all(['600 44px Archivo', '500 26px Archivo'].map(f => document.fonts.load(f))).catch(() => {})
  const { w, h, pad, node } = SHEET
  const canvas = document.createElement('canvas')
  canvas.width = w * DETAIL
  canvas.height = h * DETAIL
  const c = canvas.getContext('2d')
  c.scale(DETAIL, DETAIL)
  c.fillStyle = PLAN.paper
  c.fillRect(0, 0, w, h)
  c.strokeStyle = PLAN.grid
  c.lineWidth = 1
  c.beginPath()
  for (let x = 40; x < w; x += 40) { c.moveTo(x, 0); c.lineTo(x, h) }
  for (let y = 40; y < h; y += 40) { c.moveTo(0, y); c.lineTo(w, y) }
  c.stroke()

  const write = (text, x, y, size, weight, colour) => {
    c.font = `${weight} ${size}px Archivo, sans-serif`
    c.fillStyle = colour
    c.textBaseline = 'middle'
    c.fillText(text, x, y)
  }
  write(PROJECTS.find(p => p.id === id).title, pad, 78, 44, 600, PLAN.text)
  const { layers, wires } = layoutBlueprint(BLUEPRINTS[id])
  c.strokeStyle = PLAN.line
  c.lineWidth = 2.5
  wires.forEach(x => c.stroke(new Path2D(x.d)))
  layers.forEach(l => {
    write(l.title, l.x, 162, 30, 600, PLAN.text)
    write(l.note, l.x, 196, 22, 400, PLAN.soft)
    l.nodes.forEach(n => {
      c.fillStyle = PLAN.box
      c.fillRect(n.x, n.y, node.w, node.h)
      c.strokeRect(n.x, n.y, node.w, node.h)
      write(n.name, n.x + 24, n.y + 43, 28, 600, PLAN.text)
      write(n.sub, n.x + 24, n.y + 80, 22, 400, PLAN.soft)
    })
  })
  return canvas
}
