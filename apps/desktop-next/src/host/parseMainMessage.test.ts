import { expect, test } from 'vitest'
import { parseMainToHost } from './parseMainMessage'

test.each([
  [{ kind: 'config', hostBinary: null, appVersion: '1.0.0', packaged: false, replaces: null }, 0],
  [{ kind: 'attach', windowId: 7 }, 1],
  [{ kind: 'detach', windowId: 7 }, 0],
  [{ kind: 'policy', localSessions: false }, 0],
  [{ kind: 'woke' }, 0],
  [{ kind: 'at-work' }, 0],
  [{ kind: 'stop-agents' }, 0],
  [{ kind: 'film-place', id: 2, session: 'session_1' }, 0],
  [{ kind: 'tool-answer', id: 'tool_1', answer: { ok: true } }, 0],
  [{ kind: 'stop-session', session: 'session_1' }, 0],
  [{ kind: 'allow', session: 'session_1', request: 'request_1' }, 0],
  [{ kind: 'copied-token', text: null }, 0],
  [{ kind: 'sealed', id: 3, text: null, off: true }, 0],
  [{ kind: 'old-secret', id: 4, text: 'secret' }, 0],
])('accepts valid %j', (message, ports) => {
  expect(parseMainToHost(message, ports)).toEqual(message)
})

test.each([
  [{ kind: 'attach', windowId: 0 }, 1],
  [{ kind: 'attach', windowId: 1 }, 0],
  [{ kind: 'detach', windowId: -1 }, 0],
  [{ kind: 'policy', localSessions: 'yes' }, 0],
  [{ kind: 'film-place', id: 1.5, session: 's' }, 0],
  [{ kind: 'tool-answer', id: '', answer: null }, 0],
  [{ kind: 'tool-answer', id: 'x', answer: { text: 'x'.repeat(1_000_001) } }, 0],
  [{ kind: 'stop-session', session: '' }, 0],
  [{ kind: 'allow', session: 's', request: 42 }, 0],
  [{ kind: 'copied-token', text: 42 }, 0],
  [{ kind: 'sealed', id: 0, text: null }, 0],
  [{ kind: 'sealed', id: 2, text: null, off: 'true' }, 0],
  [{ kind: 'old-secret', id: 2, text: null, extra: true }, 0],
  [{ kind: 'unknown' }, 0],
  [{ kind: 'woke', extra: true }, 0],
])('rejects malformed %j', (message, ports) => {
  expect(parseMainToHost(message, ports)).toBeNull()
})

test('requires a single transferred port only for attach', () => {
  expect(parseMainToHost({ kind: 'attach', windowId: 1 }, 2)).toBeNull()
  expect(parseMainToHost({ kind: 'woke' }, 1)).toBeNull()
})
