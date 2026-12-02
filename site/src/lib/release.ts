// The one place that reads the latest GitHub release at build time. The site and the docs both
// import it, so a link, size or checksum is never copied by hand. Falls back to the releases page.
import { readFileSync } from 'node:fs'
import { buildRelease, parseSums, type ApiRelease, type Release } from './release-parse'

export type { DesktopAsset, OsId, PrimaryDownload, Release } from './release-parse'
export const repo = 'prismalens/prismalens'
export const releasesPage = `https://github.com/${repo}/releases`

/** `RELEASE_FIXTURE=<file>` builds against a saved `{ release, manifest?, sums? }` instead of GitHub, to render a release not out yet. */
function fromFixture(path: string): Release {
  const f = JSON.parse(readFileSync(path, 'utf8')) as { release: ApiRelease; manifest?: unknown; sums?: string }
  console.info(`[release] using ${f.release.tag_name} from fixture ${path}`)
  return buildRelease(f.release, parseSums(f.sums ?? ''), f.manifest ?? null)
}

async function load(): Promise<Release | null> {
  if (process.env.RELEASE_FIXTURE) return fromFixture(process.env.RELEASE_FIXTURE)
  const headers: Record<string, string> = { Accept: 'application/vnd.github+json', 'User-Agent': 'prismalens-site-build' }
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`
  try {
    const res = await fetch(`https://api.github.com/repos/${repo}/releases/latest`, { headers, signal: AbortSignal.timeout(15_000) })
    if (!res.ok) throw new Error(`GitHub API answered ${res.status}`)
    const api = (await res.json()) as ApiRelease
    const sumsAsset = api.assets.find((a) => a.name === 'SHA256SUMS')
    let sums = new Map<string, string>()
    if (sumsAsset) {
      try {
        const sumsRes = await fetch(sumsAsset.browser_download_url, { signal: AbortSignal.timeout(15_000) })
        if (!sumsRes.ok) throw new Error(`answered ${sumsRes.status}`)
        sums = parseSums(await sumsRes.text())
      } catch (err) {
        console.warn(`[release] SHA256SUMS ${(err as Error).message}; checksums are left out`)
      }
    }
    // Releases before the native installers have no manifest; the install command leads there.
    let manifest: unknown = null
    const manifestAsset = api.assets.find((a) => a.name === 'release-artifacts.json')
    if (manifestAsset) {
      try {
        const manifestRes = await fetch(manifestAsset.browser_download_url, { signal: AbortSignal.timeout(15_000) })
        if (!manifestRes.ok) throw new Error(`answered ${manifestRes.status}`)
        manifest = await manifestRes.json()
      } catch (err) {
        console.warn(`[release] release-artifacts.json ${(err as Error).message}; the install command leads`)
      }
    }
    const release = buildRelease(api, sums, manifest)
    for (const d of Object.values(release.desktop)) {
      if (!d) continue
      const ok = await fetch(d.url, { method: 'HEAD', redirect: 'follow', signal: AbortSignal.timeout(15_000) }).then((r) => r.ok, () => false)
      if (!ok) {
        console.warn(`[release] mirror HEAD failed for ${d.url}; ${d.name} links to GitHub`)
        d.url = d.githubUrl
      }
    }
    console.info(`[release] using ${api.tag_name} from ${repo}`)
    return release
  } catch (err) {
    console.warn(`[release] could not read the latest release (${(err as Error).message}); download links fall back to ${releasesPage}/latest`)
    return null
  }
}

/** The latest release, or null when GitHub was unreachable at build time. Read once per build. */
export const release: Release | null = await load()
export const downloadFallback = `${releasesPage}/latest`
