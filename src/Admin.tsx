import { useEffect, useState, type FormEvent } from 'react'
import {
  ArrowLeft,
  Check,
  Download,
  ExternalLink,
  ImagePlus,
  LoaderCircle,
  LockKeyhole,
  LogOut,
  Plus,
  Trash2,
  UploadCloud,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { galleryCategories } from './data/gallery'
import localGalleryManifest from './data/gallery.json'

type GalleryPhoto = {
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
type QueuedPhoto = { file: File; title: string }
type GitHubRepo = { default_branch: string; full_name: string; permissions?: { push?: boolean } }
type GitHubError = { message?: string; documentation_url?: string }
type GitHubContentFile = { sha: string; content?: string }
type GitHubBranch = { name: string; protected: boolean }
type FileWriter = { write: (data: Blob | string) => Promise<void>; close: () => Promise<void> }
type FileHandleLike = { createWritable: () => Promise<FileWriter> }
type DirectoryHandleLike = {
  getDirectoryHandle: (name: string, options?: { create?: boolean }) => Promise<DirectoryHandleLike>
  getFileHandle: (name: string, options?: { create?: boolean }) => Promise<FileHandleLike>
}
class GitHubApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly documentationUrl?: string,
    readonly acceptedPermissions?: string | null,
  ) {
    super(message)
    this.name = 'GitHubApiError'
  }
}
const MAX_FILE_BYTES = 12 * 1024 * 1024
const MAX_BATCH = 12
const ADMIN_USERNAME = 'ArunaChalaTrustAdmin'
const ADMIN_PASSWORD = 'Arunachala@Shiva'
const ADMIN_AUTH_KEY = 'arunachala-admin-authenticated'
const randomSuffix = () => {
  const bytes = new Uint8Array(4)
  crypto.getRandomValues(bytes)
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
}
const slugify = (value: string) =>
  value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48) || 'seva-photo'
const makePhotoId = (title: string, year: string, date: string, index: number) =>
  `${year}-${date.slice(5).replace('-', '')}-${Date.now().toString(36)}-${randomSuffix()}-${index + 1}-${slugify(title)}`

async function readBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('This browser could not read the selected photo.'))
    reader.onload = () => resolve(String(reader.result).split(',')[1] || '')
    reader.readAsDataURL(blob)
  })
}
async function makeWebp(
  file: File,
  maxWidth: number,
  quality: number,
): Promise<{ blob: Blob; width: number; height: number }> {
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, maxWidth / bitmap.width)
  const width = Math.max(1, Math.round(bitmap.width * scale))
  const height = Math.max(1, Math.round(bitmap.height * scale))
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d')
  if (!context) {
    bitmap.close()
    throw new Error('Photo processing is not available in this browser.')
  }
  context.drawImage(bitmap, 0, 0, width, height)
  bitmap.close()
  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (result) =>
        result ? resolve(result) : reject(new Error('The photo could not be converted to WebP.')),
      'image/webp',
      quality,
    ),
  )
  if (blob.type !== 'image/webp')
    throw new Error('This browser does not support WebP image conversion.')
  return { blob, width, height }
}
const utf8Base64 = (value: string) => {
  const bytes = new TextEncoder().encode(value)
  let binary = ''
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte)
  })
  return btoa(binary)
}
const decodeBase64 = (value: string) => {
  const binary = atob(value.replace(/\n/g, ''))
  const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0))
  return new TextDecoder().decode(bytes)
}
const downloadBlob = (blob: Blob, fileName: string) => {
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = fileName
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  URL.revokeObjectURL(url)
}
const downloadText = (content: string, fileName: string) =>
  downloadBlob(new Blob([content], { type: 'text/plain;charset=utf-8' }), fileName)
