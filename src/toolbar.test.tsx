import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import App from './App'
import { STRINGS } from './i18n'
import { TOPICS } from './lib/topics'

beforeEach(() => localStorage.clear())
afterEach(() => {
  vi.restoreAllMocks()
  history.replaceState(null, '', '/')
})

it('names the topics on a laptop, and keeps grouping and the number of bubbles in the Display menu', async () => {
  const real = window.matchMedia
  vi.spyOn(window, 'matchMedia').mockImplementation((q) => ({ ...real(q), matches: q === '(max-width: 1535px)' }))
  history.replaceState(null, '', '/?demo&lang=en')
  render(<App />)
  const topics = within(await screen.findByRole('group', { name: STRINGS.en.topicFilter }, { timeout: 5000 }))
  for (const topic of TOPICS) expect(topics.getByText(new RegExp(STRINGS.en.topic[topic].label)).innerHTML).not.toContain('sr-only')
  expect(screen.queryByRole('radio', { name: 'By address' })).toBeNull()
  await userEvent.click(screen.getByRole('button', { name: 'Display' }))
  await userEvent.click(screen.getByRole('radio', { name: 'By address' }))
  expect(screen.getByRole('radio', { name: 'By address' })).toHaveAttribute('aria-checked', 'true')
  expect(within(screen.getByRole('dialog', { name: '' })).getByRole('combobox')).toHaveValue('120')
}, 20_000)

it('closes the Export menu with Escape, and keeps one listener however often the map is drawn again', async () => {
  history.replaceState(null, '', '/?demo&lang=en')
  render(<App />)
  await userEvent.click(await screen.findByRole('button', { name: 'Export' }, { timeout: 5000 }))
  const added = vi.spyOn(window, 'addEventListener')
  await userEvent.type(screen.getByPlaceholderText(STRINGS.en.search), 'at')
  expect(added.mock.calls.filter(([type]) => String(type) === 'keydown')).toHaveLength(0)
  await userEvent.keyboard('{Escape}')
  expect(screen.queryByRole('dialog')).toBeNull()
}, 20_000)
