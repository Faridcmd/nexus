import { chmod, mkdir, open, rename, rm, writeFile } from 'node:fs/promises'
import { basename, dirname, join } from 'node:path'
import { bounded, isNotesKey, type Note, noteOf } from '../shared/pdfNotes'

// What a person leaves in a PDF that is not in the file itself. The files are those of today's app (nexus #2510), in
// this app's own folder. What today's app kept is read when we have nothing yet, and never written.

const FILES = 500
const MAX_READING_BYTES = 4 * 1024 * 1024
const MAX_PATHS_BYTES = 12 * 1024 * 1024
const MAX_NOTES_BYTES = 128 * 1024 * 1024
const MAX_IMPORTS_BYTES = 12 * 1024 * 1024
type Kept = Record<string, { reading: unknown; at: number }>

/** The paths remembered, to find the notes of a file whose bytes changed. */
const PATHS = 2_000
const VERSION = 1
type Paths = Record<string, { key: string; at: number; id?: string }>
export interface NotesFor {
  key: string
  /** The file's own name for itself (`/ID`), which a copy keeps. */
  id?: string
  file: string
}

const isId = (id: unknown): id is string => typeof id === 'string' && /^[0-9a-f]{16,2048}$/.test(id)
const isPath = (file: unknown): file is string => typeof file === 'string' && file.length > 0 && file.length < 4096 && !file.includes('\0')

