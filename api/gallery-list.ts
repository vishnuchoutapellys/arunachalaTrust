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
    const items = await loadManifest()
    return res.status(200).json({ items })
  } catch (error) {
    return res.status(500).json({
      message: error instanceof Error ? error.message : 'Failed to load gallery manifest',
    })
  }
}
