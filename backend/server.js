import express from 'express'
import cors from 'cors'

const app = express()
const host = '127.0.0.1'
const port = Number(process.env.PORT || 3000)
const frontendOrigin = process.env.FRONTEND_ORIGIN || 'http://localhost:5173'

app.use(cors({ origin: frontendOrigin }))
app.use(express.json())

app.get('/api/health', (_request, response) => {
  response.json({ status: 'ok' })
})

app.listen(port, host, () => {
  console.log(`ProcessLab API listening at http://${host}:${port}`)
})
