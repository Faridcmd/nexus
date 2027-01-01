// The notes a person leaves in a PDF, in the form that today's app keeps them in (nexus #2796, pdf_notes.rs): the page
// and the main process read the same files. Places are points from a page's top left as drawn, to 1/64 of a point.

export const MOST_NOTES = 5_000
/** Bytes of one card's words. */
export const MOST_TEXT = 20_000
export const MOST_POINTS = 200_000
export const PEN_WIDTH = 1.5
export const CARD_SIZE: readonly [number, number] = [150, 96]

export const HUES = ['apricot', 'ice', 'mint', 'iris', 'orchid'] as const
export type Hue = (typeof HUES)[number]
export type Pair = readonly [x: number, y: number]
export interface PagePoint {
  page: number
  x: number
  y: number
}
/** On the desk beside the pages, in pixels of the view. */
export interface DeskSpot {
  x: number
  y: number
}
export interface Ink {
  width: number
  strokes: readonly (readonly Pair[])[]
}
export interface Card {
  text: string
  /** From the passage's first line, so that it follows it. */
  offset: Pair
  size: Pair
  ink: Ink
}
export interface Passage {
  anchor: { quote: { exact: string; prefix: string; suffix: string }; position: { page: number; start: number } }
  at: PagePoint
  text: string
}
export type Kind = { kind: 'spot'; at: PagePoint } | ({ kind: 'passage' } & Passage) | { kind: 'desk'; at: DeskSpot } | { kind: 'ink'; page: number; ink: Ink }
export interface Note {
  id: string
  hue: Hue
  kind: Kind
  card: Card | null
  /** Seconds since 1970. */
  created: number
  edited: number
  /** Where it lies on the desk while it is off its page. */
  lifted?: DeskSpot
}

/** To 1/64 of a point: sums and differences stay exact. */
export const snap = (value: number) => (Number.isFinite(value) ? Math.round(value * 64) / 64 : 0)

class Damaged extends Error {}
const fail = (): never => {
  throw new Damaged()
}
const record = (value: unknown): Record<string, unknown> => (typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : fail())
const number = (value: unknown): number => (typeof value === 'number' && Number.isFinite(value) ? value : fail())
const whole = (value: unknown): number => (Number.isSafeInteger(value) && (value as number) >= 0 ? (value as number) : fail())
const text = (value: unknown): string => (typeof value === 'string' ? value : fail())
const pair = (value: unknown): Pair => (Array.isArray(value) && value.length === 2 ? [snap(number(value[0])), snap(number(value[1]))] : fail())
const desk = (value: unknown): DeskSpot => ({ x: snap(number(record(value).x)), y: snap(number(record(value).y)) })
const page = (value: unknown) => Math.max(whole(value), 1)
const point = (value: unknown): PagePoint => ({ page: page(record(value).page), ...desk(value) })

interface ParseBudget { points: number }
function ink(value: unknown, budget: ParseBudget): Ink {
  const { width, strokes } = record(value)
  const wide = number(width)
  if (!Array.isArray(strokes) || strokes.length > MOST_POINTS) return fail()
  let count = 0
  const lines = strokes.map((stroke: unknown) => {
    if (!Array.isArray(stroke) || stroke.length > budget.points - count) return fail()
    count += stroke.length
    return stroke.map(pair)
  }).filter((stroke) => stroke.length)
  budget.points -= count
  return { width: lines.length && wide > 0 ? snap(wide) : PEN_WIDTH, strokes: lines }
}
/** At most MOST_TEXT bytes, whole letters. */
function short(words: string): string {
  const all = new TextEncoder().encode(words)
  if (all.length <= MOST_TEXT) return words
  let end = MOST_TEXT
  while ((all[end]! & 0xc0) === 0x80) end--
  return new TextDecoder().decode(all.subarray(0, end))
}
export const newCard = (): Card => ({ text: '', offset: [0, 0], size: CARD_SIZE, ink: { width: PEN_WIDTH, strokes: [] } })
function card(value: unknown, budget: ParseBudget): Card {
  const { text: words, offset, size, ink: drawn } = record(value)
  const [wide, tall] = pair(size)
  return { text: short(text(words)), offset: pair(offset), size: [Math.max(wide, 1), Math.max(tall, 1)], ink: drawn === undefined ? newCard().ink : ink(drawn, budget) }
}
function kind(value: unknown, budget: ParseBudget): Kind {
  const all = record(value)
  switch (all.kind) {
    case 'spot':
      return { kind: 'spot', at: point(all.at) }
    case 'desk':
      return { kind: 'desk', at: desk(all.at) }
    case 'ink':
      return { kind: 'ink', page: page(all.page), ink: ink(all.ink, budget) }
    case 'passage': {
      const { quote, position } = record(all.anchor)
      const { exact, prefix = '', suffix = '' } = record(quote)
      const { page: on, start } = record(position)
      return { kind: 'passage', anchor: { quote: { exact: short(text(exact)), prefix: short(text(prefix)), suffix: short(text(suffix)) }, position: { page: whole(on), start: whole(start) } }, at: point(all.at), text: short(text(all.text)) }
    }
    default:
      return fail()
  }
}

/** A note as it is kept: whole and within bounds. Undefined for one that is damaged. */
export function noteOf(value: unknown, budget: ParseBudget = { points: MOST_POINTS }): Note | undefined {
  try {
    const local = { points: budget.points }
    const all = record(value)
    const what = kind(all.kind, local)
    const has = all.card === null || all.card === undefined ? null : card(all.card, local)
    // Ink on the page has no card, and a card on a page or on the desk is one.
    const own = what.kind === 'ink' ? null : what.kind === 'passage' ? has : { ...(has ?? newCard()), offset: [0, 0] as const }
    const lifted = all.lifted && own && what.kind !== 'desk' ? desk(all.lifted) : undefined
    const note = { id: text(all.id) || fail(), hue: HUES.includes(all.hue as Hue) ? (all.hue as Hue) : fail(), kind: what, card: own, created: whole(all.created), edited: whole(all.edited), ...(lifted && { lifted }) }
    budget.points = local.points
    return note
  } catch (error) {
    if (error instanceof Damaged) return
    throw error
  }
}

const inkPoints = ({ strokes }: Ink) => strokes.reduce((sum, stroke) => sum + stroke.length, 0)
export const pointsOf = ({ kind: what, card: own }: Note) => (what.kind === 'ink' ? inkPoints(what.ink) : 0) + (own ? inkPoints(own.ink) : 0)

/** As many as one PDF keeps. */
export function bounded(notes: readonly Note[]): Note[] {
  let points = 0
  const over = notes.findIndex((note, n) => n >= MOST_NOTES || (points += pointsOf(note)) > MOST_POINTS)
  return over < 0 ? [...notes] : notes.slice(0, over)
}
export const isNotesKey = (key: unknown): key is string => typeof key === 'string' && /^[0-9a-f]{1,12}-[0-9a-f]{32}$/.test(key)
