import { preview } from 'vite'

// Поднимаем собранное приложение на свободном порту для этого прогона.
export default async function setup() {
  if (process.env.DEMO_URL) return
  const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
  process.env.DEMO_URL = server.resolvedUrls!.local[0]
  return () => server.close()
}