const getDirectory = async (root: DirectoryHandleLike, path: string) => {
  const segments = path.split('/').filter(Boolean)
  let current = root
  for (const segment of segments) {
    current = await current.getDirectoryHandle(segment, { create: true })
  }
  return current
}
const writeFileToDirectory = async (root: DirectoryHandleLike, path: string, data: Blob | string) => {
  const segments = path.split('/').filter(Boolean)
  const fileName = segments.pop()
  if (!fileName) throw new Error('Invalid output file path.')
  const folder = segments.length ? await getDirectory(root, segments.join('/')) : root
  const handle = await folder.getFileHandle(fileName, { create: true })
  const writable = await handle.createWritable()
  await writable.write(data)
  await writable.close()
}
const normalizeRepositoryInput = (ownerInput: string, repoInput: string) => {
  let normalizedOwner = ownerInput.trim()
  let normalizedRepo = repoInput.trim()

  const pullFromValue = (value: string) => {
    const trimmed = value.trim().replace(/^https?:\/\/github\.com\//i, '').replace(/\.git$/i, '')
    const parts = trimmed.split('/').filter(Boolean)
    if (parts.length >= 2) {
      normalizedOwner = parts[0]
      normalizedRepo = parts[1]
      return true
    }
    return false
  }

  if (pullFromValue(normalizedOwner)) return { owner: normalizedOwner, repo: normalizedRepo }
  if (pullFromValue(normalizedRepo)) return { owner: normalizedOwner, repo: normalizedRepo }
  if (normalizedOwner.includes('/') && !normalizedRepo) {
    pullFromValue(normalizedOwner)
  }

  return { owner: normalizedOwner, repo: normalizedRepo }
}
const normalizeCategory = (value: string) => {
  const clean = value.trim().toLowerCase()
  const aliases: Record<string, string> = {
    annadanam: 'Annadan Seva',
    'annadan seva': 'Annadan Seva',
    'go seva': 'Go Seva',
    temple: 'Temple',
    'temple development': 'Temple Development',
    'environment protection': 'Environment Protection',
    'pitru tarpanam': 'Pitru Tarpanam',
  }
  const mapped = aliases[clean]
  if (mapped) return mapped
  const existing = galleryCategories.find((item) => item.toLowerCase() === clean)
  return existing || value.trim()
}

export default function Admin() {
  const blobUploadMode = (import.meta.env.VITE_GALLERY_UPLOAD_MODE || 'blob') === 'blob'
  const blobApiAvailableInThisRuntime = !(import.meta.env.DEV && window.location.port === '5173')
  const [owner, setOwner] = useState('')
  const [repo, setRepo] = useState('')
  const [branch, setBranch] = useState('main')
  const [targetBranch, setTargetBranch] = useState('main')
  const [publishBranch, setPublishBranch] = useState('gallery-updates')
  const [token, setToken] = useState('')
  const [connected, setConnected] = useState(false)
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [loginUsername, setLoginUsername] = useState('')
  const [loginPassword, setLoginPassword] = useState('')
  const [queue, setQueue] = useState<QueuedPhoto[]>([])
  const [existingPhotos, setExistingPhotos] = useState<GalleryPhoto[]>([])
  const [category, setCategory] = useState('Temple Development')
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null)

  const api = async <T,>(path: string, init: RequestInit = {}): Promise<T> => {
    const tokenValue = token.trim()
    const response = await fetch(`https://api.github.com${path}`, {
      ...init,
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `token ${tokenValue}`,
        'X-GitHub-Api-Version': '2022-11-28',
        ...(init.body ? { 'Content-Type': 'application/json' } : {}),
        ...init.headers,
      },
    })
    if (!response.ok) {
      const body = (await response.json().catch(() => ({}))) as GitHubError
      const acceptedPermissions = response.headers.get('x-accepted-github-permissions')
      throw new GitHubApiError(
        body.message ||
          `GitHub returned ${response.status}. Check the token permissions and repository details.`,
        response.status,
        body.documentation_url,
        acceptedPermissions,
      )
    }
    return response.json() as Promise<T>
  }

  const loadExistingPhotos = async () => {
    if (!blobUploadMode || !blobApiAvailableInThisRuntime) return
    try {
      const response = await fetch('/api/gallery-list')
      if (!response.ok) return
      const body = (await response.json()) as { items?: GalleryPhoto[] }
      if (Array.isArray(body.items))
        setExistingPhotos(body.items.map((item) => ({ ...item, category: normalizeCategory(item.category) })))
    } catch {
      // Ignore transient load failures.
    }
  }

  useEffect(() => {
    setIsAuthenticated(sessionStorage.getItem(ADMIN_AUTH_KEY) === 'true')
  }, [])

  useEffect(() => {
    loadExistingPhotos()
  }, [])

  const login = (event: FormEvent) => {
    event.preventDefault()
    if (loginUsername.trim() !== ADMIN_USERNAME || loginPassword !== ADMIN_PASSWORD) {
      setNotice({ ok: false, text: 'Invalid username or password.' })
      return
    }
    sessionStorage.setItem(ADMIN_AUTH_KEY, 'true')
    setIsAuthenticated(true)
    setLoginPassword('')
    setNotice({ ok: true, text: 'Login successful.' })
  }

  const updateExistingPhoto = async (id: string, title: string, nextCategory: string) => {
    if (!blobUploadMode) return
    const cleanTitle = title.trim()
    if (!cleanTitle || !nextCategory.trim()) {
      setNotice({ ok: false, text: 'Title and category are required to update a photo.' })
      return
    }
    setBusy(true)
    try {
      const response = await fetch('/api/gallery-manage', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, title: cleanTitle, category: normalizeCategory(nextCategory) }),
      })
      if (!response.ok) {
        const body = (await response.json().catch(() => ({}))) as { message?: string }
        throw new Error(body.message || `Update failed with status ${response.status}`)
      }
      setExistingPhotos((current) =>
        current.map((item) =>
          item.id === id
            ? {
                ...item,
                title: cleanTitle,
                category: normalizeCategory(nextCategory),
                alt: `${cleanTitle} — ${normalizeCategory(nextCategory)} at Arunachala Trust`,
              }
            : item,
        ),
      )
      setNotice({ ok: true, text: 'Photo details updated.' })
    } catch (error) {
      setNotice({
        ok: false,
        text: error instanceof Error ? error.message : 'Photo update failed.',
      })
    } finally {
      setBusy(false)
    }
  }

  const deleteExistingPhoto = async (id: string) => {
    if (!blobUploadMode) return
    setBusy(true)
    try {
      const response = await fetch('/api/gallery-manage', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      })
      if (!response.ok) {
        const body = (await response.json().catch(() => ({}))) as { message?: string }
        throw new Error(body.message || `Delete failed with status ${response.status}`)
      }
      setExistingPhotos((current) => current.filter((item) => item.id !== id))
      setNotice({ ok: true, text: 'Photo deleted successfully.' })
    } catch (error) {
      setNotice({
        ok: false,
        text: error instanceof Error ? error.message : 'Photo delete failed.',
      })
    } finally {
      setBusy(false)
    }
  }

  const checkConnection = async (event: FormEvent) => {
    event.preventDefault()
    setNotice(null)
    setBusy(true)
    try {
      const normalized = normalizeRepositoryInput(owner, repo)
      const tokenValue = token.trim()
      if (!/^[\w.-]+$/.test(normalized.owner) || !/^[\w.-]+$/.test(normalized.repo) || !tokenValue)
        throw new Error('Enter a GitHub owner, repository name and token.')
      if (normalized.owner !== owner || normalized.repo !== repo) {
        setOwner(normalized.owner)
        setRepo(normalized.repo)
      }
      const result = await api<GitHubRepo>(
        `/repos/${encodeURIComponent(normalized.owner)}/${encodeURIComponent(normalized.repo)}`,
      )
      if (!result.permissions?.push)
        throw new Error('This GitHub account needs write access to the selected repository.')
      setBranch(result.default_branch || 'main')
      setTargetBranch(result.default_branch || 'main')
      setPublishBranch('gallery-updates')
      setConnected(true)
      setNotice({
        ok: true,
        text: `Connected to ${result.full_name}. Photos publish to ${result.default_branch || 'main'}.`,
      })
    } catch (error) {
      setConnected(false)
      if (error instanceof GitHubApiError && error.status === 404) {
        setNotice({
          ok: false,
          text: `Repository not found. Check the exact owner/repository (for example: vishnuchoutapellys/arunachalaTrust) and ensure the token can access it.`,
        })
        return
      }
      setNotice({
        ok: false,
        text: error instanceof Error ? error.message : 'Could not connect to GitHub.',
      })
    } finally {
      setBusy(false)
    }
  }

  const addFiles = (files: FileList | null) => {
    if (!files?.length) return
    const additions: QueuedPhoto[] = []
    for (const file of Array.from(files)) {
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
        setNotice({
          ok: false,
          text: `${file.name} is not a supported still photo. Choose JPG, PNG or WebP.`,
        })
        continue
      }
      if (file.size > MAX_FILE_BYTES) {
        setNotice({
          ok: false,
          text: `${file.name} is larger than 12 MB. Please resize it and try again.`,
        })
        continue
      }
      const title = file.name
        .replace(/\.[^.]+$/, '')
        .replace(/[-_]+/g, ' ')
        .replace(/\b\w/g, (letter) => letter.toUpperCase())
      additions.push({ file, title })
    }
    setQueue((current) => [...current, ...additions].slice(0, MAX_BATCH))
    if (additions.length) setNotice(null)
  }

  const prepareManualPackage = async (fromPublishFallback = false) => {
    if (queue.length === 0) return
    if (queue.some((item) => !item.title.trim())) {
      setNotice({ ok: false, text: 'Add a caption for every photo before preparing the package.' })
      return
    }
    setBusy(true)
    setNotice({
      ok: true,
      text: fromPublishFallback
        ? 'Publish is blocked by repository policy. Preparing manual package instead…'
        : 'Preparing package for manual repository upload…',
    })
    try {
      let manifest: GalleryPhoto[] = localGalleryManifest as GalleryPhoto[]
      if (connected) {
        try {
          const repoPath = `${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`
          const sourceBranch = publishBranch.trim() || targetBranch.trim() || branch
          const currentManifest = await api<GitHubContentFile>(
            `/repos/${repoPath}/contents/src/data/gallery.json?ref=${encodeURIComponent(sourceBranch)}`,
          )
          if (currentManifest.content) {
            const parsed = JSON.parse(decodeBase64(currentManifest.content))
            if (Array.isArray(parsed)) manifest = parsed as GalleryPhoto[]
          }
        } catch {
          // Keep local manifest fallback for blocked API scenarios.
        }
      }

      const date = new Date().toISOString().slice(0, 10)
      const year = date.slice(0, 4)
      const packageId = `gallery-upload-${date}-${Date.now().toString(36)}`
      const processed: Array<{ fullPath: string; thumbPath: string; full: Blob; thumb: Blob }> = []
      const added: GalleryPhoto[] = []

      for (let queueIndex = 0; queueIndex < queue.length; queueIndex++) {
        const item = queue[queueIndex]
        const full = await makeWebp(item.file, 1800, 0.84)
        const thumb = await makeWebp(item.file, 560, 0.76)
        const id = makePhotoId(item.title, year, date, queueIndex)
        const fileName = `${id}.webp`
        const fullPath = `public/gallery/${year}/${fileName}`
        const thumbPath = `public/gallery/${year}/thumbs/${fileName}`
        processed.push({ fullPath, thumbPath, full: full.blob, thumb: thumb.blob })
        added.push({
          id,
          title: item.title.trim(),
          category: normalizeCategory(category),
          image: `/${fullPath.replace(/^public\//, '')}`,
          thumbnail: `/${thumbPath.replace(/^public\//, '')}`,
          date,
          alt: `${item.title.trim()} — ${normalizeCategory(category)} at Arunachala Trust`,
          width: full.width,
          height: full.height,
        })
      }

      const nextManifest = `${JSON.stringify([...manifest, ...added], null, 2)}\n`
      const instructions = [
        'Manual upload package',
        '',
        '1) Open your repository working copy.',
        '2) Copy all files from this package into the same relative paths.',
        '3) Replace src/data/gallery.json with the package version.',
        '4) Commit and push (or create a PR).',
        '',
        'Files included:',
        ...processed.flatMap((item) => [item.fullPath, item.thumbPath]),
        'src/data/gallery.json',
      ].join('\n')

      const picker =
        !fromPublishFallback &&
        (window as Window & { showDirectoryPicker?: () => Promise<DirectoryHandleLike> })
          .showDirectoryPicker

      if (picker) {
        const root = await picker()
        const packageRoot = await root.getDirectoryHandle(packageId, { create: true })
        for (const item of processed) {
          await writeFileToDirectory(packageRoot, item.fullPath, item.full)
          await writeFileToDirectory(packageRoot, item.thumbPath, item.thumb)
        }
        await writeFileToDirectory(packageRoot, 'src/data/gallery.json', nextManifest)
        await writeFileToDirectory(packageRoot, 'UPLOAD-INSTRUCTIONS.txt', instructions)
      } else {
        for (const item of processed) {
          downloadBlob(item.full, item.fullPath.split('/').pop() || 'photo.webp')
          downloadBlob(item.thumb, item.thumbPath.split('/').pop() || 'thumb.webp')
        }
        downloadText(nextManifest, 'gallery.json')
        downloadText(instructions, 'UPLOAD-INSTRUCTIONS.txt')
      }

      setNotice({
        ok: true,
        text: fromPublishFallback
          ? `Direct publish is blocked by repository policy, but this succeeded via fallback: downloaded package for ${added.length} photo${added.length === 1 ? '' : 's'}. Next, upload downloaded files to the repository (paths in UPLOAD-INSTRUCTIONS.txt) and create commit/PR.`
          : `Prepared ${added.length} photo${added.length === 1 ? '' : 's'} for manual upload. Place files into repository paths and commit.`,
      })
    } catch (error) {
      setNotice({
        ok: false,
        text:
          error instanceof Error ? error.message : 'Could not prepare the manual upload package.',
      })
    } finally {
      setBusy(false)
    }
  }

  const publish = async () => {
    if (queue.length === 0) return
    if (queue.some((item) => !item.title.trim())) {
      setNotice({ ok: false, text: 'Add a caption for every photo before publishing.' })
      return
    }

    if (blobUploadMode) {
      if (!blobApiAvailableInThisRuntime) {
        await prepareManualPackage(true)
        return
      }
      setBusy(true)
      setNotice({ ok: true, text: 'Uploading photos to gallery storage…' })
      try {
        const date = new Date().toISOString().slice(0, 10)
        const year = date.slice(0, 4)
        const items = await Promise.all(
          queue.map(async (item, index) => {
            const full = await makeWebp(item.file, 1800, 0.84)
            const thumb = await makeWebp(item.file, 560, 0.76)
            const id = makePhotoId(item.title, year, date, index)
            const fileName = `${id}.webp`
            const fullPath = `public/gallery/${year}/${fileName}`
            const thumbPath = `public/gallery/${year}/thumbs/${fileName}`
            return {
              id,
              title: item.title.trim(),
              category: normalizeCategory(category),
              date,
              alt: `${item.title.trim()} — ${normalizeCategory(category)} at Arunachala Trust`,
              width: full.width,
              height: full.height,
              fullPath,
              thumbPath,
              fullBase64: await readBase64(full.blob),
              thumbBase64: await readBase64(thumb.blob),
            }
          }),
        )
        const response = await fetch('/api/gallery-upload', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ items }),
        })
        if (!response.ok) {
          if (response.status === 404) {
            throw new Error(
              'Upload API not found. For local testing, run "npm run dev:vercel" instead of "npm run dev". On deployed Vercel, redeploy latest commit and try again.',
            )
          }
          const errorBody = (await response.json().catch(() => ({}))) as { message?: string }
          throw new Error(errorBody.message || `Upload failed with status ${response.status}`)
        }
        setQueue([])
        await loadExistingPhotos()
        setNotice({
          ok: true,
          text: `Uploaded ${items.length} photo${items.length === 1 ? '' : 's'} successfully.`,
        })
      } catch (error) {
        setNotice({
          ok: false,
          text: error instanceof Error ? error.message : 'Gallery upload failed.',
        })
      } finally {
        setBusy(false)
      }
      return
    }
    setBusy(true)
    setNotice({ ok: true, text: 'Preparing optimized photos and the gallery manifest…' })
    try {
      const repoPath = `${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`
      const encodeContentPath = (path: string) => path.split('/').map(encodeURIComponent).join('/')
      const baseBranch = targetBranch.trim() || branch
      const publishBranchValue = publishBranch.trim() || baseBranch
      const baseBranchPath = baseBranch.split('/').map(encodeURIComponent).join('/')
      const publishBranchPath = publishBranchValue.split('/').map(encodeURIComponent).join('/')
      const repositoryUrl = `https://github.com/${owner}/${repo}`
      const putContent = async (
        path: string,
        content: string,
        message: string,
        targetBranch: string,
        sha?: string,
      ) =>
        api<{ content: { sha: string } }>(`/repos/${repoPath}/contents/${encodeContentPath(path)}`, {
          method: 'PUT',
          body: JSON.stringify({
            message,
            content,
            branch: targetBranch,
            ...(sha ? { sha } : {}),
          }),
        })
      await api<{ object: { sha: string } }>(`/repos/${repoPath}/git/ref/heads/${baseBranchPath}`)
      await api<{ object: { sha: string } }>(
        `/repos/${repoPath}/git/ref/heads/${publishBranchPath}`,
      )
      const publishBranchInfo = await api<GitHubBranch>(
        `/repos/${repoPath}/branches/${encodeURIComponent(publishBranchValue)}`,
      )
      if (publishBranchInfo.protected && publishBranchValue === baseBranch) {
        throw new Error(
          `Publish branch "${publishBranchValue}" is protected. Use an existing writable branch (for example: gallery-updates) and keep target branch as "${baseBranch}".`,
        )
      }

      const manifestResponse = await api<GitHubContentFile>(
        `/repos/${repoPath}/contents/src/data/gallery.json?ref=${encodeURIComponent(publishBranchValue)}`,
      )
      let manifest: GalleryPhoto[] = []
      if (manifestResponse.content) {
        const parsed = JSON.parse(decodeBase64(manifestResponse.content))
        if (!Array.isArray(parsed))
          throw new Error(
            'The existing gallery manifest is not a JSON list; no changes were published.',
          )
        manifest = parsed as GalleryPhoto[]
      }

      const date = new Date().toISOString().slice(0, 10)
      const year = date.slice(0, 4)
      const added: GalleryPhoto[] = []

      for (let queueIndex = 0; queueIndex < queue.length; queueIndex++) {
        const item = queue[queueIndex]
        const full = await makeWebp(item.file, 1800, 0.84)
        const thumb = await makeWebp(item.file, 560, 0.76)
        const id = makePhotoId(item.title, year, date, queueIndex)
        const fileName = `${id}.webp`
        const fullPath = `public/gallery/${year}/${fileName}`
        const thumbPath = `public/gallery/${year}/thumbs/${fileName}`
        const [fullBase64, thumbBase64] = await Promise.all([
          readBase64(full.blob),
          readBase64(thumb.blob),
        ])
        await putContent(
          fullPath,
          fullBase64,
          `Add gallery image: ${item.title.trim()}`,
          publishBranchValue,
        )
        await putContent(
          thumbPath,
          thumbBase64,
          `Add gallery thumbnail: ${item.title.trim()}`,
          publishBranchValue,
        )
        added.push({
          id,
          title: item.title.trim(),
          category: normalizeCategory(category),
          image: `/${fullPath.replace(/^public\//, '')}`,
          thumbnail: `/${thumbPath.replace(/^public\//, '')}`,
          date,
          alt: `${item.title.trim()} — ${normalizeCategory(category)} at Arunachala Trust`,
          width: full.width,
          height: full.height,
        })
      }

      const nextManifest = [...manifest, ...added]
      await putContent(
        'src/data/gallery.json',
        utf8Base64(`${JSON.stringify(nextManifest, null, 2)}\n`),
        `Update gallery manifest for ${added.length} photo${added.length === 1 ? '' : 's'} (${category})`,
        publishBranchValue,
        manifestResponse.sha,
      )
      let pullRequestUrl: string | null = null
      if (publishBranchValue !== baseBranch) {
        try {
          const pullRequest = await api<{ html_url: string }>(`/repos/${repoPath}/pulls`, {
            method: 'POST',
            body: JSON.stringify({
              title: `Gallery upload: ${added.length} photo${added.length === 1 ? '' : 's'} (${category})`,
              head: publishBranchValue,
              base: baseBranch,
              body: `Automated gallery upload from /admin.\n\n- Photos: ${added.length}\n- Category: ${category}`,
            }),
          })
          pullRequestUrl = pullRequest.html_url
        } catch {
          pullRequestUrl = `${repositoryUrl}/compare/${encodeURIComponent(baseBranch)}...${encodeURIComponent(publishBranchValue)}`
        }
      }
      setQueue([])
      setNotice({
        ok: true,
        text: pullRequestUrl
          ? `Uploaded ${added.length} photo${added.length === 1 ? '' : 's'} to branch ${publishBranchValue}. Review and merge: ${pullRequestUrl}`
          : publishBranchValue === baseBranch
            ? `Uploaded ${added.length} photo${added.length === 1 ? '' : 's'} directly to ${baseBranch}.`
            : `Uploaded ${added.length} photo${added.length === 1 ? '' : 's'} to branch ${publishBranchValue}.`,
      })
    } catch (error) {
      if (error instanceof GitHubApiError && error.status === 403) {
        await prepareManualPackage(true)
        return
      }
      setNotice({
        ok: false,
        text:
          error instanceof Error ? error.message : 'Upload failed. Your photos were not published.',
      })
    } finally {
      setBusy(false)
    }
  }

  const signOut = () => {
    setToken('')
    setConnected(false)
    setQueue([])
    setNotice({ ok: true, text: 'Disconnected. The token was cleared from this page.' })
  }

  const logoutAdmin = () => {
    sessionStorage.removeItem(ADMIN_AUTH_KEY)
    setIsAuthenticated(false)
    setLoginPassword('')
    setNotice({ ok: true, text: 'Logged out successfully.' })
  }

  if (!isAuthenticated) {
    return (
      <main className="admin-page">
        <div className="admin-top">
          <Link to="/" className="admin-back">
            <ArrowLeft size={16} /> Back to website
          </Link>
          <span className="admin-tag">
            <LockKeyhole size={14} /> TRUST PHOTO MANAGER
          </span>
        </div>
        <section className="admin-shell">
          <div className="admin-heading">
            <span className="eyebrow">
              <i />
              ADMIN LOGIN
            </span>
            <h1>
              Secure access
              <br />
              <em>required.</em>
            </h1>
            <p>Please login with admin username and password to manage gallery uploads.</p>
          </div>
          <form className="admin-connect" onSubmit={login}>
            <h2>Admin login</h2>
            <label>
              Username
              <input
                value={loginUsername}
                onChange={(e) => setLoginUsername(e.target.value)}
                autoComplete="off"
                required
              />
            </label>
            <label>
              Password
              <input
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                type="password"
                autoComplete="off"
                required
              />
            </label>
            <button className="button" disabled={busy}>
              <LockKeyhole size={15} /> Login
            </button>
          </form>
          {notice && (
            <p className={`admin-notice ${notice.ok ? 'success' : 'error'}`} role="status">
              {notice.text}
            </p>
          )}
        </section>
      </main>
    )
  }

  return (
    <main className="admin-page">
      <div className="admin-top">
        <Link to="/" className="admin-back">
          <ArrowLeft size={16} /> Back to website
        </Link>
        <span className="admin-tag">
          <LockKeyhole size={14} /> TRUST PHOTO MANAGER
        </span>
        <button type="button" className="admin-back" onClick={logoutAdmin}>
          <LogOut size={14} /> Logout
        </button>
      </div>
      <section className="admin-shell">
        <div className="admin-heading">
          <span className="eyebrow">
            <i />
            STATIC GALLERY · GITHUB
          </span>
          <h1>
            Share a moment
            <br />
            <em>of seva.</em>
          </h1>
          <p>
            Add approved photos and captions. They’ll be optimized in your browser and published to
            the website repository.
          </p>
        </div>
        {!connected && !blobUploadMode ? (
          <form className="admin-connect" onSubmit={checkConnection}>
            <h2>Connect your repository</h2>
            <p>Use a short-lived GitHub fine-grained token with access to this repository only.</p>
            <label>
              GitHub owner
              <input
                value={owner}
                onChange={(e) => setOwner(e.target.value)}
                autoComplete="off"
                placeholder="trust-github-account"
                required
              />
            </label>
            <label>
              Repository name
              <input
                value={repo}
                onChange={(e) => setRepo(e.target.value)}
                autoComplete="off"
                placeholder="arunachalam-trust-site"
                required
              />
            </label>
            <label>
              Fine-grained token
              <input
                value={token}
                onChange={(e) => setToken(e.target.value)}
                type="password"
                autoComplete="off"
                placeholder="github_pat_…"
                required
              />
            </label>
            <button className="button" disabled={busy}>
              {busy ? <LoaderCircle className="spin" size={16} /> : <LockKeyhole size={15} />}{' '}
              Connect securely
            </button>
            <small>
              The token stays in this tab’s memory, is sent only to api.github.com and is cleared
              when you disconnect or reload. Grant Contents: Read and write for this repository;
              Metadata: Read.
            </small>
          </form>
        ) : (
          <section className="admin-uploader">
            <div className="admin-connected">
              {blobUploadMode ? (
                <span>
                  <Check size={14} /> Live upload mode enabled (Vercel Blob)
                </span>
              ) : (
                <>
                  <span>
                    <Check size={14} /> Connected to{' '}
                    <b>
                      {owner}/{repo}
                    </b>{' '}
                    · {branch}
                  </span>
                  <button onClick={signOut}>
                    <LogOut size={14} /> Disconnect
                  </button>
                </>
              )}
            </div>
            <label className="admin-category">
              Photo category
              <select value={category} onChange={(e) => setCategory(e.target.value)}>
                {galleryCategories
                  .filter((value) => value !== 'All')
                  .map((value) => (
                    <option key={value}>{value}</option>
                  ))}
              </select>
            </label>
            <label className="admin-category">
              Target branch
              <input
                value={targetBranch}
                onChange={(e) => setTargetBranch(e.target.value)}
                autoComplete="off"
                placeholder={branch}
              />
            </label>
            <label className="admin-category">
              Publish branch (must already exist)
              <input
                value={publishBranch}
                onChange={(e) => setPublishBranch(e.target.value)}
                autoComplete="off"
                placeholder={targetBranch || branch}
              />
            </label>
            <label className="upload-drop">
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                disabled={busy}
                onChange={(e) => {
                  addFiles(e.target.files)
                  e.currentTarget.value = ''
                }}
              />
              <ImagePlus size={30} />
              <b>Choose photos to upload</b>
              <span>JPG, PNG or WebP · up to 12 photos · maximum 12 MB each</span>
              <small>
                Photos are resized to WebP thumbnails and full-size images before they’re committed.
              </small>
            </label>
            {queue.length > 0 && (
              <div className="upload-list">
                <div className="upload-list-title">
                  <b>
                    {queue.length} photo{queue.length === 1 ? '' : 's'} ready
                  </b>
                  <button onClick={() => setQueue([])} disabled={busy}>
                    Clear all
                  </button>
                </div>
                {queue.map((item, index) => (
                  <div className="upload-row" key={`${item.file.name}-${index}`}>
                    <span className="upload-file-icon">
                      <ImagePlus size={16} />
                    </span>
                    <div>
                      <input
                        aria-label={`Caption for ${item.file.name}`}
                        value={item.title}
                        onChange={(e) =>
                          setQueue((current) =>
                            current.map((photo, i) =>
                              i === index ? { ...photo, title: e.target.value } : photo,
                            ),
                          )
                        }
                      />
                      <small>
                        {item.file.name} · {(item.file.size / 1024 / 1024).toFixed(1)} MB
                      </small>
                    </div>
                    <button
                      aria-label={`Remove ${item.file.name}`}
                      onClick={() => setQueue((current) => current.filter((_, i) => i !== index))}
                      disabled={busy}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}
              </div>
            )}
            <button
              className="button admin-publish"
              onClick={publish}
              disabled={busy || queue.length === 0}
            >
              {busy ? <LoaderCircle className="spin" size={16} /> : <UploadCloud size={16} />}{' '}
              {busy
                ? blobUploadMode
                  ? 'Uploading…'
                  : 'Publishing…'
                : `${blobUploadMode ? 'Upload' : 'Publish'} ${queue.length || ''} photo${queue.length === 1 ? '' : 's'}`}
              <Plus size={15} />
            </button>
            <button
              className="button admin-publish"
              onClick={() => prepareManualPackage()}
              disabled={busy || queue.length === 0}
            >
              <Download size={16} /> Prepare manual package
            </button>
            <p className="admin-deploy-note">
              <ExternalLink size={14} />{' '}
              {blobUploadMode
                ? blobApiAvailableInThisRuntime
                  ? 'Uploads go directly to live gallery storage. No manual Git steps are required for client photo uploads.'
                  : 'Local Vite dev cannot run Blob serverless APIs. Use "npm run dev:vercel" for direct Blob uploads, or use manual package mode locally.'
                : `Publish branch pushes files, then opens a PR into ${targetBranch || branch} when branches differ.`}
            </p>
            {blobUploadMode && existingPhotos.length > 0 && (
              <div className="upload-list">
                <div className="upload-list-title">
                  <b>Manage uploaded photos</b>
                </div>
                {existingPhotos.map((item) => (
                  <div className="upload-row" key={item.id}>
                    <span className="upload-file-icon">
                      <ImagePlus size={16} />
                    </span>
                    <div>
                      <input
                        aria-label={`Title for ${item.id}`}
                        value={item.title}
                        onChange={(e) =>
                          setExistingPhotos((current) =>
                            current.map((photo) =>
                              photo.id === item.id ? { ...photo, title: e.target.value } : photo,
                            ),
                          )
                        }
                      />
                      <select
                        value={item.category}
                        onChange={(e) =>
                          setExistingPhotos((current) =>
                            current.map((photo) =>
                              photo.id === item.id ? { ...photo, category: e.target.value } : photo,
                            ),
                          )
                        }
                      >
                        {galleryCategories
                          .filter((value) => value !== 'All')
                          .map((value) => (
                            <option key={`${item.id}-${value}`}>{value}</option>
                          ))}
                      </select>
                      <small>{item.id}</small>
                    </div>
                    <button
                      aria-label={`Save ${item.id}`}
                      onClick={() => updateExistingPhoto(item.id, item.title, item.category)}
                      disabled={busy}
                    >
                      <Check size={16} />
                    </button>
                    <button
                      aria-label={`Delete ${item.id}`}
                      onClick={() => deleteExistingPhoto(item.id)}
                      disabled={busy}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
        {notice && (
          <p className={`admin-notice ${notice.ok ? 'success' : 'error'}`} role="status">
            {notice.text}
          </p>
        )}
        <div className="admin-steps">
          <span>01 · CONNECT REPOSITORY</span>
          <span>02 · ADD APPROVED PHOTOS</span>
          <span>03 · PUBLISH & AUTO-DEPLOY</span>
        </div>
      </section>
    </main>
  )
}
