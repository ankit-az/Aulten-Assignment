// An error whose message is safe to show to dashboard users.
export class SourceError extends Error {
  name = 'SourceError'
}

/**
 * GET a JSON document from an upstream system. Every way the call can fail
 * becomes a SourceError with a plain-English message: no answer in time,
 * unreachable, a non-2xx status, or a body that is not JSON.
 */
export async function fetchJson(url, { sourceName, timeoutMs }) {
  const signal = AbortSignal.timeout(timeoutMs)
  let response
  try {
    response = await fetch(url, { headers: { accept: 'application/json' }, signal })
  } catch (error) {
    throw toSourceError(error, sourceName, timeoutMs)
  }

  if (!response.ok) {
    throw new SourceError(`${sourceName} responded with HTTP ${response.status}`)
  }

  try {
    return await response.json()
  } catch (error) {
    if (signal.aborted) throw toSourceError(error, sourceName, timeoutMs)
    throw new SourceError(`${sourceName} returned a response that is not valid JSON`, { cause: error })
  }
}

function toSourceError(error, sourceName, timeoutMs) {
  if (error.name === 'TimeoutError') {
    return new SourceError(`${sourceName} did not respond within ${timeoutMs / 1000}s`, { cause: error })
  }
  return new SourceError(`${sourceName} could not be reached`, { cause: error })
}