export function pdfFiles(own: string, todays: string, saving: boolean) {
  const readings = async (folder: string): Promise<Kept> => {
    try {
      const kept: unknown = JSON.parse(await readLimited(join(folder, 'pdf-reading.json'), MAX_READING_BYTES))
      return kept && typeof kept === 'object' && !Array.isArray(kept) ? Object.fromEntries(Object.entries(kept).slice(-FILES)) as Kept : {}
    } catch {
      return {}
    }
  }
  let mine: Promise<Kept> | undefined
  let writing = Promise.resolve()
  /** One at a time: two windows with one file would each write over the other's. */
  const inTurn = <T>(work: () => Promise<T>): Promise<T> => {
    const done = writing.then(work)
    writing = done.then(() => {}, () => {})
    return done
  }
  /** Where nothing may be written, for as long as the app is open. */
  const unsaved = new Map<string, readonly Note[]>()
  // An early save can move a damaged file aside before the first read.
  const damaged = new Set<string>()
  const mineIn = join(own, 'pdf-notes')
  const theirsIn = join(todays, 'pdf-notes')
  // Only the older app's files are optional. An unreadable file here might be overwritten by the next save.
  // A damaged file that stays where it is would be found again on each open: say it once.
  const left = new Set<string>()
  const damage = (about: string, mend: boolean): Damage => ({
    mend,
    tell(at) {
      if (!mend) {
        if (left.has(at)) return
        left.add(at)
      }
      damaged.add(about)
    },
  })
  // Without the list nothing says which file lost its notes. The older app's list is never ours to tell of.
  let listLost = false
  const lostList: Damage = {
    mend: saving,
    tell(at) {
      if (!saving) {
        if (left.has(at)) return
        left.add(at)
      }
      listLost = true
    },
  }
  /** `about`: the key that is asked for, which is not `key` when the file has changed. */
  const notesIn = (folder: string, key: string, about = key) => folder === mineIn
    ? readNotes(folder, key, damage(about, saving))
    : readNotes(folder, key, damage(about, false)).catch(() => undefined)
  async function rememberPath({ key, id, file }: NotesFor) {
    const list = join(mineIn, 'paths.json')
    const paths = await readPaths(mineIn, lostList)
    if (Object.hasOwn(paths, file) && paths[file]?.key === key && (!id || paths[file]?.id === id)) return
    const all = [...Object.entries(paths).filter(([path]) => path !== file), [file, { key, at: seconds(), ...(id && { id }) }] as const]
    await writeWhole(list, JSON.stringify(Object.fromEntries(all.sort(([, a], [, b]) => (a?.at ?? 0) - (b?.at ?? 0)).slice(-PATHS))))
  }
  return {
    async reading(file: unknown): Promise<unknown> {
      if (!isPath(file)) return null
      const known = await (mine ??= readings(own))
      const one = Object.hasOwn(known, file) ? known[file] : Object.entries(await readings(todays)).find(([path]) => path === file)?.[1]
      return one?.reading ?? null
    },
    async keepReading(file: unknown, reading: unknown): Promise<void> {
      if (!isPath(file) || !reading || typeof reading !== 'object') return
      let serialized: string
      try {
        serialized = JSON.stringify(reading)
        if (Buffer.byteLength(serialized) > 2_000) return
      } catch {
        return
      }
      const known = await (mine ??= readings(own))
      const all: Kept = Object.fromEntries(
        [...Object.entries(known).filter(([path]) => path !== file), [file, { reading, at: Date.now() }] as const].sort(([, a], [, b]) => (a?.at ?? 0) - (b?.at ?? 0)).slice(-FILES),
      )
      mine = Promise.resolve(all)
      // An administrator may allow no file of the person's work here: then it lasts as long as the app is open.
      if (saving) await inTurn(() => writeWhole(join(own, 'pdf-reading.json'), JSON.stringify(all))).catch(() => {})
    },

    /** `carried`: they are of the file as it was before, so each passage has to be found again. */
    async notes(of: NotesFor): Promise<{ notes: Note[]; carried: boolean; damaged?: true }> {
      const { key, id, file } = asked(of)
      if (!key || !file) return { notes: [], carried: false }
      return inTurn(async () => {
        const answer = (notes: Note[], carried: boolean) =>
          damaged.delete(key) ? { notes, carried, damaged: true as const } : { notes, carried }
        const waiting = unsaved.get(key)
        if (waiting) return answer([...waiting], saving)
        for (const folder of [mineIn, theirsIn]) {
          const found = await notesIn(folder, key)
          if (found) {
            // Repair a missing path on reopen, but a bad list must not hide notes found by key.
            if (saving && folder === mineIn) await rememberPath({ key, id, file }).catch(() => {})
            return answer(found, false)
          }
        }
        for (const folder of [mineIn, theirsIn]) {
          const paths = folder === mineIn ? await readPaths(folder, lostList) : await readPaths(folder).catch((): Paths => ({}))
          const before = Object.hasOwn(paths, file) ? paths[file] : undefined
          const same = id ? Object.values(paths).filter((one) => one?.id === id && one.key !== key).sort((a, b) => b.at - a.at)[0] : undefined
          for (const one of [before, same]) {
            const found = one && isNotesKey(one.key) && one.key !== key ? await notesIn(folder, one.key, key) : undefined
            if (found?.length) return answer(found, true)
          }
        }
        // A file with no notes at all may be the one that the damaged list led to.
        if (listLost) damaged.add(key)
        listLost = false
        return answer([], false)
      })
    },
    /** Answers whether they are there after a restart. */
    async keepNotes(of: NotesFor, some: unknown): Promise<boolean | 'notes-only'> {
      const { key, id, file } = asked(of)
      if (!key || !file || !Array.isArray(some)) return false
      const budget = { points: 200_000 }
      const notes = bounded(some.slice(0, 5_000).flatMap((one) => noteOf(one, budget) ?? []))
      if (!saving) {
        unsaved.set(key, notes)
        return false
      }
      return inTurn(async () => {
        try {
          // A last save can arrive before this process has opened the file. Preserve damaged originals too.
          await notesIn(mineIn, key)
          const at = join(mineIn, `${key}.json`)
          // Notes that are all deleted leave no file, unless today's app would bring them back.
          if (!notes.length && !(await readNotes(theirsIn, key).catch(() => []))) await rm(at, { force: true })
          else await writeWhole(at, notesText(key, notes))
        } catch {
          unsaved.set(key, notes)
          return false
        }
        unsaved.delete(key)
        return rememberPath({ key, id, file }).then(() => true, () => 'notes-only' as const)
      }).catch(() => false)
    },

    async imports(key: unknown): Promise<Imports> {
      if (!isNotesKey(key)) return NO_IMPORTS
      return (await readImports(own, key)) ?? (await readImports(todays, key)) ?? NO_IMPORTS
    },
    async keepImports(key: unknown, value: unknown): Promise<void> {
      if (!isNotesKey(key) || !saving || !value || typeof value !== 'object' || Array.isArray(value)) return
      const { imported, notNow } = value as { imported?: unknown; notNow?: unknown }
      if (!Array.isArray(imported)) return
      const text = JSON.stringify({ not_now: notNow === true, imported: imported.slice(0, 50_000).filter(isMark).sort() })
      await inTurn(() => writeWhole(join(own, 'pdf-imports', `${key}.json`), text)).catch(() => {})
    },
  }
}

