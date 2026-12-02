// Pure parsing of a GitHub release into per-OS desktop downloads. `release.ts` fetches; this file never touches the network.
export type OsId = 'windows' | 'macos' | 'linux'

/** How the file installs: a native installer or image when the release has one, else the portable zip. */
export type AssetKind = 'exe' | 'msi' | 'dmg' | 'appimage' | 'deb' | 'zip'

export type DesktopAsset = {
  os: OsId
  osLabel: string
  arch: string
  kind: AssetKind
  name: string
  /** The download mirror; `githubUrl` when the mirror did not answer at build time. */
  url: string
  githubUrl: string
  bytes: number
  /** "196 MB": binary megabytes, the unit a file manager shows. */
  size: string
  sha256: string | null
}

/** A release's native installer for one OS, the button the install box leads with. */
export type PrimaryDownload = {
  os: OsId
  label: string
  name: string
  url: string
  size: string
  /** One line on getting past the OS's warning for an unsigned build. */
  note: string | null
}

export type Release = {
  version: string
  /** "Nov 21, 2026", in UTC so the build host's zone never shifts the day. */
  date: string
  htmlUrl: string
  sumsUrl: string | null
  desktop: Record<OsId, DesktopAsset | null>
  /** Size of the Windows installer-script archive, for the "about N MB" note. */
  cliWindowsSize: string | null
  /** Per OS, the release's primary download from its release-artifacts.json; null where the install command leads. */
  primary: Record<OsId, PrimaryDownload | null>
}

export const mirrorBase = 'https://downloads.prismalens.io'
export const mirrorUrl = (tag: string, name: string) => `${mirrorBase}/${tag}/${encodeURIComponent(name)}`

export type ApiAsset = { name: string; size: number; browser_download_url: string }
export type ApiRelease = { tag_name: string; html_url: string; published_at: string; assets: ApiAsset[] }

const OS_LABELS: Record<OsId, string> = { windows: 'Windows', macos: 'macOS', linux: 'Linux' }
/** The architecture most visitors of each OS have, picked when a release offers several. */
const PREFERRED_ARCH: Record<OsId, string> = { windows: 'x64', macos: 'arm64', linux: 'x64' }
/** Per OS, best first: a native installer beats the portable zip, unsigned or not (prismalens/prismalens#1239). */
const KIND_RANK: Record<OsId, AssetKind[]> = {
  windows: ['exe', 'msi', 'zip'],
  macos: ['dmg', 'zip'],
  linux: ['appimage', 'deb', 'zip'],
}
const KIND_OS: Record<Exclude<AssetKind, 'zip'>, OsId> = { exe: 'windows', msi: 'windows', dmg: 'macos', appimage: 'linux', deb: 'linux' }
// The CLI archives (`prismalens-<v>-win32-x64.zip`, `…-darwin-arm64.tar.gz`) are not the desktop app.
const CLI_ARCHIVE = /^prismalens-.+-(win32|darwin|linux)-[a-z0-9]+\.(zip|tar\.gz)$/

function archOf(name: string): string | null {
  if (/(^|[^a-z0-9])(x64|x86_64|amd64)([^a-z0-9]|$)/i.test(name)) return 'x64'
  if (/(^|[^a-z0-9])(arm64|aarch64)([^a-z0-9]|$)/i.test(name)) return 'arm64'
  if (/(^|[^a-z0-9])universal([^a-z0-9]|$)/i.test(name)) return 'universal'
  return null
}

/** What a release file is, or null when it isn't a desktop download. */
export function classifyAsset(name: string): { os: OsId; arch: string; kind: AssetKind } | null {
  if (!/^prismalens/i.test(name) || CLI_ARCHIVE.test(name)) return null
  const ext = /\.(exe|msi|dmg|appimage|deb|zip)$/i.exec(name)?.[1].toLowerCase() as AssetKind | undefined
  if (!ext) return null
  let os: OsId | null = ext === 'zip' ? null : KIND_OS[ext]
  if (!os) {
    const m = /(^|[^a-z])(windows|win|macos|mac|darwin|linux)([^a-z]|$)/i.exec(name)?.[2].toLowerCase()
    os = !m ? null : m.startsWith('win') ? 'windows' : m === 'linux' ? 'linux' : 'macos'
  }
  if (!os) return null
  // An installer without an arch in its name is built for the OS's usual one.
  return { os, arch: archOf(name) ?? PREFERRED_ARCH[os], kind: ext }
}

