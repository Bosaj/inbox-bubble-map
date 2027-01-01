import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import App from './App'

beforeEach(() => localStorage.clear())
afterEach(() => history.replaceState(null, '', '/'))

describe('demo link', () => {
  it('opens the demo at once, in the language it names', async () => {
    history.replaceState(null, '', '/?demo&lang=ar')
    render(<App />)
    expect((await screen.findAllByText(/صندوق تجريبي/)).length).toBeGreaterThan(0)
    expect(document.documentElement.dir).toBe('rtl')
    expect(location.search).toBe('?demo&lang=ar')
  })

  it('is in the address bar while the demo is open, and copied with one click', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: /Explore a demo inbox/ }))
    await waitFor(() => expect(location.search).toBe('?demo&lang=en'))
    await user.click(screen.getByRole('button', { name: 'Copy demo link' }))
    expect(await screen.findByText(/Demo link copied/)).toBeInTheDocument()
    expect(await navigator.clipboard.readText()).toBe(`${location.origin}/?demo&lang=en`)
    await user.click(screen.getByRole('button', { name: /New import/ }))
    expect(screen.getByRole('heading', { name: 'How it works' })).toBeInTheDocument()
    expect(location.search).toBe('')
  })
})

describe('landing page', () => {
  it('links to the guide and the privacy page in the chosen language, and to the portfolio', async () => {
    render(<App />)
    await userEvent.click(screen.getByRole('radio', { name: 'Français' }))
    expect(screen.getAllByRole('link', { name: 'Politique de confidentialité' })[1]).toHaveAttribute('href', '/privacy.html#fr')
    expect(screen.getAllByRole('link', { name: 'Mode d’emploi' })[0]).toHaveAttribute('href', '/guide.html#fr')
    expect(screen.getByRole('link', { name: 'Contact' })).toHaveAttribute('href', '/privacy.html#fr-contact')
    expect(screen.getByRole('link', { name: 'Autres projets' })).toHaveAttribute('href', 'https://bosaj.vercel.app/')
  })

  it('switches between the light and the dark look before any mail is open', async () => {
    render(<App />)
    const button = screen.getByRole('button', { name: 'Toggle theme' })
    await userEvent.click(button)
    expect(document.documentElement.dataset.theme).toBe('light')
    await userEvent.click(button)
    expect(document.documentElement.dataset.theme).toBe('dark')
    await userEvent.click(button)
    expect(document.documentElement.dataset.theme).toBeUndefined()
  })
})
