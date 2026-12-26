'use client'

import { useEffect, useState, type FormEvent } from 'react'
import { ArrowLeft, ArrowRight, Eye, EyeOff, LoaderCircle, LogOut, RotateCcw } from 'lucide-react'
import * as api from './api'
import Catalogue from './Catalogue'
import s from './admin.module.css'

export default function Admin() {
  const [account, setAccount] = useState<api.Session>()
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const [visible, setVisible] = useState(false)
  const signedIn = account?.authenticated

  useEffect(() => {
    let active = true
    api
      .session()
      .then((result) => {
        if (active) setAccount(result)
      })
      .catch((e) => {
        if (active) setError(api.message(e))
      })
    // The browser may restore a previous view from memory after logout.
    function restore(event: PageTransitionEvent) {
      if (event.persisted) location.reload()
    }
    window.addEventListener('pageshow', restore)
    return () => {
      active = false
      window.removeEventListener('pageshow', restore)
    }
  }, [])

  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    setError('')
    setPending(true)
    try {
      setAccount(await api.signIn(String(data.get('email')).trim(), String(data.get('password'))))
      setVisible(false)
    } catch (e) {
      setError(api.message(e))
    } finally {
      setPending(false)
    }
  }

  async function logout() {
    setPending(true)
    setError('')
    try {
      await api.signOut()
      setAccount((current) => current && { ...current, authenticated: false, email: undefined })
    } catch (e) {
      setError(api.message(e))
    } finally {
      setPending(false)
    }
  }

  function expired() {
    setAccount((current) => current && { ...current, authenticated: false, email: undefined })
    setError('Your session has expired. Please sign in again.')
  }

  return (
    <div className={s.admin}>
      <header className={s.bar}>
        <div className={s.barBody}>
          <a className={s.wordmark} href="/">
            <img src="/mark.svg" alt="" width={32} height={40} /> IMBUE
          </a>
          <span className={s.subtitle}>Store admin</span>
          <a className={s.viewStore} href="/">
            <ArrowLeft size={16} /> View store
          </a>
          {signedIn && (
            <button
              className={s.logout}
              type="button"
              disabled={pending}
              title={account.email}
              onClick={logout}
            >
              <LogOut size={17} /> Sign out
            </button>
          )}
        </div>
      </header>
      {signedIn ? (
        <main className={s.main}>
          {error && (
            <p className={s.alert} role="alert">
              {error}
            </p>
          )}
          <Catalogue onExpired={expired} />
        </main>
      ) : (
        <main className={s.login}>
          <div className={s.loginCard}>
            <img className={s.loginMark} src="/mark.svg" alt="" width={52} height={68} />
            <h1>Store admin</h1>
            {!account ? (
              error ? (
                <button className={s.secondary} onClick={() => location.reload()}>
                  <RotateCcw size={16} /> Retry
                </button>
              ) : (
                <p role="status">Checking your session…</p>
              )
            ) : account.mode === 'disabled' ? (
              <>
                <p>Administrator access needs setup. You can still browse the store.</p>
                <a className={s.primary} href="/">
                  View store <ArrowRight size={18} />
                </a>
              </>
            ) : (
              <>
                <p>Sign in to manage the IMBUE catalogue.</p>
                <form className={s.loginForm} onSubmit={login}>
                  <label className={s.field}>
                    Email
                    <input
                      type="email"
                      autoComplete="username"
                      placeholder="name@example.com"
                      name="email"
                      required
                    />
                  </label>
                  <div className={s.field}>
                    <label htmlFor="password">Password</label>
                    <div className={s.password}>
                      <input
                        type={visible ? 'text' : 'password'}
                        name="password"
                        id="password"
                        autoComplete="current-password"
                        required
                      />
                      <button
                        className={s.icon}
                        type="button"
                        aria-label={visible ? 'Hide password' : 'Show password'}
                        onClick={() => setVisible(!visible)}
                      >
                        {visible ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                  </div>
                  <button className={s.primary} type="submit" disabled={pending}>
                    {pending ? (
                      <>
                        Signing in <LoaderCircle size={18} className={s.spin} />
                      </>
                    ) : (
                      <>
                        Sign in <ArrowRight size={18} />
                      </>
                    )}
                  </button>
                </form>
              </>
            )}
            {error && (
              <p className={s.alert} role="alert">
                {error}
              </p>
            )}
          </div>
        </main>
      )}
    </div>
  )
}
