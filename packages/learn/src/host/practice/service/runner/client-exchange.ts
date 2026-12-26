import { type IncomingMessage, request, type RequestOptions } from 'node:http'

import { readRunnerJson } from './runner-json.ts'

export const exchangeRunnerJson = async (
  socketPath: string,
  token: string,
  { expectedStatus, ...options }: RequestOptions & { expectedStatus?: number },
  data?: string,
) => {
  if (!socketPath) throw new Error('Missing socket path')
  const response = await new Promise<IncomingMessage>((resolve, reject) => {
    request({ ...options, socketPath, headers: { authorization: `Bearer ${token}` } }, resolve)
      .on('error', reject)
      .end(data)
  })
  const status = response.statusCode
  if (expectedStatus !== undefined && status !== expectedStatus) {
    response.destroy()
    throw new Error('Unexpected runner response status')
  }
  const parsed = await readRunnerJson(response)
  if (typeof parsed === 'string') {
    response.destroy()
    throw new Error('Invalid runner response body')
  }
  return { status, body: parsed.body }
}
