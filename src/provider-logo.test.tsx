import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import App from './App'
import { AccountList } from './components/AccountMenu'
import { ProviderLogo } from './components/ProviderLogo'

describe('provider marks', () => {
  it('shows a plain envelope for Gmail and Zoho, whose owners ask for approval first', () => {
    for (const id of ['gmail', 'zoho'] as const) {
      const { container, unmount } = render(<ProviderLogo id={id} />)
      expect(container.querySelector('img'), id).toBeNull()
      expect(container.querySelector('svg.lucide-mail'), id).not.toBeNull()
      unmount()
    }
  })

  it('keeps the names as text on the start page', () => {
    render(<App />)
    expect(screen.getByText('Gmail with app password')).toBeInTheDocument()
    expect(screen.getByText('Zoho Mail')).toBeInTheDocument()
  })

  it('names the service in the account list, where the mark was the only hint', () => {
    render(<AccountList accounts={[{ id: 'a', kind: 'gmail', email: 'someone@company.example' }]} onPick={() => {}} />)
    expect(screen.getByText('Gmail')).toBeInTheDocument()
  })
})
