import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { recoverPreviousJobs, runExercise, validateInput } from './runner.js'

const root = resolve(fileURLToPath(new URL('../../dist/client', import.meta.url)))
const port = 4317
const host = `127.0.0.1:${port}`
const origin = `http://${host}`
const maxBody = 96 * 1024
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml' }
let busy = false
let recoveryError = 'Подготовка runner…'

function sendJson(response, status, data) {
  response.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' })
  response.end(JSON.stringify(data))
}

async function readJson(request) {
  const chunks = []
  let bytes = 0
  for await (const chunk of request) {
    bytes += chunk.length
    if (bytes > maxBody) throw new Error('Размер запроса превышен.')
    chunks.push(chunk)
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'))
}

const server = createServer(async (request, response) => {
  if (request.headers.host !== host) return sendJson(response, 403, { error: 'Недопустимый адрес.' })
  const path = new URL(request.url, origin).pathname
  if (path === '/api/check') {
    if (request.method !== 'POST' || request.headers.origin !== origin
      || !/^application\/json(?:\s*;|$)/i.test(request.headers['content-type'] ?? '')) {
      return sendJson(response, 403, { error: 'Запрос отклонён.' })
    }
    if (recoveryError) return sendJson(response, 503, { error: recoveryError })
    if (busy) return sendJson(response, 429, { error: 'Дождитесь завершения текущей проверки.' })
    let input
    try { input = await readJson(request) } catch { return sendJson(response, 400, { error: 'Некорректный запрос.' }) }
    if (!validateInput(input)) return sendJson(response, 400, { error: 'Неверный язык или слишком большой код.' })
    if (busy) return sendJson(response, 429, { error: 'Дождитесь завершения текущей проверки.' })
    busy = true
    try {
      return sendJson(response, 200, await runExercise(input.language, input.code))
    } catch (error) {
      console.error('Exercise runner failed:', error.message)
      return sendJson(response, 500, { error: error.message || 'Ошибка проверки.' })
    } finally { busy = false }
  }
  if (request.method !== 'GET') return sendJson(response, 405, { error: 'Метод не поддерживается.' })
  const name = path === '/' ? 'index.html' : path.slice(1)
  if (!/^(?:index\.html|assets\/[a-zA-Z0-9_.-]+)$/.test(name)) return sendJson(response, 404, { error: 'Не найдено.' })
  try {
    const data = await readFile(join(root, name))
    response.writeHead(200, { 'content-type': types[extname(name)] ?? 'application/octet-stream', 'x-content-type-options': 'nosniff', 'cache-control': 'no-store' })
    response.end(data)
  } catch { sendJson(response, 404, { error: 'Файл не найден. Сначала соберите прототип.' }) }
})

server.listen(port, '127.0.0.1', async () => {
  try {
    await recoverPreviousJobs()
    recoveryError = ''
  } catch (error) {
    recoveryError = `Runner недоступен: ${error.message}`
    console.error(recoveryError)
  }
  console.log(`Exercise prototype: ${origin}`)
})
