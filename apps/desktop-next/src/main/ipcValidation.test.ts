import { describe, expect, it } from 'vitest'
import { boundedIpcParams, validAppParams } from './ipcValidation'

describe('renderer IPC parameter bounds', () => {
  it('accepts ordinary structured-clone values and supported binary payloads', () => {
    expect(boundedIpcParams({ path: '/session/th_1', count: 2, data: new Uint8Array(1024), draft: new ArrayBuffer(1024) })).toBe(true)
    expect(boundedIpcParams({})).toBe(true)
    expect(boundedIpcParams(undefined)).toBe(false)
    expect(boundedIpcParams('not-an-object')).toBe(false)
    expect(boundedIpcParams([])).toBe(false)
  })

  it('rejects oversized strings, arrays, objects and binary payloads', () => {
    expect(boundedIpcParams('x'.repeat(28 * 1024 * 1024 + 1))).toBe(false)
    expect(boundedIpcParams(Array(50_001).fill(null))).toBe(false)
    expect(boundedIpcParams(Object.fromEntries(Array.from({ length: 10_001 }, (_, index) => [String(index), true])))).toBe(false)
    expect(boundedIpcParams(new Uint8Array(128 * 1024 * 1024 + 1))).toBe(false)
  })

  it('rejects excessive nesting, cycles and unsupported object types', () => {
    let nested: unknown = null
    for (let index = 0; index < 34; index++) nested = [nested]
    expect(boundedIpcParams(nested)).toBe(false)
    const cycle: Record<string, unknown> = {}
    cycle.self = cycle
    expect(boundedIpcParams(cycle)).toBe(false)
    expect(boundedIpcParams(new Date())).toBe(false)
    expect(boundedIpcParams(Number.NaN)).toBe(false)
  })
  it('validates high-impact desktop state fields', () => {
    expect(validAppParams('app.desktop.showing', { session: 's'.repeat(257) })).toBe(false)
    expect(validAppParams('app.desktop.showing', { session: null })).toBe(true)
    expect(validAppParams('app.desktop.unsaved', { count: -1, kept: true })).toBe(false)
    expect(validAppParams('app.desktop.unsaved', { count: 2, kept: true })).toBe(true)
    expect(validAppParams('app.desktop.recordShortcut', { on: 'yes' })).toBe(false)
    expect(validAppParams('app.desktop.coAuthor', {})).toBe(true)
  })

})