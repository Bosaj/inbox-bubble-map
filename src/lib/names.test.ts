import { describe, expect, it } from 'vitest'
import { fitName } from './names'

const em = (s: string) => s.length * 0.56

describe('sender names in bubbles', () => {
  it('never cuts a name: all of it, or none', () => {
    for (const name of ['Souk Deals', 'CodeCraft Digest', 'Medina Fashion House', 'newsletter@shop.example.com', 'A', 'Donaudampfschifffahrtsgesellschaft'])
      for (let r = 10; r < 160; r += 5) {
        const fit = fitName(name, r, em)
        if (fit) expect(fit.lines.join('').replace(/\s/g, '')).toBe(name.replace(/\s/g, ''))
      }
  })

  it('keeps every line inside the circle, in readable letters', () => {
    for (let r = 20; r < 160; r += 3) {
      const fit = fitName('Medina Fashion House', r, em)
      if (!fit) continue
      expect(fit.font).toBeGreaterThanOrEqual(9.5)
      fit.lines.forEach((line, i) => {
        const y = fit.at[i]! + fit.font * 0.45
        expect((em(line) * fit.font) / 2).toBeLessThan(Math.sqrt(r * r - y * y))
      })
    }
  })

  it('uses two lines before it gives up, and one when there is room', () => {
    expect(fitName('CodeCraft Digest', 42, em)?.lines).toEqual(['CodeCraft', 'Digest'])
    expect(fitName('CodeCraft Digest', 120, em)?.lines).toEqual(['CodeCraft Digest'])
    expect(fitName('CodeCraft Digest', 20, em)).toBeNull()
  })
})
