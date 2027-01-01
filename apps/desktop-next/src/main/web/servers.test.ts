import { expect, it, vi } from 'vitest'

const fetchOutside = vi.fn(async () => new Response(null, { status: 200, headers: { 'content-type': 'text/plain' } }))
vi.mock('../artifactNet', () => ({ fetchOutside }))

const { servers } = await import('./servers')

it('bounds local server discovery before processing the full IPC list', async () => {
  const urls = Array.from({ length: 10_000 }, (_, index) => \`http://127.0.0.1:\${3_000 + index}/\`)
  await servers(urls)
  expect(fetchOutside).toHaveBeenCalledTimes(8)
})
