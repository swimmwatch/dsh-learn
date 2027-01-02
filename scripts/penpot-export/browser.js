;(async () => {
  const request = /* PENPOT_EXPORT_REQUEST */ null
  const transitMedia = 'application/transit+json'
  const zipMedia = ['application/zip', 'application/octet-stream']
  const uuidSource = '[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}'
  const uuid = new RegExp(`^${uuidSource}$`, 'u')
  const asset = new RegExp(`^/assets/by-id/${uuidSource}$`, 'u')
  const jobStates = ['queued', 'running', 'ended', 'error', 'cancelled']
  const maxZipBytes = 8 * 1024 * 1024
  const encodeChunkBytes = 8192

  // Only the payload's own errors can define a returned error code.
  class PayloadError extends Error {}

  function isId(value) {
    return typeof value === 'string' && uuid.test(value)
  }

  function untagId(value) {
    return typeof value === 'string' ? value.replace(/^~u/u, '') : undefined
  }

  function isWorkspaceRoute(url) {
    if (url.pathname !== '/') return false
    const { hash, searchParams } = url
    const legacy = hash === '#/workspace'
    const screens = searchParams.getAll('screen')
    if (legacy) {
      if (screens.length !== 0) return false
    } else {
      // URL.hash is empty for both an absent fragment and a trailing bare '#'.
      if (url.href.includes('#')) return false
      if (screens.length !== 1 || screens[0] !== 'workspace') return false
    }
    for (const key of searchParams.keys()) {
      if (!['screen', 'file-id', 'team-id', 'page-id'].includes(key)) return false
    }
    // The active page is a route field, not the manifest's export target.
    return ['team-id', 'page-id'].every((key) => {
      const ids = searchParams.getAll(key)
      if (legacy && ids.length === 0) return true
      return ids.length === 1 && isId(ids[0])
    })
  }

  function editorLocation() {
    if (window !== window.top || !isId(request?.file)) {
      throw new PayloadError('editor-origin-file-guard')
    }
    const url = new URL(window.location.href)
    const fileIds = url.searchParams.getAll('file-id')
    if (url.origin !== request.origin || fileIds.length !== 1 || fileIds[0] !== request.file) {
      throw new PayloadError('editor-origin-file-guard')
    }
    if (url.protocol !== 'https:' && url.protocol !== 'http:') {
      throw new PayloadError('editor-origin-file-guard')
    }
    if (!isWorkspaceRoute(url)) {
      throw new PayloadError('editor-origin-file-guard')
    }
    return url
  }

  function revisionPath(url) {
    const teamIds = url.searchParams.getAll('team-id')
    if (teamIds.length !== 1 || !isId(teamIds[0])) {
      throw new PayloadError('editor-origin-file-guard')
    }
    if (request.project === undefined) {
      return `/api/main/methods/get-team-recent-files?team-id=${teamIds[0]}`
    }
    if (!isId(request.project)) throw new PayloadError('request-guard')
    return `/api/main/methods/get-project-files?project-id=${request.project}`
  }

  function exportBody() {
    const { page, ids } = request
    if (!isId(page) || !Array.isArray(ids)) throw new PayloadError('request-guard')
    if (ids.length < 1 || ids.length > 4 || !ids.every(isId)) {
      throw new PayloadError('request-guard')
    }
    return JSON.stringify({
      '~:cmd': '~:export-shapes',
      '~:force-multiple': true,
      '~:is-wasm': false,
      '~:name': 'penpot-boards',
      '~:exports': ids.map((id) => ({
        '~:file-id': `~u${request.file}`,
        '~:page-id': `~u${page}`,
        '~:object-id': `~u${id}`,
        '~:type': '~:png',
        '~:suffix': '',
        '~:scale': 1,
        '~:name': id,
      })),
    })
  }

  function readUri(value) {
    if (typeof value === 'string') return value.replace(/^~r/u, '')
    if (Array.isArray(value) && value[0] === '~#uri') return value[1]
    return value?.['~#uri']
  }

  function assetPath(value, origin) {
    if (typeof value !== 'string') throw new PayloadError('asset-uri')
    // Test the literal path, not a URL-normalized path that could hide traversal or escapes.
    const path = value.startsWith(origin) ? value.slice(origin.length) : value
    if (!asset.test(path)) throw new PayloadError('asset-guard')
    return path
  }

  function getPath(url) {
    switch (request.op) {
      case 'revision':
        return revisionPath(url)
      case 'submit':
        return '/api/export/jobs'
      case 'poll':
        if (!isId(request.id)) throw new PayloadError('request-guard')
        return `/api/export/jobs/${request.id}`
      case 'download':
        return assetPath(request.path, url.origin)
      default:
        throw new PayloadError('request-guard')
    }
  }

  function transitMap(data) {
    if (!Array.isArray(data)) {
      if (data !== null && typeof data === 'object') return data
      throw new PayloadError('transit-map')
    }
    if (data[0] !== '^ ' || data.length % 2 !== 1) throw new PayloadError('transit-map')
    const entries = Object.create(null)
    for (let index = 1; index < data.length; index += 2) {
      const key = data[index]
      if (typeof key !== 'string') throw new PayloadError('transit-map')
      if (Object.hasOwn(entries, key)) throw new PayloadError('transit-map')
      entries[key] = data[index + 1]
    }
    return entries
  }

  function parseModified(value) {
    if (typeof value !== 'string') return Number.NaN
    if (/^~m\d{13}$/u.test(value)) return Number(value.slice(2))
    if (/^~t\d{4}-/u.test(value)) return Date.parse(value.slice(2))
    return Number.NaN
  }

  function readRevision(data) {
    if (!Array.isArray(data)) throw new PayloadError('revision-schema')
    const matches = data.map(transitMap).filter((entry) => untagId(entry['~:id']) === request.file)
    if (matches.length !== 1) throw new PayloadError('revision-schema')
    const [row] = matches
    const revn = row?.['~:revn']
    if (!Number.isSafeInteger(revn)) throw new PayloadError('revision-schema')
    const project = untagId(row['~:project-id'])
    const modifiedMs = parseModified(row['~:modified-at'])
    if (!isId(project) || !Number.isSafeInteger(modifiedMs)) {
      throw new PayloadError('revision-metadata-schema')
    }
    if (request.project !== undefined && project !== request.project) {
      throw new PayloadError('revision-metadata-schema')
    }
    return { file: request.file, project, revn, modifiedMs }
  }

  function readCount(value) {
    if (value === undefined) return undefined
    if (!Number.isSafeInteger(value) || value < 0) throw new PayloadError('job-schema')
    return value
  }

  function readBackend(value) {
    if (value === 'browser' || value === '~:browser') return 'browser'
    return undefined
  }

  function recoverSubmitId(data) {
    if (!Array.isArray(data) || data[0] !== '^ ' || data.length % 2 !== 1) return undefined
    const ids = []
    for (let index = 1; index < data.length; index += 2) {
      if (data[index] === '~:id') ids.push(untagId(data[index + 1]))
    }
    return ids.length === 1 && isId(ids[0]) ? ids[0] : undefined
  }

  function jobMap(data) {
    try {
      return transitMap(data)
    } catch (error) {
      const id = request.op === 'submit' ? recoverSubmitId(data) : undefined
      if (id !== undefined) return { '~:id': id }
      throw error
    }
  }

  /**
   * Keep the submit identity separately from progress so malformed metadata cannot hide an accepted job.
   * @param data Decoded Transit job response.
   * @param origin Exact authorized editor origin used to validate an ended poll's asset.
   * @returns Only the job data needed to record or verify the export.
   */
  function readJob(data, origin) {
    const job = jobMap(data)
    const id = untagId(job['~:id'])
    const state = job['~:state']
    if (!isId(id)) throw new PayloadError('job-schema')
    if (request.op === 'submit') {
      // Return the accepted ID even if other fields are unusable; the caller records it before stopping.
      const total = job['~:total']
      return {
        id,
        state: jobStates.includes(state) ? state : undefined,
        total: Number.isSafeInteger(total) ? total : undefined,
        backend: readBackend(job['~:backend']),
      }
    }
    if (!jobStates.includes(state) || id !== request.id) throw new PayloadError('job-schema')
    const result = {
      id,
      state,
      done: readCount(job['~:done']),
      total: readCount(job['~:total']),
      backend: readBackend(job['~:backend']),
    }
    if (state !== 'ended') return result
    return { ...result, path: assetPath(readUri(job['~:resource-uri']), origin) }
  }

  async function readZip(response, media) {
    if (!zipMedia.includes(media)) throw new PayloadError('zip-content-type')
    if (!response.body) throw new PayloadError('zip-body')
    const reader = response.body.getReader()
    const chunks = []
    let bytes = 0
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      bytes += value.length
      if (bytes > maxZipBytes) {
        // The size failure takes priority over a failure to cancel the stream.
        await reader.cancel().catch(() => undefined)
        throw new PayloadError('zip-byte-limit')
      }
      for (let index = 0; index < value.length; index += encodeChunkBytes) {
        chunks.push(String.fromCharCode(...value.subarray(index, index + encodeChunkBytes)))
      }
    }
    return { bytes, zip: btoa(chunks.join('')) }
  }

  async function send(url) {
    const path = getPath(url)
    const body = request.op === 'submit' ? exportBody() : undefined
    const download = request.op === 'download'
    const headers = {
      Accept: download ? zipMedia.join(',') : transitMedia,
      'X-Client': 'dsh-learn-penpot-export/1',
    }
    if (body !== undefined) headers['Content-Type'] = transitMedia
    // An absolute URL is required: the document's base tag must not control the destination.
    return window.fetch(new URL(path, url.origin).href, {
      method: body === undefined ? 'GET' : 'POST',
      mode: 'same-origin',
      credentials: 'same-origin',
      redirect: 'error',
      cache: 'no-store',
      body,
      headers,
      signal: AbortSignal.timeout(download ? 12000 : 8000),
    })
  }

  async function readResponse(response, origin) {
    const http = response.status
    if (!response.ok) return { http }
    const media = response.headers.get('content-type')?.split(';')[0]
    if (request.op === 'download') return { http, ...(await readZip(response, media)) }
    if (media !== transitMedia) throw new PayloadError('transit-content-type')
    const data = await response.json()
    const fields = request.op === 'revision' ? readRevision(data) : readJob(data, origin)
    return { http, ...fields }
  }

  function errorCode(error) {
    if (error instanceof PayloadError) return error.message
    switch (error?.name) {
      case 'TimeoutError':
        return 'fetch-TimeoutError'
      case 'AbortError':
        return 'fetch-AbortError'
      case 'TypeError':
        return 'fetch-TypeError'
      case 'SyntaxError':
        return 'invalid-response-json'
      default:
        return 'unexpected-client-error'
    }
  }

  try {
    const url = editorLocation()
    const response = await send(url)
    return await readResponse(response, url.origin)
  } catch (error) {
    return { error: errorCode(error) }
  }
})()
