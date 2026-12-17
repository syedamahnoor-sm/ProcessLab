import { useState } from 'react'
import { Link, Navigate, useLocation } from 'react-router'
import Button from '../components/Button.jsx'
import Icon from '../components/Icon.jsx'
import Logo from '../components/Logo.jsx'
import { ModuleDiagram } from '../components/ModuleIcon.jsx'
import PageHeader from '../components/PageHeader.jsx'
import FormField from '../components/simulation/FormField.jsx'
import { useAuth } from './useAuth.js'
import { destination, validateForm } from './validation.js'
import './auth.css'

export default function AuthPage({ register = false }) {
  const auth = useAuth()
  const { state } = useLocation()
  const [errors, setErrors] = useState({})
  const [message, setMessage] = useState('')
  const [visible, setVisible] = useState(false)
  const from = destination(state?.from)
  const action = register ? 'Create account' : 'Sign in'

  if (auth.isAuthenticated) return <Navigate replace to={from} state={{ signedIn: true }} />

  async function submit(event) {
    event.preventDefault()
    if (auth.busy) return
    const form = event.currentTarget
    const fields = Object.fromEntries(new FormData(form))
    const invalid = validateForm(fields, register)
    setErrors(invalid)
    const first = Object.keys(invalid)[0]
    if (first) {
      setMessage('Review the highlighted fields.')
      form.elements.namedItem(first).focus()
      return
    }
    setMessage('')
    const { email, password, name } = fields
    const error = await (register ? auth.register({ email, password, name }) : auth.login({ email, password }))
    if (form.isConnected && error) setMessage(error)
  }

  return (
    <main id="main-content" className="auth-page" tabIndex={-1}>
      <section className="auth-intro" aria-label="About ProcessLab">
        <Logo size={32} subtitle="Operating systems lab" />
        <PageHeader title={register ? 'Create your account' : 'Welcome back'}>
          {register ? 'Join the student workspace to explore scheduling, memory and resource allocation.'
            : 'Sign in to your student workspace or explore all five simulators as a guest.'}
        </PageHeader>
        <ul className="auth-benefits">
          <li><Icon name="bookmark" size={18} />Save simulations and reopen them later</li>
          <li><Icon name="target" size={18} />Submit challenge answers and get feedback</li>
          <li><Icon name="history" size={18} />Track attempts, best scores and progress</li>
        </ul>
        <div className="auth-diagrams" aria-hidden="true">
          {['cpu-scheduling', 'memory-allocation', 'page-replacement', 'deadlock-avoidance', 'disk-scheduling'].map(key => (
            <span key={key}><ModuleDiagram module={key} /></span>
          ))}
        </div>
      </section>
      <div className="auth-panel">
        <form className="auth-form" noValidate onSubmit={submit} aria-busy={auth.busy}
          onInput={event => {
            setMessage('')
            const field = event.target.name
            setErrors(current => ({ ...current, [field]: '' }))
          }}>
          <h2>{register ? 'Student registration' : 'Sign in'}</h2>
          <p className="field-help">All fields are required.</p>
          {register && <FormField label="Full name" error={errors.name}>
            <input name="name" required autoComplete="name" />
          </FormField>}
          <FormField label="Email address" error={errors.email}>
            <input name="email" type="email" required autoComplete="email" />
          </FormField>
          <FormField label="Password" error={errors.password}
            helper={register && 'Use at least 8 characters, up to 72 UTF-8 bytes. Some characters use multiple bytes.'}>
            <input name="password" type={visible ? 'text' : 'password'} required
              autoComplete={register ? 'new-password' : 'current-password'} />
          </FormField>
          {register && <FormField label="Confirm password" error={errors.confirmPassword}>
            <input name="confirmPassword" type={visible ? 'text' : 'password'} required autoComplete="new-password" />
          </FormField>}
          <button type="button" className="text-link auth-toggle" aria-pressed={visible} onClick={() => setVisible(!visible)}>
            {visible ? 'Hide' : 'Show'} {register ? 'passwords' : 'password'}
          </button>
          <div role="alert" className="field-error auth-message">{message}</div>
          <Button type="submit" className="button-accent button-lg auth-submit" disabled={auth.busy}>{auth.busy ? 'Please wait...' : action}</Button>
          <p role="status" className="sr-only">{auth.busy ? 'Checking account...' : ''}</p>
          <div className="auth-alt">
            <p>{register ? 'Already registered? ' : 'New to ProcessLab? '}
              <Link className="text-link" to={register ? '/login' : '/register'} state={{ from }}>
                {register ? 'Sign in' : 'Create account'}
              </Link>
            </p>
            <Link className="arrow-link" to="/dashboard">Continue as guest <Icon name="arrowRight" size={16} /></Link>
          </div>
        </form>
      </div>
    </main>
  )
}