const MANIFEST_OS: Record<string, OsId> = { win32: 'windows', darwin: 'macos', linux: 'linux' }
const PRIMARY_LABEL: Record<OsId, string> = {
  windows: 'Download for Windows',
  macos: 'Download for Mac (Apple silicon)',
  linux: 'Download .deb (Debian, Ubuntu x64)',
}

/**
 * The primary download per OS from a release's release-artifacts.json (prismalens/prismalens#1239).
 * Only a row the manifest marks primary and the release actually carries counts; anything else,
 * or no manifest at all, leaves that OS to the install command.
 */
export function primaryDownloads(manifest: unknown, assets: ApiAsset[]): Record<OsId, PrimaryDownload | null> {
  const out: Record<OsId, PrimaryDownload | null> = { windows: null, macos: null, linux: null }
  const rows = (manifest as { artifacts?: unknown } | null)?.artifacts
  if (!Array.isArray(rows)) return out
  for (const row of rows as Array<Record<string, unknown>>) {
    const os = MANIFEST_OS[String(row?.os)]
    if (!os || row.primary !== true || out[os]) continue
    const asset = assets.find((a) => a.name === row.name)
    if (!asset) continue
    out[os] = {
      os,
      label: PRIMARY_LABEL[os],
      name: asset.name,
      url: asset.browser_download_url,
      size: formatSize(asset.size),
      note: typeof row.note === 'string' ? row.note : null,
    }
  }
  return out
}

export function formatSize(bytes: number): string {
  const mb = bytes / 1024 / 1024
  return mb >= 1000 ? `${(mb / 1024).toFixed(1)} GB` : `${Math.round(mb)} MB`
}

export function parseSums(text: string): Map<string, string> {
  const sums = new Map<string, string>()
  for (const line of text.split(/\r?\n/)) {
    const m = /^([0-9a-f]{64})\s+\*?(\S(?:.*\S)?)\s*$/i.exec(line)
    if (m) sums.set(m[2], m[1].toLowerCase())
  }
  return sums
}

/**
 * The one download per OS: the best kind first, then the OS's usual arch. When the release
 * ships SHA256SUMS, a file it doesn't list is never picked, desktop or primary, so a link always has a checksum.
 */
export function buildRelease(api: ApiRelease, sums: Map<string, string>, manifest: unknown = null): Release {
  const desktop: Release['desktop'] = { windows: null, macos: null, linux: null }
  const verified = (name: string) => sums.size === 0 || sums.has(name)
  const score = (d: DesktopAsset) => KIND_RANK[d.os].indexOf(d.kind) * 4 + (d.arch === PREFERRED_ARCH[d.os] ? 0 : d.arch === 'universal' ? 1 : 2)
  for (const a of api.assets) {
    const c = classifyAsset(a.name)
    if (!c || !verified(a.name)) continue
    const d: DesktopAsset = {
      ...c,
      osLabel: OS_LABELS[c.os],
      name: a.name,
      url: mirrorUrl(api.tag_name, a.name),
      githubUrl: a.browser_download_url,
      bytes: a.size,
      size: formatSize(a.size),
      sha256: sums.get(a.name) ?? null,
    }
    const best = desktop[c.os]
    if (!best || score(d) < score(best)) desktop[c.os] = d
  }
  const cliWin = api.assets.find((a) => /^prismalens-.+-win32-x64\.zip$/.test(a.name))
  const sumsAsset = api.assets.find((a) => a.name === 'SHA256SUMS')
  return {
    version: api.tag_name.replace(/^v/, ''),
    date: new Date(api.published_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' }),
    htmlUrl: api.html_url,
    sumsUrl: sumsAsset?.browser_download_url ?? null,
    desktop,
    cliWindowsSize: cliWin ? formatSize(cliWin.size) : null,
    primary: primaryDownloads(manifest, api.assets.filter((a) => verified(a.name))),
  }
}
