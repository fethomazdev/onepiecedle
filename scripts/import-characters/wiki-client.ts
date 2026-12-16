import type { WikiPagePayload } from '@/types/wiki'

const WIKI_API_ENDPOINT = 'https://onepiece.fandom.com/api.php'
const USER_AGENT = 'OnepiecedleImporter/2.0 (https://github.com/fehth/onepiecedle)'
const TABS_TOP_REGEX = /\{\{\s*([^}|]+?\s+Tabs\s+Top)\s*\}\}/i
const CHAR_BOX_REGEX = /\{\{\s*Char Box\b/i
const BATCH_DELAY_MS = 250
const MAX_RETRIES = 3
const BATCH_SIZE = 20

interface MediaWikiRawPage {
  title: string
  missing?: boolean
  revisions?: Array<{
    slots?: {
      main?: {
        content?: string
      }
    }
  }>
  categories?: Array<{ title: string }>
  thumbnail?: { source?: string }
}

interface MediaWikiQueryResponse {
  continue?: Record<string, string>
  query?: {
    pages?: MediaWikiRawPage[]
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms))
}

function chunkArray<T>(items: T[], size: number): T[][] {
  const chunks: T[][] = []

  for (let index = 0; index < items.length; index += size) {
    chunks.push(items.slice(index, index + size))
  }

  return chunks
}

async function queryWikiWithRetry(
  params: URLSearchParams,
  fetchImpl: typeof fetch,
): Promise<MediaWikiQueryResponse> {
  for (let attempt = 1; attempt <= MAX_RETRIES; attempt += 1) {
    const response = await fetchImpl(`${WIKI_API_ENDPOINT}?${params.toString()}`, {
      headers: { 'User-Agent': USER_AGENT },
    })

    if (response.ok) {
      return (await response.json()) as MediaWikiQueryResponse
    }

    const retryable = response.status === 429 || response.status >= 500

    if (!retryable || attempt === MAX_RETRIES) {
      throw new Error(`Wiki API request failed with HTTP ${response.status}`)
    }

    await sleep(attempt * 1000)
  }

  return {}
}

function mergePageIntoMap(map: Map<string, WikiPagePayload>, rawPage: MediaWikiRawPage): void {
  const incomingCategories = (rawPage.categories ?? []).map(cat =>
    cat.title.replace(/^Category:/, ''),
  )
  const incomingWikitext = rawPage.revisions?.[0]?.slots?.main?.content ?? ''
  const existing = map.get(rawPage.title)

  if (!existing) {
    map.set(rawPage.title, {
      title: rawPage.title,
      missing: Boolean(rawPage.missing),
      wikitext: incomingWikitext,
      categories: incomingCategories,
      thumbnailUrl: rawPage.thumbnail?.source ?? null,
    })
    return
  }

  const mergedCategories = Array.from(new Set([...existing.categories, ...incomingCategories]))

  map.set(rawPage.title, {
    ...existing,
    wikitext: existing.wikitext || incomingWikitext,
    thumbnailUrl: existing.thumbnailUrl ?? rawPage.thumbnail?.source ?? null,
    categories: mergedCategories,
  })
}

async function fetchBatch(
  titles: string[],
  fetchImpl: typeof fetch,
): Promise<WikiPagePayload[]> {
  const pageMap = new Map<string, WikiPagePayload>()
  let continuation: Record<string, string> | undefined

  do {
    const params = new URLSearchParams({
      action: 'query',
      format: 'json',
      formatversion: '2',
      redirects: '1',
      prop: 'revisions|categories|pageimages',
      rvprop: 'content',
      rvslots: 'main',
      rvsection: '0',
      cllimit: 'max',
      piprop: 'thumbnail',
      pithumbsize: '300',
      titles: titles.join('|'),
    })

    if (continuation) {
      for (const [key, value] of Object.entries(continuation)) {
        params.set(key, value)
      }
    }

    const payload = await queryWikiWithRetry(params, fetchImpl)
    const pages = payload.query?.pages ?? []

    for (const rawPage of pages) {
      mergePageIntoMap(pageMap, rawPage)
    }

    continuation = payload.continue
  } while (continuation)

  return Array.from(pageMap.values())
}

async function resolveTabsTopTemplates(
  pages: WikiPagePayload[],
  fetchImpl: typeof fetch,
): Promise<WikiPagePayload[]> {
  const pageToTemplate = new Map<string, string>()

  for (const page of pages) {
    if (page.missing || CHAR_BOX_REGEX.test(page.wikitext)) {
      continue
    }

    const match = page.wikitext.match(TABS_TOP_REGEX)

    if (match?.[1]) {
      pageToTemplate.set(page.title, `Template:${match[1].trim()}`)
    }
  }

  const templateTitles = Array.from(new Set(pageToTemplate.values()))

  if (templateTitles.length === 0) {
    return pages
  }

  const templateContentByTitle = new Map<string, string>()
  const batches = chunkArray(templateTitles, BATCH_SIZE)

  for (let index = 0; index < batches.length; index += 1) {
    const params = new URLSearchParams({
      action: 'query',
      format: 'json',
      formatversion: '2',
      redirects: '1',
      prop: 'revisions',
      rvprop: 'content',
      rvslots: 'main',
      titles: batches[index].join('|'),
    })
    const payload = await queryWikiWithRetry(params, fetchImpl)
    const rawPages = payload.query?.pages ?? []

    for (const rawPage of rawPages) {
      const content = rawPage.revisions?.[0]?.slots?.main?.content ?? ''

      if (content) {
        templateContentByTitle.set(rawPage.title.toLowerCase(), content)
      }
    }

    if (index < batches.length - 1) {
      await sleep(BATCH_DELAY_MS)
    }
  }

  return pages.map(page => {
    const templateTitle = pageToTemplate.get(page.title)

    if (!templateTitle) {
      return page
    }

    const templateContent = templateContentByTitle.get(templateTitle.toLowerCase())

    if (!templateContent) {
      return page
    }

    return {
      ...page,
      wikitext: `${templateContent}\n${page.wikitext}`,
    }
  })
}

export async function fetchWikiPages(
  titles: string[],
  fetchImpl: typeof fetch = fetch,
): Promise<WikiPagePayload[]> {
  const batches = chunkArray(titles, BATCH_SIZE)
  const results: WikiPagePayload[] = []

  for (let index = 0; index < batches.length; index += 1) {
    const batchPages = await fetchBatch(batches[index], fetchImpl)

    results.push(...batchPages)

    if (index < batches.length - 1) {
      await sleep(BATCH_DELAY_MS)
    }
  }

  return resolveTabsTopTemplates(results, fetchImpl)
}
