import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { ConnectDialog } from './components/ConnectDialog'
import { PROVIDERS } from './lib/providers'

it.each([['gmail', 'Google'], ['outlook', 'Microsoft']] as const)('the %s dialog signs in with the official %s button', async (id, who) => {
  const go = vi.fn()
  render(
    <ConnectDialog provider={PROVIDERS.find((p) => p.id === id)!} onClose={() => {}} onImap={() => {}} onGoogle={go} onMicrosoft={go} busy={false} error={null} />,
  )
  const button = screen.getByRole('button', { name: `Sign in with ${who}`, hidden: true })
  expect(button.querySelector('img')).not.toBeNull()
  await userEvent.click(button)
  expect(go).toHaveBeenCalledOnce()
})
