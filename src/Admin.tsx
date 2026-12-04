import { useState, type FormEvent } from 'react'
import {
  ArrowLeft,
  Check,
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
type GitHubError = { message?: string }
const MAX_FILE_BYTES = 12 * 1024 * 1024
const MAX_BATCH = 12
const slugify = (value: string) =>
  value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48) || 'seva-photo'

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

export default function Admin() {
  const [owner, setOwner] = useState('')
  const [repo, setRepo] = useState('')
  const [branch, setBranch] = useState('main')
  const [token, setToken] = useState('')
  const [connected, setConnected] = useState(false)
  const [queue, setQueue] = useState<QueuedPhoto[]>([])
  const [category, setCategory] = useState('Annadanam')
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null)

  const api = async <T,>(path: string, init: RequestInit = {}): Promise<T> => {
    const response = await fetch(`https://api.github.com${path}`, {
      ...init,
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${token}`,
        'X-GitHub-Api-Version': '2022-11-28',
        ...(init.body ? { 'Content-Type': 'application/json' } : {}),
        ...init.headers,
      },
    })
    if (!response.ok) {
      const body = (await response.json().catch(() => ({}))) as GitHubError
      throw new Error(
        body.message ||
          `GitHub returned ${response.status}. Check the token permissions and repository details.`,
      )
    }
    return response.json() as Promise<T>
  }

  const checkConnection = async (event: FormEvent) => {
    event.preventDefault()
    setNotice(null)
    setBusy(true)
    try {
      if (!/^[\w.-]+$/.test(owner) || !/^[\w.-]+$/.test(repo) || !token.trim())
        throw new Error('Enter a GitHub owner, repository name and token.')
      const result = await api<GitHubRepo>(
        `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`,
      )
      if (!result.permissions?.push)
        throw new Error('This GitHub account needs write access to the selected repository.')
      setBranch(result.default_branch || 'main')
      setConnected(true)
      setNotice({
        ok: true,
        text: `Connected to ${result.full_name}. Photos publish to ${result.default_branch || 'main'}.`,
      })
    } catch (error) {
      setConnected(false)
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

  const publish = async () => {
    if (!connected || queue.length === 0) return
    if (queue.some((item) => !item.title.trim())) {
      setNotice({ ok: false, text: 'Add a caption for every photo before publishing.' })
      return
    }
    setBusy(true)
    setNotice({ ok: true, text: 'Preparing optimized photos and the gallery manifest…' })
    try {
      const repoPath = `${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`
      const branchPath = branch.split('/').map(encodeURIComponent).join('/')
      const ref = await api<{ object: { sha: string } }>(
        `/repos/${repoPath}/git/ref/heads/${branchPath}`,
      )
      const parent = await api<{ tree: { sha: string } }>(
        `/repos/${repoPath}/git/commits/${ref.object.sha}`,
      )
      const manifestResponse = await api<{ sha: string; content?: string }>(
        `/repos/${repoPath}/contents/src/data/gallery.json?ref=${encodeURIComponent(branch)}`,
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

      const tree: Array<{ path: string; mode: '100644'; type: 'blob'; sha: string }> = []
      const date = new Date().toISOString().slice(0, 10)
      const year = date.slice(0, 4)
      const added: GalleryPhoto[] = []
      const createBlob = async (content: string) =>
        (
          await api<{ sha: string }>(`/repos/${repoPath}/git/blobs`, {
            method: 'POST',
            body: JSON.stringify({ content, encoding: 'base64' }),
          })
        ).sha

      for (let queueIndex = 0; queueIndex < queue.length; queueIndex++) {
        const item = queue[queueIndex]
        const full = await makeWebp(item.file, 1800, 0.84)
        const thumb = await makeWebp(item.file, 560, 0.76)
        const base = slugify(item.title)
        const id = `${year}-${date.slice(5).replace('-', '')}-${Date.now().toString(36)}-${queueIndex + 1}-${base}`
        const fileName = `${id}.webp`
        const fullPath = `public/gallery/${year}/${fileName}`
        const thumbPath = `public/gallery/${year}/thumbs/${fileName}`
        const [fullSha, thumbSha] = await Promise.all([
          readBase64(full.blob).then(createBlob),
          readBase64(thumb.blob).then(createBlob),
        ])
        tree.push(
          { path: fullPath, mode: '100644', type: 'blob', sha: fullSha },
          { path: thumbPath, mode: '100644', type: 'blob', sha: thumbSha },
        )
        added.push({
          id,
          title: item.title.trim(),
          category,
          image: `/${fullPath.replace(/^public\//, '')}`,
          thumbnail: `/${thumbPath.replace(/^public\//, '')}`,
          date,
          alt: `${item.title.trim()} — ${category} at Arunachala Trust`,
          width: full.width,
          height: full.height,
        })
      }

      const nextManifest = [...manifest, ...added]
      const manifestSha = await createBlob(utf8Base64(`${JSON.stringify(nextManifest, null, 2)}\n`))
      tree.push({ path: 'src/data/gallery.json', mode: '100644', type: 'blob', sha: manifestSha })
      const newTree = await api<{ sha: string }>(`/repos/${repoPath}/git/trees`, {
        method: 'POST',
        body: JSON.stringify({ base_tree: parent.tree.sha, tree }),
      })
      const commit = await api<{ sha: string; html_url: string }>(
        `/repos/${repoPath}/git/commits`,
        {
          method: 'POST',
          body: JSON.stringify({
            message: `Add ${added.length} gallery photo${added.length === 1 ? '' : 's'} (${category})`,
            tree: newTree.sha,
            parents: [ref.object.sha],
          }),
        },
      )
      await api(`/repos/${repoPath}/git/refs/heads/${branchPath}`, {
        method: 'PATCH',
        body: JSON.stringify({ sha: commit.sha, force: false }),
      })
      setQueue([])
      setNotice({
        ok: true,
        text: `Published ${added.length} photo${added.length === 1 ? '' : 's'} in one commit. Vercel should deploy automatically. Commit: ${commit.sha.slice(0, 7)}.`,
      })
    } catch (error) {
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
            STATIC GALLERY · GITHUB
          </span>
          <h1>
            Share a moment
            <br />
            <em>of seva.</em>
          </h1>
          <p>
            Add approved photos and captions. They’ll be optimized in your browser and published to
            the website repository in one commit.
          </p>
        </div>
        {!connected ? (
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
                ? 'Publishing…'
                : `Publish ${queue.length || ''} photo${queue.length === 1 ? '' : 's'}`}
              <Plus size={15} />
            </button>
            <p className="admin-deploy-note">
              <ExternalLink size={14} /> Publishing creates one Git commit; Vercel deploys it
              automatically when the repository is connected.
            </p>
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
