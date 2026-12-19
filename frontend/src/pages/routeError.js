// Browsers word a failed page download differently: Chromium, Safari and Firefox in that order.
const loadFailure = /dynamically imported module|Importing a module script failed|error loading dynamically imported module/i

// True when the router error comes from a page file that could not be downloaded.
export function isPageLoadError(error) {
  return loadFailure.test(String(error?.message ?? error ?? ''))
}
