import { access, mkdir, writeFile } from 'node:fs/promises'

import path from 'node:path'

const IMAGE_REQUEST_HEADERS = {
  'User-Agent': 'OnepiecedleImporter/2.0 (https://github.com/fehth/onepiecedle)',
  Referer: 'https://onepiece.fandom.com/',
  Accept: 'image/webp,image/png,image/jpeg,image/*;q=0.8',
}

const CONTENT_TYPE_EXTENSIONS: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/avif': '.avif',
}

const KNOWN_EXTENSIONS = ['.webp', '.jpg', '.png', '.avif']
const MAX_RETRIES = 3

function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms))
}

async function fileExists(filePath: string): Promise<boolean> {
  try {
    await access(filePath)
    return true
  } catch {
    return false
  }
}

async function findExistingImage(outputDir: string, slug: string): Promise<string | null> {
  for (const ext of KNOWN_EXTENSIONS) {
    const candidate = path.join(outputDir, `${slug}${ext}`)

    if (await fileExists(candidate)) {
      return `/characters/${slug}${ext}`
    }
  }

  return null
}

async function fetchImageWithRetry(
  thumbnailUrl: string,
  fetchImpl: typeof fetch,
): Promise<Response | null> {
  for (let attempt = 1; attempt <= MAX_RETRIES; attempt += 1) {
    const response = await fetchImpl(thumbnailUrl, {
      headers: IMAGE_REQUEST_HEADERS,
    })

    if (response.ok) {
      return response
    }

    const retryable = response.status === 429 || response.status >= 500

    if (!retryable || attempt === MAX_RETRIES) {
      return null
    }

    await sleep(attempt * 500)
  }

  return null
}

export async function downloadCharacterImage(
  slug: string,
  thumbnailUrl: string | null,
  options: { outputDir: string; refresh: boolean; fetchImpl?: typeof fetch },
): Promise<string | null> {
  await mkdir(options.outputDir, { recursive: true })

  if (!options.refresh) {
    const existingUrl = await findExistingImage(options.outputDir, slug)

    if (existingUrl) {
      return existingUrl
    }
  }

  if (!thumbnailUrl) {
    return null
  }

  const fetchImpl = options.fetchImpl ?? fetch
  const response = await fetchImageWithRetry(thumbnailUrl, fetchImpl)

  if (!response) {
    return null
  }

  const rawType = (response.headers.get('content-type') ?? '').split(';')[0].trim().toLowerCase()
  const ext = CONTENT_TYPE_EXTENSIONS[rawType]

  if (!ext) {
    return null
  }

  const buffer = Buffer.from(await response.arrayBuffer())
  const filePath = path.join(options.outputDir, `${slug}${ext}`)

  await writeFile(filePath, buffer)

  return `/characters/${slug}${ext}`
}
