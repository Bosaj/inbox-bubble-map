import { forceSimulation } from 'd3-force'
import { describe, expect, it } from 'vitest'
import { aggregate } from './aggregate'
import { demoMessages } from './demo'
import { applyForces, boundsOf, centerNode, frame, labelAngle, makeBubble, makeScale, type Bubble } from './layout'

describe('the map fills the screen', () => {
  const senders = aggregate(demoMessages(undefined, 'en'), 'domain')
  const settled = (stretch: { x: number; y: number }) => {
    const scale = makeScale(senders, 620, undefined, stretch)
    const bubbles = senders.map((s, i) => makeBubble(s, i, scale))
    const sim = applyForces(forceSimulation<Bubble>([centerNode(scale.centerR), ...bubbles]), 1, stretch).stop()
    for (let i = 0; i < 300; i++) sim.tick()
    return boundsOf(bubbles, scale.centerR)
  }

  it('is taller on a tall screen', () => {
    const shape = (b: ReturnType<typeof settled>) => (b.y1 - b.y0) / (b.x1 - b.x0)
    expect(shape(settled({ x: 1, y: 1.4 }))).toBeGreaterThan(shape(settled({ x: 1, y: 1 })) * 1.15)
  })

  it('shows every bubble, and touches two edges', () => {
    const box = settled({ x: 1, y: 1.4 })
    const view = { w: 700, h: 960 }
    const { k, x, y } = frame(box, view)
    const gaps = [box.x0 * k + x + view.w / 2, view.w / 2 - (box.x1 * k + x), box.y0 * k + y + view.h / 2, view.h / 2 - (box.y1 * k + y)]
    for (const gap of gaps) expect(gap).toBeGreaterThan(0)
    expect(Math.min(...gaps)).toBeLessThan(40)
  })

  it('does not blow up a map with one sender', () => {
    expect(frame({ x0: -20, y0: -20, x1: 20, y1: 20 }, { w: 700, h: 700 }).k).toBe(1.8)
  })

  it('keeps ring labels inside the visible part', () => {
    const seen = { x0: -100, y0: -400, x1: 300, y1: 400 }
    const a = labelAngle(200, { w: 50, h: 10 }, [], Math.PI, seen, [], { x: 1, y: 1.4 })
    expect(Math.cos(a) * 200 - 50).toBeGreaterThanOrEqual(seen.x0)
    expect(Math.abs(Math.sin(a) * 280) + 10).toBeLessThanOrEqual(400)
  })
})