interface Imports {
  imported: string[]
  notNow: boolean
}
const NO_IMPORTS: Imports = { imported: [], notNow: false }
const isMark = (id: unknown): id is string => typeof id === 'string' && id.length < 200
async function readImports(folder: string, key: string): Promise<Imports | undefined> {
  try {
    const { not_now, imported } = JSON.parse(await readLimited(join(folder, 'pdf-imports', `${key}.json`), MAX_IMPORTS_BYTES)) as { not_now?: unknown; imported?: unknown }
    return { notNow: not_now === true, imported: Array.isArray(imported) ? imported.slice(0, 50_000).filter(isMark) : [] }
  } catch {
    return
  }
}

const seconds = () => Math.floor(Date.now() / 1000)
/** What the page says is checked: a key becomes a file's name. */
const asked = (of: NotesFor | undefined) => ({ key: isNotesKey(of?.key) ? of.key : undefined, id: isId(of?.id) ? of.id : undefined, file: isPath(of?.file) ? of.file : undefined })
const notesText = (key: string, notes: readonly Note[]) => JSON.stringify({ version: VERSION, key, notes })

/** What to do with a file that does not read whole. `mend`: move it aside first, so that it may be written again. */
interface Damage { mend: boolean; tell(at: string): void }

/** Undefined: there are none. `damage` is told only after the damaged original is safe. */
async function readNotes(folder: string, key: string, damage?: Damage): Promise<Note[] | undefined> {
  const at = join(folder, `${key}.json`)
  const text = await optionalFile(at, MAX_NOTES_BYTES)
  if (text === undefined) return
  let kept: unknown[] | undefined
  try {
    const all = JSON.parse(text) as { version?: unknown; notes?: unknown }
    if ((all.version ?? VERSION) === VERSION && Array.isArray(all.notes)) kept = all.notes
  } catch {
    // Cut short, or no such file.
  }
  const budget = { points: 200_000 }
  const notes = kept?.slice(0, 5_000).flatMap((one) => noteOf(one, budget) ?? [])
  if (damage && (!notes || notes.length < kept!.length)) {
    if (damage.mend) await aside(at)
    damage.tell(at)
    if (damage.mend && notes) await writeWhole(at, notesText(key, notes)).catch(() => {})
  }
  return notes && bounded(notes)
}
/** Read at most a fixed number of bytes from an already-open file; never trust its reported size alone. */
async function readLimited(path: string, maximum: number): Promise<string> {
  const file = await open(path, 'r')
  try {
    const { size } = await file.stat()
    if (!Number.isSafeInteger(size) || size < 0 || size > maximum) throw new Error('PDF data file exceeds its size limit')
    const bytes = Buffer.alloc(size)
    let offset = 0
    while (offset < size) {
      const { bytesRead } = await file.read(bytes, offset, size - offset, offset)
      if (!bytesRead) throw new Error('PDF data file changed while being read')
      offset += bytesRead
    }
    return bytes.toString('utf8')
  } finally {
    await file.close()
  }
}

async function optionalFile(path: string, maximum = MAX_PATHS_BYTES) {
  try {
    return await readLimited(path, maximum)
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
    return undefined
  }
}
async function readPaths(folder: string, damage?: Damage): Promise<Paths> {
  const at = join(folder, 'paths.json')
  const text = await optionalFile(at, MAX_PATHS_BYTES)
  if (text === undefined) return {}
  try {
    const all: unknown = JSON.parse(text)
    if (all && typeof all === 'object' && !Array.isArray(all)) return Object.fromEntries(Object.entries(all).slice(-PATHS).filter(([path, value]) => isPath(path) && value && typeof value === 'object' && !Array.isArray(value) && isNotesKey((value as { key?: unknown }).key))) as Paths
  } catch {
    // Preserve the original before starting another list.
  }
  if (damage?.mend) await aside(at)
  damage?.tell(at)
  return {}
}
/** Never replace a damaged file if its backup failed. */
async function aside(path: string): Promise<void> {
  const name = join(dirname(path), `${basename(path, '.json')}.aside-${seconds()}`)
  for (let n = 0; n < 100; n++) {
    const to = `${name}${n ? `-${n}` : ''}.json`
    if ((await optionalFile(to)) === undefined) return rename(path, to)
  }
  throw new Error('Could not preserve damaged PDF notes')
}

/** Whole or not at all: a crash while writing leaves what was there. Only this user of the computer may read it. */
async function writeWhole(path: string, text: string) {
  try {
    await mkdir(join(path, '..'), { recursive: true })
    await writeFile(`${path}.new`, text, { mode: 0o600 })
    await chmod(`${path}.new`, 0o600)
    await rename(`${path}.new`, path)
  } catch (error) {
    await rm(`${path}.new`, { force: true }).catch(() => {})
    throw error
  }
}
