import { list, put } from '@vercel/blob'

type UploadItem = {
  id: string
  title: string
  category: string
  date: string
  alt: string
  width: number
  height: number
  fullPath: string
  thumbPath: string
  fullBase64: string
  thumbBase64: string
}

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

const createServerSuffix = () => Math.random().toString(36).slice(2, 10)
const withUniqueSuffix = (path: string, suffix: string) => {
  const index = path.lastIndexOf('.')
  if (index <= 0) return `${path}-${suffix}`
  return `${path.slice(0, index)}-${suffix}${path.slice(index)}`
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
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return res.status(405).json({ message: 'Method not allowed' })
  }
  try {
    const body = req.body as { items?: UploadItem[] } | undefined
    const items = body?.items
    if (!Array.isArray(items) || items.length === 0)
      return res.status(400).json({ message: 'No upload items provided' })

    const currentManifest = await loadManifest()
    const manifestAdditions: ManifestPhoto[] = []

    for (const item of items) {
      const suffix = createServerSuffix()
      const fullPath = withUniqueSuffix(item.fullPath, suffix)
      const thumbPath = withUniqueSuffix(item.thumbPath, suffix)

      const fullBlob = await put(fullPath, Buffer.from(item.fullBase64, 'base64'), {
        access: 'public',
        addRandomSuffix: false,
        contentType: 'image/webp',
      })
      const thumbBlob = await put(thumbPath, Buffer.from(item.thumbBase64, 'base64'), {
        access: 'public',
        addRandomSuffix: false,
        contentType: 'image/webp',
      })
      manifestAdditions.push({
        id: item.id,
        title: item.title,
        category: item.category,
        image: `/${fullBlob.pathname}`,
        thumbnail: `/${thumbBlob.pathname}`,
        date: item.date,
        alt: item.alt,
        width: item.width,
        height: item.height,
      })
    }

    const nextManifest = [...currentManifest, ...manifestAdditions]
    await put('gallery/manifest.json', `${JSON.stringify(nextManifest, null, 2)}\n`, {
      access: 'public',
      addRandomSuffix: false,
      allowOverwrite: true,
      contentType: 'application/json',
    })

    return res.status(200).json({ ok: true, count: items.length })
  } catch (error) {
    return res.status(500).json({
      message: error instanceof Error ? error.message : 'Gallery upload failed',
    })
  }
}
