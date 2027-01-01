import type { HostMethod } from './contract'
import type { RpcCore, RpcRequest, RpcSpeech, ToHost } from './ipc'

const isRecord = (value: unknown): value is Record<string, unknown> => {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false
  const prototype = Object.getPrototypeOf(value)
  return prototype === Object.prototype || prototype === null
}

const boundedValue = (root: unknown): boolean => {
  const stack: { value: unknown; depth: number }[] = [{ value: root, depth: 0 }]
  let visited = 0
  while (stack.length) {
    const { value, depth } = stack.pop()!
    if (++visited > 10_000 || depth > 12) return false
    if (value === undefined || value === null || typeof value === 'boolean' || typeof value === 'bigint' || typeof value === 'number') {
      if (typeof value === 'number' && !Number.isFinite(value)) return false
      continue
    }
    if (typeof value === 'string') {
      if (value.length > 1_000_000) return false
      continue
    }
    if (value instanceof ArrayBuffer) {
      if (value.byteLength > 8_000_000) return false
      continue
    }
    if (ArrayBuffer.isView(value)) {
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

const hasOnlyKeys = (value: Record<string, unknown>, keys: readonly string[]) =>
  Object.keys(value).every((key) => keys.includes(key)) && keys.every((key) => Object.hasOwn(value, key))

/**
 * Validate the window → host wire envelope before dispatch. Method-specific parameter
 * validation remains the responsibility of each RPC handler and is deliberately separate.
 */
export function parseToHostMessage(
  value: unknown,
  transferredPortCount: number,
  isHostMethod: (method: string) => method is HostMethod,
): ToHost | null {
  if (!isRecord(value) || !Number.isSafeInteger(transferredPortCount) || transferredPortCount < 0) return null
  if (value.kind === 'req') {
    if (transferredPortCount !== 0 || !hasOnlyKeys(value, ['kind', 'id', 'method']) && !hasOnlyKeys(value, ['kind', 'id', 'method', 'params'])) return null
    if (!Number.isSafeInteger(value.id) || (value.id as number) <= 0) return null
    if (typeof value.method !== 'string' || !isHostMethod(value.method)) return null
    if (Object.hasOwn(value, 'params') && value.params !== undefined && (!isRecord(value.params) || !boundedValue(value.params))) return null
    return value as unknown as RpcRequest
  }
  if (value.kind === 'core') {
    if (transferredPortCount !== 1 || !hasOnlyKeys(value, ['kind', 'server'])) return null
    if (value.server !== 'local' && value.server !== 'cloud' && value.server !== 'nexus') return null
    return value as unknown as RpcCore
  }
  if (value.kind === 'speech') {
    if (transferredPortCount !== 1 || !hasOnlyKeys(value, ['kind'])) return null
    return value as unknown as RpcSpeech
  }
  return null
}
