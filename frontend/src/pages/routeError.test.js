import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { isPageLoadError } from './routeError.js'

test('page download failures are recognized in each browser wording', () => {
  assert.equal(isPageLoadError(new TypeError('Failed to fetch dynamically imported module: https://x.test/assets/DiskScheduling-a1.js')), true)
  assert.equal(isPageLoadError(new TypeError('Importing a module script failed.')), true)
  assert.equal(isPageLoadError(new TypeError('error loading dynamically imported module: https://x.test/assets/Library-b2.js')), true)
  assert.equal(isPageLoadError(new Error('Cannot read properties of undefined')), false)
  assert.equal(isPageLoadError(undefined), false)
  assert.equal(isPageLoadError({ status: 404, statusText: 'Not Found' }), false)
})

test('the router registers the recovery screen for render and download failures', () => {
  const app = readFileSync(new URL('../App.jsx', import.meta.url), 'utf8')
  assert.match(app, /createBrowserRouter\(\[\{[^\]]*errorElement: <RouteError \/>/)
})

// Static guard for the Phase 28C narrow-screen fixes. The browser overflow scan is the real check.
test('workspace columns can shrink to the narrowest supported screen', () => {
  const read = path => readFileSync(new URL(path, import.meta.url), 'utf8')
  const simulation = read('../styles/simulation.css')
  assert.match(simulation, /\.simulation-stack \{ display: grid; grid-template-columns: minmax\(0, 1fr\);/)
  assert.match(simulation, /\.run-bar \{\s*display: grid;\s*grid-template-columns: auto minmax\(0, 1fr\);/)
  assert.match(simulation, /@media \(max-width: 24rem\) \{ \.run-bar:not\(\.run-bar-inline\) \{ grid-template-columns: minmax\(0, 1fr\); \} \}/)
  assert.match(read('../styles/components.css'), /@media \(max-width: 36rem\) \{ \.toolbar \{ grid-template-columns: minmax\(0, 1fr\); \} \}/)
  assert.match(read('../saved/saved.css'), /@media \(max-width: 36rem\) \{ \.saved-filters \{ grid-template-columns: minmax\(0, 1fr\); \} \}/)
})
