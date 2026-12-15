// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'

const mocks = vi.hoisted(() => {
  const auth = {
    getSession: vi.fn(), onAuthStateChange: vi.fn(), signUp: vi.fn(), signInWithPassword: vi.fn(),
  }
  return { auth, from: vi.fn() }
})
vi.mock('../src/lib/supabase', () => ({ supabaseConfigured: true, supabase: { auth: mocks.auth, from: mocks.from } }))
import { StoreProvider, useStore } from '../src/lib/store'

function Consumer() {
  const store = useStore()
  return <><span data-testid="ready">{String(store.ready)}</span><span data-testid="profile">{store.profile?.nickname || ''}</span><button onClick={() => void store.signUp('test@example.com', 'password', 'Ник').then((v) => { document.body.dataset.result = v })}>signup</button><button onClick={() => void store.signIn('test@example.com', 'password')}>signin</button></>
}

beforeEach(() => {
  vi.clearAllMocks()
  document.body.dataset.result = ''
  mocks.auth.getSession.mockResolvedValue({ data: { session: null } })
  mocks.auth.onAuthStateChange.mockReturnValue({ data: { subscription: { unsubscribe: vi.fn() } } })
})
afterEach(cleanup)

it('при подтверждении email передаёт никнейм в Auth и не пишет профиль анонимно', async () => {
  mocks.auth.signUp.mockResolvedValue({ data: { user: { id: 'user-id' }, session: null }, error: null })
  render(<StoreProvider><Consumer /></StoreProvider>)
  await waitFor(() => expect(screen.getByTestId('ready').textContent).toBe('true'))
  fireEvent.click(screen.getByText('signup'))
  await waitFor(() => expect(document.body.dataset.result).toBe('confirm-email'))
  expect(mocks.auth.signUp).toHaveBeenCalledWith({ email: 'test@example.com', password: 'password', options: { data: { nickname: 'Ник' } } })
  expect(mocks.from).not.toHaveBeenCalled()
})

it('при входе восстанавливает отсутствующий профиль под пользователем', async () => {
  const user = { id: 'user-id', email: 'test@example.com', user_metadata: {} }
  mocks.auth.signInWithPassword.mockResolvedValue({ data: { user }, error: null })
  const upsert = vi.fn().mockResolvedValue({ error: null })
  const maybeSingle = vi.fn().mockResolvedValue({ data: null, error: null })
  const single = vi.fn().mockResolvedValue({ data: { id: 'user-id', nickname: 'test' }, error: null })
  mocks.from.mockImplementation((table: string) => table === 'profiles'
    ? { select: () => ({ eq: () => ({ maybeSingle, single }) }), upsert }
    : { select: () => ({ eq: () => ({ order: () => Promise.resolve({ data: [], error: null }) }) }) })
  render(<StoreProvider><Consumer /></StoreProvider>)
  await waitFor(() => expect(screen.getByTestId('ready').textContent).toBe('true'))
  fireEvent.click(screen.getByText('signin'))
  await waitFor(() => expect(screen.getByTestId('profile').textContent).toBe('test'))
  expect(upsert).toHaveBeenCalledWith({ id: 'user-id', nickname: 'test' }, { onConflict: 'id', ignoreDuplicates: true })
})
