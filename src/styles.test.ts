import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'

it('leaves the browser prefix of the glass blur to the build', () => {
  // written by hand, it makes the build drop the standard property, and the blur is gone everywhere but in Safari
  const css = readFileSync('src/index.css', 'utf8')
  expect(css).toMatch(/\.glass \{[^}]*\sbackdrop-filter: blur/)
  expect(css).not.toContain('-webkit-backdrop-filter:')
})
