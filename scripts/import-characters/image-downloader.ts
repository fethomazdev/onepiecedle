import { access, mkdir, writeFile } from 'node:fs/promises'

import path from 'node:path'

const CONTENT_TYPE_EXTENSIONS: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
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
  for (const ext of ['.jpg', '.png', '.webp']) {
    const candidate = path.join(outputDir, `${slug}${ext}`)

    if (await fileExists(candidate)) {
      return `/characters/${slug}${ext}`
    }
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
  const response = await fetchImpl(thumbnailUrl)

  if (!response.ok) {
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
