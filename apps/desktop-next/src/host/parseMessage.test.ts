import { expect, test } from 'vitest'
import { parseToHostMessage } from './parseMessage'

const known = (method: string): method is import('@shared/contract').HostMethod => method === 'auth.state'

test('accepts a bounded request with a known host method and no transferred ports', () => {
  expect(parseToHostMessage({ kind: 'req', id: 1, method: 'auth.state', params: {} }, 0, known)).toEqual({
    kind: 'req', id: 1, method: 'auth.state', params: {},
  })
})

test.each([
  [{ kind: 'req', id: 0, method: 'auth.state' }, 0],
  [{ kind: 'req', id: Number.MAX_SAFE_INTEGER + 1, method: 'auth.state' }, 0],
  [{ kind: 'req', id: 2, method: 'auth.deleteEverything' }, 0],
  [{ kind: 'req', id: 2, method: 'auth.state' }, 1],
  [{ kind: 'req', id: 2, method: 'auth.state', extra: true }, 0],
  [{ kind: 'core', server: 'unknown' }, 1],
  [{ kind: 'core', server: 'local' }, 0],
  [{ kind: 'speech', extra: 'unexpected' }, 1],
  [{ kind: 'speech' }, 0],
  [{ kind: 'unknown' }, 0],
])('rejects malformed or unexpected wire messages: %j', (message, ports) => {
  expect(parseToHostMessage(message, ports, known)).toBeNull()
})

test('rejects oversized and non-record request parameters', () => {
  expect(parseToHostMessage({ kind: 'req', id: 1, method: 'auth.state', params: [] }, 0, known)).toBeNull()
  expect(parseToHostMessage({ kind: 'req', id: 1, method: 'auth.state', params: { text: 'x'.repeat(1_000_001) } }, 0, known)).toBeNull()
})

test('accepts only a single transferred port for core and speech channels', () => {
  expect(parseToHostMessage({ kind: 'core', server: 'nexus' }, 1, known)).toEqual({ kind: 'core', server: 'nexus' })
  expect(parseToHostMessage({ kind: 'speech' }, 1, known)).toEqual({ kind: 'speech' })
})
