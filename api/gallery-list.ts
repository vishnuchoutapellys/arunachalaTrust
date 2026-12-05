import { list } from '@vercel/blob'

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

const normalizePath = (value: string) => value.replace(/^https?:\/\/[^/]+\//, '').replace(/^\//, '')

const loadManifest = async () => {
  const { blobs } = await list({ prefix: 'gallery/manifest.json', limit: 1 })
  const manifestBlob = blobs.find((blob) => blob.pathname === 'gallery/manifest.json')
  if (!manifestBlob) return [] as ManifestPhoto[]
  const response = await fetch(manifestBlob.url, { cache: 'no-store' })
  if (!response.ok) return [] as ManifestPhoto[]
  const parsed = (await response.json()) as unknown
  return Array.isArray(parsed) ? (parsed as ManifestPhoto[]) : ([] as ManifestPhoto[])
}

export default async function handler(req: any, res: any) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET')
    return res.status(405).json({ message: 'Method not allowed' })
  }
  try {
    const [items, blobList] = await Promise.all([
      loadManifest(),
      list({ prefix: 'public/gallery/' }),
    ])
    const byPath = new Map(blobList.blobs.map((blob) => [blob.pathname, blob.url]))
    const normalized = items.map((item) => {
      const imagePath = normalizePath(item.image)
      const thumbPath = normalizePath(item.thumbnail)
      const imageUrl = byPath.get(imagePath) || byPath.get(`public/${imagePath}`) || item.image
      const thumbUrl = byPath.get(thumbPath) || byPath.get(`public/${thumbPath}`) || item.thumbnail
      return {
        ...item,
        image: imageUrl,
        thumbnail: thumbUrl,
      }
    })
    return res.status(200).json({ items: normalized })
  } catch (error) {
    return res.status(500).json({
      message: error instanceof Error ? error.message : 'Failed to load gallery manifest',
    })
  }
}
