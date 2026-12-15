// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { AuthScreen } from '../src/screens/Auth'

const auth = vi.hoisted(() => ({ signIn: vi.fn(), signUp: vi.fn(), demoMode: false }))
vi.mock('../src/lib/store', () => ({ useStore: () => auth }))

afterEach(cleanup)
beforeEach(() => { vi.clearAllMocks() })

describe('Регистрация', () => {
  it('показывает инструкцию о подтверждении email вместо попытки входа', async () => {
    auth.signUp.mockResolvedValue('confirm-email')
    render(<AuthScreen />)
    fireEvent.click(screen.getByRole('button', { name: 'Регистрация' }))
    fireEvent.change(screen.getByPlaceholderText('Как к тебе обращаться'), { target: { value: 'Ник' } })
    fireEvent.change(screen.getByPlaceholderText('you@example.com'), { target: { value: 'test@example.com' } })
    fireEvent.change(screen.getByPlaceholderText('Не менее 6 символов'), { target: { value: 'password' } })
    fireEvent.click(screen.getByRole('button', { name: 'Создать аккаунт' }))
    await waitFor(() => expect(screen.getByRole('status').textContent).toContain('Проверьте почту'))
    expect(auth.signUp).toHaveBeenCalledWith('test@example.com', 'password', 'Ник')
    expect(auth.signIn).not.toHaveBeenCalled()
  })
  it('показывает понятную ошибку при неподтверждённой почте', async () => {
    auth.signIn.mockRejectedValue(new Error('Email not confirmed'))
    render(<AuthScreen />)
    fireEvent.change(screen.getByPlaceholderText('you@example.com'), { target: { value: 'test@example.com' } })
    fireEvent.change(screen.getByPlaceholderText('Не менее 6 символов'), { target: { value: 'password' } })
    fireEvent.click(screen.getByRole('button', { name: 'Войти в дневник' }))
    expect((await screen.findByRole('alert')).textContent).toContain('подтвердите email')
  })
})
