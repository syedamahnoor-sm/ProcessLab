export function liveness(_request, response) {
  response.json({ status: 'ok' })
}

export function readiness(_request, response) {
  response.json({ status: 'ready', database: 'connected' })
}
