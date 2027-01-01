// Runtime bounds for values arriving from renderer IPC. TypeScript contracts do not validate
// structured-clone data at the process boundary.
const MAX_DEPTH = 32
const MAX_NODES = 100_000
const MAX_ARRAY = 50_000
const MAX_KEYS = 10_000
const MAX_KEY_LENGTH = 512
const MAX_STRING_BYTES = 28 * 1024 * 1024
const MAX_TOTAL_STRING_BYTES = 32 * 1024 * 1024
const MAX_BINARY_BYTES = 128 * 1024 * 1024
const MAX_TOTAL_BYTES = 160 * 1024 * 1024

/** False for malformed or unreasonably large renderer-controlled IPC values. */
export function boundedIpcParams(value: unknown): boolean {
  if (typeof value !== 'object' || value === null || Array.isArray(value) || ArrayBuffer.isView(value) || value instanceof ArrayBuffer) return false
  const active = new WeakSet<object>()
  let nodes = 0
  let strings = 0
  let binary = 0

  const visit = (item: unknown, depth: number): boolean => {
    if (++nodes > MAX_NODES || depth > MAX_DEPTH) return false
    if (item === null || item === undefined || typeof item === 'boolean') return true
    if (typeof item === 'number') return Number.isFinite(item)
    if (typeof item === 'string') {
      const size = Buffer.byteLength(item, 'utf8')
      strings += size
      return size <= MAX_STRING_BYTES && strings <= MAX_TOTAL_STRING_BYTES
    }
    if (typeof item !== 'object') return false
    if (active.has(item)) return false
    active.add(item)

    if (item instanceof ArrayBuffer) {
      binary += item.byteLength
      active.delete(item)
      return item.byteLength <= MAX_BINARY_BYTES && binary <= MAX_TOTAL_BYTES
    }
    if (ArrayBuffer.isView(item)) {
      if (!(item instanceof Uint8Array)) {
        active.delete(item)
        return false
      }
      binary += item.byteLength
      active.delete(item)
      return item.byteLength <= MAX_BINARY_BYTES && binary <= MAX_TOTAL_BYTES
    }
    if (Array.isArray(item)) {
      if (item.length > MAX_ARRAY) {
        active.delete(item)
        return false
      }
      for (const entry of item) {
        if (!visit(entry, depth + 1)) {
          active.delete(item)
          return false
        }
      }
      active.delete(item)
      return true
    }

    const prototype = Object.getPrototypeOf(item)
    if (prototype !== Object.prototype && prototype !== null) {
      active.delete(item)
      return false
    }
    const keys = Object.keys(item)
    if (keys.length > MAX_KEYS) {
      active.delete(item)
      return false
    }
    for (const key of keys) {
      if (key.length > MAX_KEY_LENGTH || !visit((item as Record<string, unknown>)[key], depth + 1)) {
        active.delete(item)
        return false
      }
    }
    active.delete(item)
    return true
  }

  return visit(value, 0)
}


/** Extra field-level checks for IPC methods whose values directly affect window/session state. */
export function validAppParams(method: string, value: unknown): boolean {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false
  const params = value as Record<string, unknown>
  switch (method) {
    case 'app.desktop.showing':
      return params.session === null || (typeof params.session === 'string' && params.session.length <= 256)
    case 'app.desktop.unsaved':
      return Number.isSafeInteger(params.count) && (params.count as number) >= 0 && (params.count as number) <= 10_000 && typeof params.kept === 'boolean'
    case 'app.desktop.recordShortcut':
    case 'app.desktop.claimLinks':
      return typeof params.on === 'boolean'
    case 'app.desktop.coAuthor':
      return params.on === undefined || typeof params.on === 'boolean'
    default:
      return true
  }
}
