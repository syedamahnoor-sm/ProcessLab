import { useEffect } from 'react'
import { Link } from 'react-router'
import AccountLinks from '../auth/AccountLinks.jsx'
import Button from '../components/Button.jsx'
import Icon from '../components/Icon.jsx'
import LandingPreview from '../components/LandingPreview.jsx'
import Logo from '../components/Logo.jsx'
import { ModuleDiagram } from '../components/ModuleIcon.jsx'
import { moduleKey } from '../components/moduleMeta.js'
import { simulatorModules } from '../modules.js'

const algorithmCount = simulatorModules.reduce((total, module) => total + module.algorithms.length, 0)

const steps = [
  { title: 'Configure a workload', text: 'Enter processes, memory blocks, page references, resource matrices or a disk queue, or load an example. Inputs are checked before anything runs.' },
  { title: 'Step through each decision', text: 'Play, pause or step one event at a time. Every step explains which rule the algorithm applied and why.' },
  { title: 'Compare on the same input', text: 'Run several algorithms on one workload and see which one waits less, faults less or moves the head less.' },
]

export default function Landing() {
  useEffect(() => {
    document.title = 'ProcessLab | Operating systems lab'
  }, [])

  return (
    <div className="public-page">
      <a className="skip-link" href="#main-content">Skip to content</a>
      <header className="public-header">
        <nav className="public-container public-nav" aria-label="Public navigation">
          <Logo size={30} />
          <div className="public-links">
            <a href="#modules">Modules</a>
            <a href="#how-it-works">How it works</a>
            <Link to="/challenges">Challenges</Link>
          </div>
          <div className="public-account">
            <AccountLinks />
          </div>
        </nav>
      </header>
      <main id="main-content" tabIndex={-1}>
        <section className="hero" aria-labelledby="hero-heading">
          <div className="public-container hero-grid">
            <div className="hero-copy">
              <p className="hero-eyebrow">Operating systems lab</p>
              <h1 id="hero-heading">See every decision the operating system makes.</h1>
              <p className="hero-lede">
                ProcessLab is a learning workspace for understanding how computers share CPU time,
                manage memory and coordinate resources, through step-by-step simulations you control.
              </p>
              <div className="hero-actions">
                <Button to="/dashboard" className="button-accent button-lg">Open the workspace <Icon name="arrowRight" size={18} /></Button>
                <Button to="/challenges" className="button-secondary button-lg">Try a challenge</Button>
              </div>
              <ul className="hero-facts" aria-label="What is included">
                <li><strong>{simulatorModules.length}</strong> simulators</li>
                <li><strong>{algorithmCount}</strong> algorithms</li>
                <li><strong>No sign-in</strong> needed to explore</li>
              </ul>
            </div>
            <LandingPreview />
          </div>
        </section>

        <section id="modules" tabIndex={-1} className="public-section" aria-labelledby="module-heading">
          <div className="public-container">
            <div className="section-intro">
              <p className="hero-eyebrow">Modules</p>
              <h2 id="module-heading">Five simulators, one workspace</h2>
              <p>Each simulator shares the same controls: configure, run, step through and compare.</p>
            </div>
            <ol className="module-rows">
              {simulatorModules.map((module, index) => (
                <li key={module.path} data-module={moduleKey(module.path)}>
                  <span className="module-row-index num" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
                  <div className="module-row-diagram"><ModuleDiagram module={moduleKey(module.path)} /></div>
                  <div className="module-row-text">
                    <h3><Link to={module.path}>{module.title}</Link></h3>
                    <p>{module.description}</p>
                    <ul className="algorithm-chips" aria-label={module.title + ' algorithms'}>
                      {module.algorithms.map(name => <li key={name}>{name}</li>)}
                    </ul>
                  </div>
                  <span className="module-row-arrow" aria-hidden="true"><Icon name="arrowRight" size={20} /></span>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="how-it-works" tabIndex={-1} className="public-section public-section-alt" aria-labelledby="how-heading">
          <div className="public-container">
            <div className="section-intro">
              <p className="hero-eyebrow">How it works</p>
              <h2 id="how-heading">From inputs to understanding</h2>
            </div>
            <ol className="how-steps">
              {steps.map((step, index) => (
                <li key={step.title}>
                  <span className="how-number num" aria-hidden="true">{index + 1}</span>
                  <h3>{step.title}</h3>
                  <p>{step.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="public-section" aria-labelledby="practice-heading">
          <div className="public-container practice-grid">
            <div className="section-intro">
              <p className="hero-eyebrow">Practice and progress</p>
              <h2 id="practice-heading">Test what you learned</h2>
              <p>Challenge questions cover all five simulators. Guests can read every challenge.
                With a free account you can submit answers, get feedback, save simulations and track your progress.</p>
              <div className="hero-actions">
                <Button to="/challenges" className="button-lg">Browse challenges <Icon name="arrowRight" size={18} /></Button>
                <Button to="/register" className="button-ghost button-lg">Create an account</Button>
              </div>
            </div>
            <ul className="practice-list">
              <li><Icon name="target" size={20} /><div><strong>Challenge mode</strong><p>Guided questions with explained solutions and scoring.</p></div></li>
              <li><Icon name="bookmark" size={20} /><div><strong>Saved simulations</strong><p>Keep a configuration and reopen it later exactly as you left it.</p></div></li>
              <li><Icon name="history" size={20} /><div><strong>Progress dashboard</strong><p>Attempts, best scores and the modules you have practised.</p></div></li>
            </ul>
          </div>
        </section>
      </main>
      <footer className="public-footer">
        <div className="public-container public-footer-inner">
          <Logo size={24} />
          <p>Web Engineering semester project at Lahore Garrison University.</p>
          <nav aria-label="Footer">
            <Link to="/dashboard">Workspace</Link>
            <Link to="/challenges">Challenges</Link>
            <Link to="/login">Sign in</Link>
          </nav>
        </div>
      </footer>
    </div>
  )
}
