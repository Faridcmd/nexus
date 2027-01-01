import { createHash } from 'node:crypto'
import { chmod, mkdir, open, readdir, rename, rm, stat, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

// The files of messages that are not sent yet: one folder for each person and organization, one file each, which only
// this user of the computer may read. The page keeps their names beside the draft (renderer models/kept.ts).

/** As the composer's limit for one file. */
const MAX = 100 * 1024 * 1024
const MAX_SCOPE = 2_048
const MAX_KEEP = 10_000
const OLD = 60 * 60 * 1000

export function draftFiles(root: string) {
  // Hashed: what the page says never becomes a path.
  const folder = (scope: unknown) => (typeof scope === 'string' && scope.length > 0 && scope.length <= MAX_SCOPE ? join(root, createHash('sha256').update(scope).digest('hex')) : undefined)
  const file = (scope: unknown, id: unknown) => {
    const at = folder(scope)
    return at && typeof id === 'string' && /^[\w-]{1,100}$/.test(id) ? join(at, id) : undefined
  }
  return {
    async keep(scope: unknown, id: unknown, data: unknown): Promise<boolean> {
      const path = file(scope, id)
      const bytes = data instanceof ArrayBuffer ? new Uint8Array(data) : ArrayBuffer.isView(data) ? new Uint8Array(data.buffer, data.byteOffset, data.byteLength) : undefined
      if (!path || !bytes || bytes.byteLength > MAX) return false
      try {
        await mkdir(folder(scope)!, { recursive: true, mode: 0o700 })
        // Whole or not at all: a crash while writing leaves no half of a file under its name.
        await writeFile(`${path}.part`, bytes, { mode: 0o600 })
        await chmod(`${path}.part`, 0o600)
        await rename(`${path}.part`, path)
        return true
      } catch {
        await rm(`${path}.part`, { force: true }).catch(() => {})
        return false
      }
    },
    async read(scope: unknown, id: unknown): Promise<ArrayBuffer | null> {
      const path = file(scope, id)
      if (!path) return null
      // Check the opened file itself before allocating its contents; a prior stat(path) would leave a
      // replacement race between the size check and the read.
      const handle = await open(path, 'r').catch(() => null)
      if (!handle) return null
      try {
        const { size } = await handle.stat()
        if (!Number.isSafeInteger(size) || size < 0 || size > MAX) return null
        const bytes = await handle.readFile()
        if (bytes.byteLength > MAX) return null
        return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer
      } finally {
        await handle.close()
      }
    },
    async drop(scope: unknown, id: unknown): Promise<void> {
      const path = file(scope, id)
      if (path) await rm(path, { force: true })
    },
    async sweep(scope: unknown, keep: unknown, now = Date.now()): Promise<void> {
      const at = folder(scope)
      if (!at || !Array.isArray(keep) || keep.length > MAX_KEEP) return
      const named = new Set(keep.filter((name): name is string => typeof name === 'string' && /^[\w-]{1,100}$/.test(name)))
      for (const name of await readdir(at).catch(() => [])) {
        if (named.has(name)) continue
        const { mtimeMs } = await stat(join(at, name)).catch(() => ({ mtimeMs: now }))
        if (now - mtimeMs > OLD) await rm(join(at, name), { force: true })
      }
    },
  }
}
