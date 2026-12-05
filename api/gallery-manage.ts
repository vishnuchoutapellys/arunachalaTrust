import { del, list, put } from '@vercel/blob'

type ManifestPhoto = {
  id: string
  title: string
  category: string
  image: string
  thumbnail: string
  date: string
  alt: string
  width: number
  height: number
}

const loadManifest = async () => {
  const { blobs } = await list({ prefix: 'gallery/manifest.json', limit: 1 })
  const manifestBlob = blobs.find((blob) => blob.pathname === 'gallery/manifest.json')
  if (!manifestBlob) return [] as ManifestPhoto[]
  const response = await fetch(manifestBlob.url, { cache: 'no-store' })
  if (!response.ok) return [] as ManifestPhoto[]
  const parsed = (await response.json()) as unknown
  return Array.isArray(parsed) ? (parsed as ManifestPhoto[]) : ([] as ManifestPhoto[])
}

const saveManifest = async (items: ManifestPhoto[]) => {
  await put('gallery/manifest.json', `${JSON.stringify(items, null, 2)}\n`, {
    access: 'public',
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: 'application/json',
  })
}

const toBlobPath = (value: string) => value.replace(/^https?:\/\/[^/]+\//, '').replace(/^\//, '')

export default async function handler(req: any, res: any) {
  try {
    if (req.method === 'DELETE') {
      const body = req.body as { id?: string } | undefined
      const id = body?.id?.trim()
      if (!id) return res.status(400).json({ message: 'Photo id is required.' })
      const manifest = await loadManifest()
      const target = manifest.find((item) => item.id === id)
      if (!target) return res.status(404).json({ message: 'Photo not found.' })
      await del([toBlobPath(target.image), toBlobPath(target.thumbnail)])
      const next = manifest.filter((item) => item.id !== id)
      await saveManifest(next)
      return res.status(200).json({ ok: true })
    }

    if (req.method === 'PATCH') {
      const body = req.body as { id?: string; title?: string; category?: string; alt?: string } | undefined
      const id = body?.id?.trim()
      const title = body?.title?.trim()
      const category = body?.category?.trim()
      if (!id || !title || !category)
        return res.status(400).json({ message: 'Photo id, title and category are required.' })
      const manifest = await loadManifest()
      const index = manifest.findIndex((item) => item.id === id)
      if (index < 0) return res.status(404).json({ message: 'Photo not found.' })
      manifest[index] = {
        ...manifest[index],
        title,
        category,
        alt: body?.alt?.trim() || `${title} — ${category} at Arunachala Trust`,
      }
      await saveManifest(manifest)
      return res.status(200).json({ ok: true, item: manifest[index] })
    }

    res.setHeader('Allow', 'PATCH, DELETE')
    return res.status(405).json({ message: 'Method not allowed' })
  } catch (error) {
    return res.status(500).json({
      message: error instanceof Error ? error.message : 'Gallery manage request failed',
    })
  }
}
