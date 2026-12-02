import { downloadFallback, release, type DesktopAsset, type OsId } from './release'

export const docsBase = import.meta.env.DEV ? 'http://localhost:4322' : 'https://docs.prismalens.io'
export const githubUrl = 'https://github.com/prismalens/prismalens'
export const releasesUrl = `${githubUrl}/releases`
export const quickstartUrl = `${docsBase}/quickstart/`
export const trustUrl = `${docsBase}/trust/`

export type InstallChannel = {
  id: string
  label: string
  /** Copied exactly from docs/src/content/docs/install.mdx, the source of truth. */
  commands?: string[]
  os?: 'unix' | 'windows'
  /** Primary channels are always visible; the rest sit in the quieter "Also" row. */
  primary?: boolean
  preview?: boolean
}

export const installChannels: InstallChannel[] = [
  { id: 'unix', label: 'macOS & Linux', commands: ['curl -fsSL https://prismalens.io/install.sh | sh'], os: 'unix', primary: true },
  { id: 'windows', label: 'Windows', commands: ['irm https://prismalens.io/install.ps1 | iex'], os: 'windows', primary: true, preview: true },
  { id: 'npm', label: 'npm', commands: ['npm install -g prismalens'], primary: true },
  { id: 'brew', label: 'Homebrew', commands: ['brew install prismalens/tap/prismalens'] },
  {
    id: 'scoop',
    label: 'Scoop',
    commands: ['scoop bucket add prismalens https://github.com/prismalens/scoop-bucket', 'scoop install prismalens'],
    preview: true,
  },
]

export const verifyUrl = `${docsBase}/install/#verify-the-download`
export const installUrl = `${docsBase}/install/`

/** Direct desktop downloads in the order the picker offers them; empty when the release was unreachable at build time. */
export const desktopDownloads: DesktopAsset[] = (['windows', 'macos', 'linux'] as OsId[]).flatMap((os) => release?.desktop[os] ?? [])
export const releaseDate = release?.date ?? null
export const cliWindowsSize = release?.cliWindowsSize ?? null
/** The release page, for a visitor whose OS the box guessed wrong or who wants another file. */
export const allDownloadsUrl = downloadFallback
export const releaseVersion = release?.version ?? null
/** Per OS, the native installer the install box leads with; all null when the latest release has no manifest. */
export const primaryDownloads = release?.primary ?? { windows: null, macos: null, linux: null }
/**
 * The site's own line under an unsigned installer, naming the warning the visitor will see (design/COPY.md).
 * The manifest only attaches a note to unsigned installers, so its presence is the signal; its words go to the release notes.
 */
export const unsignedNote: Record<OsId, string | null> = {
  windows: 'Unsigned for now. “Windows protected your PC”: More info → Run anyway.',
  macos: 'Unsigned for now. Blocked on first open? System Settings → Privacy & Security → Open Anyway.',
  linux: null,
}
/** Under the Windows note: Smart App Control blocks unsigned apps with no override, CLI included, until signing lands (#697). */
export const blockedHelp = { label: 'Smart App Control on? It blocks PrismaLens until it’s signed.', href: `${docsBase}/install/#smart-app-control-on-windows` }
/** The lead-in to the command, aimed at whoever the installer doesn't fit. */
export const commandLeadIn: Record<OsId | 'any', string> = {
  any: 'Or with a command:',
  windows: 'Or use PowerShell:',
  macos: 'Intel Mac? Get the CLI with this command:',
  linux: 'Other Linux? Use the command; arm64 gets the CLI.',
}

export { downloadFallback }
