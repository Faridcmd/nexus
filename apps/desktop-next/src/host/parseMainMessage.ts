import type { MainToHost } from '@shared/ipc'

const isRecord = (value: unknown): value is Record<string, unknown> => {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false
  const prototype = Object.getPrototypeOf(value)
  return prototype === Object.prototype || prototype === null
}
const only = (value: Record<string, unknown>, keys: readonly string[]) =>
  Object.keys(value).every((key) => keys.includes(key)) && keys.every((key) => Object.hasOwn(value, key))
const shortString = (value: unknown, max = 4_096): value is string =>
  typeof value === 'string' && value.length > 0 && value.length <= max
const nullableString = (value: unknown, max = 4_096): value is string | null =>
  value === null || (typeof value === 'string' && value.length <= max)
const positiveId = (value: unknown): value is number => Number.isSafeInteger(value) && (value as number) > 0
const bounded = (root: unknown): boolean => {
  const stack: { value: unknown; depth: number }[] = [{ value: root, depth: 0 }]
  let count = 0
  while (stack.length) {
    const { value, depth } = stack.pop()!
    if (++count > 10_000 || depth > 12) return false
    if (value === undefined || value === null || typeof value === 'boolean' || typeof value === 'bigint') continue
    if (typeof value === 'number') { if (!Number.isFinite(value)) return false; continue }
    if (typeof value === 'string') { if (value.length > 1_000_000) return false; continue }
    if (value instanceof ArrayBuffer || ArrayBuffer.isView(value)) {
      if (value.byteLength > 8_000_000) return false
      continue
    }
    if (Array.isArray(value)) {
      if (value.length > 10_000) return false
      for (const item of value) stack.push({ value: item, depth: depth + 1 })
      continue
    }
    if (!isRecord(value)) return false
    const entries = Object.entries(value)
    if (entries.length > 10_000) return false
    for (const [key, item] of entries) {
      if (key.length > 1_000) return false
      stack.push({ value: item, depth: depth + 1 })
    }
  }
  return true
}

/** Validate Main → Host process messages before any handler or pending request is touched. */
export function parseMainToHost(value: unknown, transferredPortCount: number): MainToHost | null {
  if (!isRecord(value) || !Number.isSafeInteger(transferredPortCount) || transferredPortCount < 0) return null
  switch (value.kind) {
    case 'config':
      return transferredPortCount === 0 && only(value, ['kind', 'hostBinary', 'appVersion', 'packaged', 'replaces']) &&
        nullableString(value.hostBinary) && shortString(value.appVersion, 128) && typeof value.packaged === 'boolean' &&
        nullableString(value.replaces, 256) ? value as unknown as MainToHost : null
    case 'attach':
      return transferredPortCount === 1 && only(value, ['kind', 'windowId']) && positiveId(value.windowId)
        ? value as unknown as MainToHost : null
    case 'detach':
      return transferredPortCount === 0 && only(value, ['kind', 'windowId']) && positiveId(value.windowId)
        ? value as unknown as MainToHost : null
    case 'policy':
      return transferredPortCount === 0 && only(value, ['kind', 'localSessions']) && typeof value.localSessions === 'boolean'
        ? value as unknown as MainToHost : null
    case 'woke':
    case 'at-work':
    case 'stop-agents':
      return transferredPortCount === 0 && only(value, ['kind']) ? value as unknown as MainToHost : null
    case 'film-place':
      return transferredPortCount === 0 && only(value, ['kind', 'id', 'session']) && positiveId(value.id) && shortString(value.session, 512)
        ? value as unknown as MainToHost : null
    case 'tool-answer':
      return transferredPortCount === 0 && only(value, ['kind', 'id', 'answer']) && shortString(value.id, 512) && bounded(value.answer)
        ? value as unknown as MainToHost : null
    case 'stop-session':
      return transferredPortCount === 0 && only(value, ['kind', 'session']) && shortString(value.session, 512)
        ? value as unknown as MainToHost : null
    case 'allow':
      return transferredPortCount === 0 && only(value, ['kind', 'session', 'request']) && shortString(value.session, 512) && shortString(value.request, 4_096)
        ? value as unknown as MainToHost : null
    case 'copied-token':
      return transferredPortCount === 0 && only(value, ['kind', 'text']) && nullableString(value.text, 16_384)
        ? value as unknown as MainToHost : null
    case 'sealed':
      return transferredPortCount === 0 && (only(value, ['kind', 'id', 'text']) || only(value, ['kind', 'id', 'text', 'off'])) &&
        positiveId(value.id) && nullableString(value.text, 16_384) && (value.off === undefined || typeof value.off === 'boolean')
        ? value as unknown as MainToHost : null
    case 'old-secret':
      return transferredPortCount === 0 && only(value, ['kind', 'id', 'text']) && positiveId(value.id) && nullableString(value.text, 16_384)
        ? value as unknown as MainToHost : null
    default:
      return null
  }
}
