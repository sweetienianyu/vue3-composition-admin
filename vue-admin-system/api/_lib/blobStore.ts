import { put, head } from '@vercel/blob'

export async function readJSON(name: string, fallback: any) {
  try {
    const h = await head(name)
    if (!h || !h.url) return fallback
    const res = await fetch(h.url)
    const txt = await res.text()
    return txt ? JSON.parse(txt) : fallback
  } catch {
    return fallback
  }
}

export async function writeJSON(name: string, data: any) {
  const body = JSON.stringify(data)
  await put(name, body, { access: 'public' })
}