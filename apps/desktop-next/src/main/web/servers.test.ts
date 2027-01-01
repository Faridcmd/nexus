import { expect, it, vi } from 'vitest'

const { fetchOutside } = vi.hoisted(() => ({
  fetchOutside: vi.fn(async () => new Response(null, { status: 200, headers: { 'content-type': 'text/plain' } })),
}))
vi.mock('../artifactNet', () => ({ fetchOutside }))

const { servers } = await import('./servers')

it('bounds local server discovery before processing the full IPC list', async () => {
  let reads = 0
  const source = Array.from({ length: 10_000 }, (_, index) => \`http://127.0.0.1:\${3_000 + index}/\`)
  const urls = new Proxy(source, {
    get(target, key, receiver) {
      if (typeof key === 'string' && /^\d+$/.test(key)) reads++
      return Reflect.get(target, key, receiver)
    },
  })
  await servers(urls)
  expect(reads).toBeLessThanOrEqual(64)
  expect(fetchOutside).toHaveBeenCalledTimes(8)
})
