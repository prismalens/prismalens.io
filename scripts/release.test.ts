import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { buildRelease, classifyAsset, formatSize, parseSums, primaryDownloads } from '../site/src/lib/release-parse'

const hashA = 'a'.repeat(64)
const hashB = 'b'.repeat(64)
const hashC = 'c'.repeat(64)
const hashD = 'd'.repeat(64)
const hashE = 'e'.repeat(64)
const hashF = 'f'.repeat(64)

describe('formatSize', () => {
  it('formats sizes in binary megabytes and gigabytes at >= 1000 MB', () => {
    assert.equal(formatSize(205691281), '196 MB')
    assert.equal(formatSize(999 * 1024 * 1024), '999 MB')
    assert.equal(formatSize(1000 * 1024 * 1024), '1.0 GB')
    assert.equal(formatSize(1024 ** 3), '1.0 GB')
    assert.equal(formatSize(1536 * 1024 * 1024), '1.5 GB')
    assert.equal(formatSize(2 * 1024 ** 3), '2.0 GB')
  })
})

describe('parseSums', () => {
  it('parses text and binary-mode checksum lines, lowercases hashes, and skips junk', () => {
    const upperHex = 'AF34D42A76C9596D9B8A288F9F561DB1B7D296C8C2930593C9ADAB277E28E26D'
    const input = [
      '',
      '# comment line',
      `${upperHex}  PrismaLens-Windows-X64-unsigned.zip`,
      'not a checksum line',
      'abcd  too-short.zip',
      `${'g'.repeat(64)}  non-hex.zip`,
      `${hashB} *PrismaLens-Linux-X64-unsigned.zip`,
      `${hashD}  PrismaLens Setup 0.5.8.exe`,
      '   ',
    ].join('\n')

    const parsed = parseSums(input)
    assert.equal(parsed.size, 3)
    assert.equal(parsed.get('PrismaLens-Windows-X64-unsigned.zip'), upperHex.toLowerCase())
    assert.equal(parsed.get('PrismaLens-Linux-X64-unsigned.zip'), hashB)
    assert.equal(parsed.get('PrismaLens Setup 0.5.8.exe'), hashD)
  })
})

describe('classifyAsset', () => {
  it('classifies native desktop installers by extension and default OS arch', () => {
    assert.deepEqual(classifyAsset('PrismaLens Setup 0.5.8.exe'), { os: 'windows', arch: 'x64', kind: 'exe' })
    assert.deepEqual(classifyAsset('PrismaLens-0.5.8.msi'), { os: 'windows', arch: 'x64', kind: 'msi' })
    assert.deepEqual(classifyAsset('PrismaLens-0.5.8.dmg'), { os: 'macos', arch: 'arm64', kind: 'dmg' })
    assert.deepEqual(classifyAsset('PrismaLens-0.5.8.AppImage'), { os: 'linux', arch: 'x64', kind: 'appimage' })
    assert.deepEqual(classifyAsset('prismalens-0.5.8.deb'), { os: 'linux', arch: 'x64', kind: 'deb' })
  })

  it('classifies .zip desktop archives by OS token and returns null when OS token is absent', () => {
    assert.deepEqual(classifyAsset('PrismaLens-Windows-X64-unsigned.zip'), { os: 'windows', arch: 'x64', kind: 'zip' })
    assert.deepEqual(classifyAsset('PrismaLens-0.5.8-win-arm64.zip'), { os: 'windows', arch: 'arm64', kind: 'zip' })
    assert.deepEqual(classifyAsset('PrismaLens-macOS-ARM64-unsigned.zip'), { os: 'macos', arch: 'arm64', kind: 'zip' })
    assert.deepEqual(classifyAsset('PrismaLens-0.5.8-mac.zip'), { os: 'macos', arch: 'arm64', kind: 'zip' })
    assert.deepEqual(classifyAsset('PrismaLens-0.5.8-darwin-x64.zip'), { os: 'macos', arch: 'x64', kind: 'zip' })
    assert.deepEqual(classifyAsset('PrismaLens-Linux-X64-unsigned.zip'), { os: 'linux', arch: 'x64', kind: 'zip' })

    assert.equal(classifyAsset('PrismaLens-0.5.8.zip'), null)
    assert.equal(classifyAsset('PrismaLens-0.5.8-x64.zip'), null)
  })

  it('normalizes arch aliases case-insensitively', () => {
    assert.deepEqual(classifyAsset('PrismaLens-0.5.8-X86_64.exe'), { os: 'windows', arch: 'x64', kind: 'exe' })
    assert.deepEqual(classifyAsset('prismalens_0.5.8_AMD64.deb'), { os: 'linux', arch: 'x64', kind: 'deb' })
    assert.deepEqual(classifyAsset('PrismaLens-0.5.8-aarch64.AppImage'), { os: 'linux', arch: 'arm64', kind: 'appimage' })
    assert.deepEqual(classifyAsset('PrismaLens-0.5.8-ARM64.dmg'), { os: 'macos', arch: 'arm64', kind: 'dmg' })
    assert.deepEqual(classifyAsset('PrismaLens-0.5.8-Universal.dmg'), { os: 'macos', arch: 'universal', kind: 'dmg' })
  })

  it('returns null for CLI archives, metadata files, blockmaps, scripts, and unrelated names', () => {
    const ignored = [
      'prismalens-0.5.6-win32-x64.zip',
      'prismalens-0.5.6-darwin-arm64.tar.gz',
      'prismalens-0.5.6-darwin-x64.tar.gz',
      'prismalens-0.5.6-linux-arm64.tar.gz',
      'prismalens-0.5.6-linux-x64.tar.gz',
      'prismalens-0.5.6-darwin-arm64.zip',
      'SHA256SUMS',
      'install.sh',
      'install.ps1',
      'prismalens-0.5.6.cdx.json',
      'PrismaLens Setup 0.5.8.exe.blockmap',
      'PrismaLens-0.5.8-arm64.dmg.blockmap',
      'latest.yml',
      'latest-mac.yml',
      'latest-linux.yml',
      'OtherApp-0.5.8.exe',
      'OtherApp-Windows-x64.zip',
    ]
    for (const name of ignored) {
      assert.equal(classifyAsset(name), null, `expected ${name} to classify as null`)
    }
  })
})

describe('buildRelease', () => {
  it('picks best kind first then usual arch over universal then others', () => {
    const release = buildRelease(
      {
        tag_name: 'v0.5.9',
        html_url: 'https://github.com/prismalens/prismalens/releases/tag/v0.5.9',
        published_at: '2026-11-22T01:00:00Z',
        assets: [
          { name: 'PrismaLens-Windows-x64.zip', size: 100 * 1024 ** 2, browser_download_url: 'https://example.test/win.zip' },
          { name: 'PrismaLens-0.5.9-x64.msi', size: 110 * 1024 ** 2, browser_download_url: 'https://example.test/win.msi' },
          { name: 'PrismaLens-0.5.9-arm64.exe', size: 120 * 1024 ** 2, browser_download_url: 'https://example.test/win-arm64.exe' },
          { name: 'PrismaLens-0.5.9-universal.exe', size: 125 * 1024 ** 2, browser_download_url: 'https://example.test/win-univ.exe' },
          { name: 'PrismaLens-0.5.9-x64.exe', size: 130 * 1024 ** 2, browser_download_url: 'https://example.test/win-x64.exe' },
          { name: 'PrismaLens-macOS-arm64.zip', size: 100 * 1024 ** 2, browser_download_url: 'https://example.test/mac.zip' },
          { name: 'PrismaLens-0.5.9-x64.dmg', size: 140 * 1024 ** 2, browser_download_url: 'https://example.test/mac-x64.dmg' },
          { name: 'PrismaLens-0.5.9-universal.dmg', size: 145 * 1024 ** 2, browser_download_url: 'https://example.test/mac-univ.dmg' },
          { name: 'PrismaLens-0.5.9-arm64.dmg', size: 150 * 1024 ** 2, browser_download_url: 'https://example.test/mac-arm64.dmg' },
          { name: 'PrismaLens-Linux-x64.zip', size: 100 * 1024 ** 2, browser_download_url: 'https://example.test/linux.zip' },
          { name: 'prismalens_0.5.9_amd64.deb', size: 155 * 1024 ** 2, browser_download_url: 'https://example.test/linux.deb' },
          { name: 'PrismaLens-0.5.9-arm64.AppImage', size: 160 * 1024 ** 2, browser_download_url: 'https://example.test/linux-arm64.AppImage' },
          { name: 'PrismaLens-0.5.9-universal.AppImage', size: 165 * 1024 ** 2, browser_download_url: 'https://example.test/linux-univ.AppImage' },
          { name: 'PrismaLens-0.5.9-x64.AppImage', size: 170 * 1024 ** 2, browser_download_url: 'https://example.test/linux-x64.AppImage' },
        ],
      },
      new Map(),
    )

    assert.equal(release.date, 'Nov 22, 2026')
    assert.equal(release.sumsUrl, null)
    assert.equal(release.cliWindowsSize, null)
    assert.equal(release.desktop.windows?.name, 'PrismaLens-0.5.9-x64.exe')
    assert.equal(release.desktop.windows?.url, 'https://downloads.prismalens.io/v0.5.9/PrismaLens-0.5.9-x64.exe')
    assert.equal(release.desktop.windows?.sha256, null)
    assert.equal(release.desktop.macos?.name, 'PrismaLens-0.5.9-arm64.dmg')
    assert.equal(release.desktop.linux?.name, 'PrismaLens-0.5.9-x64.AppImage')

    const tiebreaker = buildRelease(
      {
        tag_name: 'v0.5.9',
        html_url: 'https://github.com/prismalens/prismalens/releases/tag/v0.5.9',
        published_at: '2026-11-22T01:00:00Z',
        assets: [
          { name: 'PrismaLens-0.5.9-arm64.exe', size: 120 * 1024 ** 2, browser_download_url: 'https://example.test/win-arm64.exe' },
          { name: 'PrismaLens-0.5.9-universal.exe', size: 125 * 1024 ** 2, browser_download_url: 'https://example.test/win-univ.exe' },
          { name: 'PrismaLens-0.5.9-x64.dmg', size: 140 * 1024 ** 2, browser_download_url: 'https://example.test/mac-x64.dmg' },
          { name: 'PrismaLens-0.5.9-universal.dmg', size: 145 * 1024 ** 2, browser_download_url: 'https://example.test/mac-univ.dmg' },
          { name: 'PrismaLens-0.5.9-arm64.AppImage', size: 160 * 1024 ** 2, browser_download_url: 'https://example.test/linux-arm64.AppImage' },
          { name: 'PrismaLens-0.5.9-universal.AppImage', size: 165 * 1024 ** 2, browser_download_url: 'https://example.test/linux-univ.AppImage' },
        ],
      },
      new Map(),
    )
    assert.equal(tiebreaker.desktop.windows?.name, 'PrismaLens-0.5.9-universal.exe')
    assert.equal(tiebreaker.desktop.macos?.name, 'PrismaLens-0.5.9-universal.dmg')
    assert.equal(tiebreaker.desktop.linux?.name, 'PrismaLens-0.5.9-universal.AppImage')

    const kindBeatsArch = buildRelease(
      {
        tag_name: 'v0.5.9',
        html_url: 'https://github.com/prismalens/prismalens/releases/tag/v0.5.9',
        published_at: '2026-11-22T01:00:00Z',
        assets: [
          { name: 'PrismaLens-Windows-arm64.zip', size: 100 * 1024 ** 2, browser_download_url: 'https://example.test/win-arm64.zip' },
          { name: 'PrismaLens-0.5.9-x64.exe', size: 130 * 1024 ** 2, browser_download_url: 'https://example.test/win-x64.exe' },
          { name: 'PrismaLens-macOS-arm64.zip', size: 100 * 1024 ** 2, browser_download_url: 'https://example.test/mac.zip' },
          { name: 'PrismaLens-0.5.9-x64.dmg', size: 140 * 1024 ** 2, browser_download_url: 'https://example.test/mac-x64.dmg' },
          { name: 'PrismaLens-Linux-x64.zip', size: 100 * 1024 ** 2, browser_download_url: 'https://example.test/linux.zip' },
          { name: 'prismalens_0.5.9_arm64.deb', size: 155 * 1024 ** 2, browser_download_url: 'https://example.test/linux-arm64.deb' },
        ],
      },
      new Map(),
    )
    assert.equal(kindBeatsArch.desktop.windows?.kind, 'exe')
    assert.equal(kindBeatsArch.desktop.windows?.name, 'PrismaLens-0.5.9-x64.exe')
    assert.equal(kindBeatsArch.desktop.macos?.kind, 'dmg')
    assert.equal(kindBeatsArch.desktop.linux?.kind, 'deb')

    const windowsExeOverMsi = buildRelease(
      {
        tag_name: 'v0.5.9',
        html_url: 'https://github.com/prismalens/prismalens/releases/tag/v0.5.9',
        published_at: '2026-11-22T01:00:00Z',
        assets: [
          { name: 'PrismaLens-0.5.9-x64.msi', size: 110 * 1024 ** 2, browser_download_url: 'https://example.test/win.msi' },
          { name: 'PrismaLens-0.5.9-arm64.exe', size: 120 * 1024 ** 2, browser_download_url: 'https://example.test/win-arm64.exe' },
        ],
      },
      new Map(),
    )
    assert.equal(windowsExeOverMsi.desktop.windows?.kind, 'exe')
    assert.equal(windowsExeOverMsi.desktop.windows?.name, 'PrismaLens-0.5.9-arm64.exe')
  })

  it('fixture (a): real v0.5.6 asset list picks each OS zip and reads CLI size', () => {
    const sums = parseSums([
      `${hashA}  PrismaLens-Linux-X64-unsigned.zip`,
      `${hashB}  PrismaLens-macOS-ARM64-unsigned.zip`,
      `${hashC}  PrismaLens-Windows-X64-unsigned.zip`,
      `${hashD}  prismalens-0.5.6-win32-x64.zip`,
    ].join('\n'))

    const release = buildRelease(
      {
        tag_name: 'v0.5.6',
        html_url: 'https://github.com/prismalens/prismalens/releases/tag/v0.5.6',
        published_at: '2026-11-21T23:59:59Z',
        assets: [
          { name: 'install.ps1', size: 4200, browser_download_url: 'https://example.test/install.ps1' },
          { name: 'install.sh', size: 3900, browser_download_url: 'https://example.test/install.sh' },
          { name: 'prismalens-0.5.6-darwin-arm64.tar.gz', size: 80 * 1024 ** 2, browser_download_url: 'https://example.test/cli-mac-arm64.tar.gz' },
          { name: 'prismalens-0.5.6-darwin-x64.tar.gz', size: 82 * 1024 ** 2, browser_download_url: 'https://example.test/cli-mac-x64.tar.gz' },
          { name: 'prismalens-0.5.6-linux-arm64.tar.gz', size: 78 * 1024 ** 2, browser_download_url: 'https://example.test/cli-linux-arm64.tar.gz' },
          { name: 'prismalens-0.5.6-linux-x64.tar.gz', size: 79 * 1024 ** 2, browser_download_url: 'https://example.test/cli-linux-x64.tar.gz' },
          { name: 'prismalens-0.5.6-win32-x64.zip', size: 88612741, browser_download_url: 'https://example.test/cli-win.zip' },
          { name: 'prismalens-0.5.6.cdx.json', size: 120000, browser_download_url: 'https://example.test/cdx.json' },
          { name: 'PrismaLens-Linux-X64-unsigned.zip', size: 177851715, browser_download_url: 'https://example.test/linux.zip' },
          { name: 'PrismaLens-macOS-ARM64-unsigned.zip', size: 190000000, browser_download_url: 'https://example.test/mac.zip' },
          { name: 'PrismaLens-Windows-X64-unsigned.zip', size: 205691281, browser_download_url: 'https://example.test/win.zip' },
          { name: 'SHA256SUMS', size: 1054, browser_download_url: 'https://example.test/SHA256SUMS' },
        ],
      },
      sums,
    )

    assert.equal(release.version, '0.5.6')
    assert.equal(release.date, 'Nov 21, 2026')
    assert.equal(release.htmlUrl, 'https://github.com/prismalens/prismalens/releases/tag/v0.5.6')
    assert.equal(release.sumsUrl, 'https://example.test/SHA256SUMS')
    assert.equal(release.cliWindowsSize, '85 MB')

    assert.deepEqual(release.desktop.windows, {
      os: 'windows',
      osLabel: 'Windows',
      arch: 'x64',
      kind: 'zip',
      name: 'PrismaLens-Windows-X64-unsigned.zip',
      url: 'https://downloads.prismalens.io/v0.5.6/PrismaLens-Windows-X64-unsigned.zip',
      githubUrl: 'https://example.test/win.zip',
      bytes: 205691281,
      size: '196 MB',
      sha256: hashC,
    })
    assert.deepEqual(release.desktop.macos, {
      os: 'macos',
      osLabel: 'macOS',
      arch: 'arm64',
      kind: 'zip',
      name: 'PrismaLens-macOS-ARM64-unsigned.zip',
      url: 'https://downloads.prismalens.io/v0.5.6/PrismaLens-macOS-ARM64-unsigned.zip',
      githubUrl: 'https://example.test/mac.zip',
      bytes: 190000000,
      size: '181 MB',
      sha256: hashB,
    })
    assert.deepEqual(release.desktop.linux, {
      os: 'linux',
      osLabel: 'Linux',
      arch: 'x64',
      kind: 'zip',
      name: 'PrismaLens-Linux-X64-unsigned.zip',
      url: 'https://downloads.prismalens.io/v0.5.6/PrismaLens-Linux-X64-unsigned.zip',
      githubUrl: 'https://example.test/linux.zip',
      bytes: 177851715,
      size: '170 MB',
      sha256: hashA,
    })
  })

  const v058Assets = [
    { name: 'PrismaLens-Windows-X64-unsigned.zip', size: 205691281, browser_download_url: 'https://example.test/win.zip' },
    { name: 'PrismaLens-macOS-ARM64-unsigned.zip', size: 190000000, browser_download_url: 'https://example.test/mac.zip' },
    { name: 'PrismaLens-Linux-X64-unsigned.zip', size: 177851715, browser_download_url: 'https://example.test/linux.zip' },
    { name: 'PrismaLens Setup 0.5.8.exe', size: 150 * 1024 ** 2, browser_download_url: 'https://example.test/setup.exe' },
    { name: 'PrismaLens Setup 0.5.8.exe.blockmap', size: 150000, browser_download_url: 'https://example.test/setup.exe.blockmap' },
    { name: 'PrismaLens-0.5.8-x64.dmg', size: 162 * 1024 ** 2, browser_download_url: 'https://example.test/x64.dmg' },
    { name: 'PrismaLens-0.5.8-arm64.dmg', size: 158 * 1024 ** 2, browser_download_url: 'https://example.test/arm64.dmg' },
    { name: 'PrismaLens-0.5.8-arm64.dmg.blockmap', size: 160000, browser_download_url: 'https://example.test/arm64.dmg.blockmap' },
    { name: 'prismalens_0.5.8_amd64.deb', size: 140 * 1024 ** 2, browser_download_url: 'https://example.test/amd64.deb' },
    { name: 'PrismaLens-0.5.8.AppImage', size: 175 * 1024 ** 2, browser_download_url: 'https://example.test/appimage' },
    { name: 'latest.yml', size: 512, browser_download_url: 'https://example.test/latest.yml' },
    { name: 'SHA256SUMS', size: 2048, browser_download_url: 'https://example.test/SHA256SUMS' },
  ]

  it('fixture (b): native-asset release with zips and electron-builder artifacts picks the native installer on every OS', () => {
    const sums = parseSums([
      `${hashA}  PrismaLens-Windows-X64-unsigned.zip`,
      `${hashB}  PrismaLens-macOS-ARM64-unsigned.zip`,
      `${hashC}  PrismaLens-Linux-X64-unsigned.zip`,
      `${hashD}  PrismaLens Setup 0.5.8.exe`,
      `${hashE}  PrismaLens-0.5.8-arm64.dmg`,
      `${hashF}  PrismaLens-0.5.8.AppImage`,
    ].join('\n'))

    const release = buildRelease(
      {
        tag_name: 'v0.5.8',
        html_url: 'https://github.com/prismalens/prismalens/releases/tag/v0.5.8',
        published_at: '2026-12-01T12:00:00Z',
        assets: v058Assets,
      },
      sums,
    )

    assert.equal(release.version, '0.5.8')
    assert.deepEqual(release.desktop.windows, {
      os: 'windows',
      osLabel: 'Windows',
      arch: 'x64',
      kind: 'exe',
      name: 'PrismaLens Setup 0.5.8.exe',
      url: 'https://downloads.prismalens.io/v0.5.8/PrismaLens%20Setup%200.5.8.exe',
      githubUrl: 'https://example.test/setup.exe',
      bytes: 150 * 1024 ** 2,
      size: '150 MB',
      sha256: hashD,
    })
    assert.deepEqual(release.desktop.macos, {
      os: 'macos',
      osLabel: 'macOS',
      arch: 'arm64',
      kind: 'dmg',
      name: 'PrismaLens-0.5.8-arm64.dmg',
      url: 'https://downloads.prismalens.io/v0.5.8/PrismaLens-0.5.8-arm64.dmg',
      githubUrl: 'https://example.test/arm64.dmg',
      bytes: 158 * 1024 ** 2,
      size: '158 MB',
      sha256: hashE,
    })
    assert.deepEqual(release.desktop.linux, {
      os: 'linux',
      osLabel: 'Linux',
      arch: 'x64',
      kind: 'appimage',
      name: 'PrismaLens-0.5.8.AppImage',
      url: 'https://downloads.prismalens.io/v0.5.8/PrismaLens-0.5.8.AppImage',
      githubUrl: 'https://example.test/appimage',
      bytes: 175 * 1024 ** 2,
      size: '175 MB',
      sha256: hashF,
    })
  })

  it('fixture (c): native .exe missing from non-empty SHA256SUMS falls back to zip, and OS with no verified asset is null', () => {
    const sumsWithoutExeOrLinux = parseSums([
      `${hashA}  PrismaLens-Windows-X64-unsigned.zip`,
      `${hashE}  PrismaLens-0.5.8-arm64.dmg`,
    ].join('\n'))

    const release = buildRelease(
      {
        tag_name: 'v0.5.8',
        html_url: 'https://github.com/prismalens/prismalens/releases/tag/v0.5.8',
        published_at: '2026-12-01T12:00:00Z',
        assets: v058Assets,
      },
      sumsWithoutExeOrLinux,
    )

    assert.equal(release.desktop.windows?.name, 'PrismaLens-Windows-X64-unsigned.zip')
    assert.equal(release.desktop.windows?.kind, 'zip')
    assert.equal(release.desktop.windows?.sha256, hashA)
    assert.equal(release.desktop.macos?.name, 'PrismaLens-0.5.8-arm64.dmg')
    assert.equal(release.desktop.linux, null)
  })
})

const WIN_NOTE = 'Not code-signed yet. If Windows protects your PC, choose More info → Run anyway.'
const MAC_NOTE = 'Not code-signed yet. If macOS blocks it, right-click → Open, or System Settings → Privacy & Security → Open Anyway.'
const none = { windows: null, macos: null, linux: null }

const exeName = 'PrismaLens-Setup-0.6.0-win-x64-unsigned.exe'
const dmgName = 'PrismaLens-0.6.0-mac-arm64-unsigned.dmg'
const debName = 'prismalens-app_0.6.0_amd64-unsigned.deb'
const winZipName = 'PrismaLens-Windows-X64-unsigned.zip'

const v060Assets = [
  { name: exeName, size: 150 * 1024 ** 2, browser_download_url: 'https://github.test/dl/win.exe' },
  { name: dmgName, size: 158 * 1024 ** 2, browser_download_url: 'https://github.test/dl/mac.dmg' },
  { name: debName, size: 140 * 1024 ** 2, browser_download_url: 'https://github.test/dl/linux.deb' },
  { name: winZipName, size: 205691281, browser_download_url: 'https://github.test/dl/win.zip' },
  { name: 'SHA256SUMS', size: 2048, browser_download_url: 'https://github.test/dl/SHA256SUMS' },
]

const v060Manifest = {
  schema: 1,
  version: '0.6.0',
  channel: 'stable',
  installCommands: {},
  artifacts: [
    { name: exeName, os: 'win32', arch: 'x64', kind: 'installer', format: 'exe', signed: false, primary: true, size: 150 * 1024 ** 2, note: WIN_NOTE },
    { name: dmgName, os: 'darwin', arch: 'arm64', kind: 'installer', format: 'dmg', signed: false, primary: true, size: 158 * 1024 ** 2, note: MAC_NOTE },
    { name: debName, os: 'linux', arch: 'x64', kind: 'installer', format: 'deb', distro: 'debian', signed: false, primary: true, size: 140 * 1024 ** 2 },
    { name: winZipName, os: 'win32', arch: 'x64', kind: 'app-zip', signed: false, primary: false, size: 205691281 },
  ],
}

const v060Api = {
  tag_name: 'v0.6.0',
  html_url: 'https://github.com/prismalens/prismalens/releases/tag/v0.6.0',
  published_at: '2026-12-02T10:00:00Z',
  assets: v060Assets,
}

const winPrimary = { os: 'windows', label: 'Download for Windows', name: exeName, url: 'https://github.test/dl/win.exe', size: '150 MB', note: WIN_NOTE }
const macPrimary = { os: 'macos', label: 'Download for Mac (Apple silicon)', name: dmgName, url: 'https://github.test/dl/mac.dmg', size: '158 MB', note: MAC_NOTE }
const linuxPrimary = { os: 'linux', label: 'Download .deb (Debian, Ubuntu x64)', name: debName, url: 'https://github.test/dl/linux.deb', size: '140 MB', note: null }

describe('primaryDownloads', () => {
  it('maps the three primary installers to labelled downloads with the GitHub url, formatted size and note', () => {
    assert.deepEqual(primaryDownloads(v060Manifest, v060Assets), { windows: winPrimary, macos: macPrimary, linux: linuxPrimary })
  })

  it('takes the size from the release asset, not the manifest row', () => {
    const manifest = { artifacts: [{ name: debName, os: 'linux', primary: true, size: 1 }] }
    assert.equal(primaryDownloads(manifest, v060Assets).linux?.size, '140 MB')
  })

  it('never makes a non-primary row (the app zip) a primary download', () => {
    const manifest = { artifacts: [{ name: winZipName, os: 'win32', kind: 'app-zip', primary: false }] }
    assert.deepEqual(primaryDownloads(manifest, v060Assets), none)
  })

  it('only counts primary === true, not a truthy string or number', () => {
    const manifest = {
      artifacts: [
        { name: exeName, os: 'win32', primary: 'true' },
        { name: dmgName, os: 'darwin', primary: 1 },
        { name: debName, os: 'linux' },
      ],
    }
    assert.deepEqual(primaryDownloads(manifest, v060Assets), none)
  })

  it('leaves an OS null when its primary row names a file the release does not carry', () => {
    const manifest = {
      artifacts: [
        { name: 'PrismaLens-Setup-0.6.0-win-arm64-unsigned.exe', os: 'win32', primary: true },
        { name: dmgName, os: 'darwin', primary: true, note: MAC_NOTE },
      ],
    }
    assert.deepEqual(primaryDownloads(manifest, v060Assets), { windows: null, macos: macPrimary, linux: null })
  })

  it('ignores a primary row with an unknown or missing os', () => {
    const manifest = {
      artifacts: [
        { name: exeName, os: 'freebsd', primary: true },
        { name: dmgName, os: 'macos', primary: true },
        { name: debName, primary: true },
      ],
    }
    assert.deepEqual(primaryDownloads(manifest, v060Assets), none)
  })

  it('keeps the first primary row per OS', () => {
    const second = { name: 'second.exe', size: 1024 ** 2, browser_download_url: 'https://github.test/dl/second.exe' }
    const manifest = {
      artifacts: [
        { name: exeName, os: 'win32', primary: true, note: WIN_NOTE },
        { name: 'second.exe', os: 'win32', primary: true, note: 'second' },
      ],
    }
    assert.deepEqual(primaryDownloads(manifest, [...v060Assets, second]).windows, winPrimary)
  })

  it('skips an earlier primary row the release lacks and takes the next one for that OS', () => {
    const manifest = {
      artifacts: [
        { name: 'missing.exe', os: 'win32', primary: true },
        { name: exeName, os: 'win32', primary: true, note: WIN_NOTE },
      ],
    }
    assert.deepEqual(primaryDownloads(manifest, v060Assets).windows, winPrimary)
  })

  it('gives a null note when the row has no note or a non-string one', () => {
    const manifest = {
      artifacts: [
        { name: exeName, os: 'win32', primary: true, note: 42 },
        { name: dmgName, os: 'darwin', primary: true, note: null },
        { name: debName, os: 'linux', primary: true },
      ],
    }
    assert.deepEqual(primaryDownloads(manifest, v060Assets), {
      windows: { ...winPrimary, note: null },
      macos: { ...macPrimary, note: null },
      linux: linuxPrimary,
    })
  })

  it('returns all null for no manifest', () => {
    assert.deepEqual(primaryDownloads(null, v060Assets), none)
    assert.deepEqual(primaryDownloads(undefined, v060Assets), none)
  })

  it('returns all null for a manifest with no usable artifacts list', () => {
    assert.deepEqual(primaryDownloads('not json', v060Assets), none)
    assert.deepEqual(primaryDownloads(42, v060Assets), none)
    assert.deepEqual(primaryDownloads({}, v060Assets), none)
    assert.deepEqual(primaryDownloads({ artifacts: null }, v060Assets), none)
    assert.deepEqual(primaryDownloads({ artifacts: 'x' }, v060Assets), none)
    assert.deepEqual(primaryDownloads({ artifacts: { [exeName]: { os: 'win32', primary: true } } }, v060Assets), none)
    assert.deepEqual(primaryDownloads({ artifacts: [] }, v060Assets), none)
  })

  it('skips junk rows without dropping the valid row after them', () => {
    const manifest = { artifacts: [null, 7, 'x', [], { name: exeName, os: 'win32', primary: true, note: WIN_NOTE }] }
    assert.deepEqual(primaryDownloads(manifest, v060Assets), { windows: winPrimary, macos: null, linux: null })
  })

  it('returns all null when the release has no assets', () => {
    assert.deepEqual(primaryDownloads(v060Manifest, []), none)
  })
})

describe('buildRelease primary', () => {
  it('carries the manifest primaries next to the desktop picks, with the GitHub url rather than the mirror', () => {
    const release = buildRelease(v060Api, new Map(), v060Manifest)
    assert.deepEqual(release.primary, { windows: winPrimary, macos: macPrimary, linux: linuxPrimary })
    assert.equal(release.desktop.windows?.url, `https://downloads.prismalens.io/v0.6.0/${exeName}`)
  })

  it('has every OS null with no manifest, passed as null or left out', () => {
    assert.deepEqual(buildRelease(v060Api, new Map(), null).primary, none)
    assert.deepEqual(buildRelease(v060Api, new Map()).primary, none)
  })

  it('has every OS null for a malformed manifest while the desktop picks still resolve', () => {
    const release = buildRelease(v060Api, new Map(), { artifacts: 'broken' })
    assert.deepEqual(release.primary, none)
    assert.equal(release.desktop.windows?.name, exeName)
    assert.equal(release.desktop.macos?.name, dmgName)
    assert.equal(release.desktop.linux?.name, debName)
  })

  it('leaves the OS whose primary the release does not carry null and keeps the others', () => {
    const assets = v060Assets.filter((a) => a.name !== dmgName)
    const release = buildRelease({ ...v060Api, assets }, new Map(), v060Manifest)
    assert.deepEqual(release.primary, { windows: winPrimary, macos: null, linux: linuxPrimary })
  })

  it('never picks a primary installer missing from a non-empty SHA256SUMS and keeps the other OSes', () => {
    const sums = new Map([[dmgName, 'b'.repeat(64)], [debName, 'c'.repeat(64)]])
    const release = buildRelease(v060Api, sums, v060Manifest)
    assert.deepEqual(release.primary, { windows: null, macos: macPrimary, linux: linuxPrimary })
  })

  it('picks every primary without the checksum check when SHA256SUMS is empty', () => {
    const release = buildRelease(v060Api, new Map(), v060Manifest)
    assert.deepEqual(release.primary, { windows: winPrimary, macos: macPrimary, linux: linuxPrimary })
  })
})

// release.ts reads RELEASE_FIXTURE at import time (top-level await), so each case runs in a fresh child process.
import { execFileSync } from 'node:child_process'
import { fileURLToPath, pathToFileURL } from 'node:url'
import path from 'node:path'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const releaseUrl = pathToFileURL(path.join(root, 'site/src/lib/release.ts')).href
const probe = `
let fetches = 0
globalThis.fetch = () => { fetches++; throw new Error('network touched') }
const { release } = await import(${JSON.stringify(releaseUrl)})
process.stdout.write('@@' + JSON.stringify({ version: release?.version, primary: release?.primary, fetches }))
`
function loadFixture(name: string) {
  const out = execFileSync(process.execPath, ['--import', 'tsx', '--input-type=module', '-e', probe], {
    cwd: root,
    env: { ...process.env, RELEASE_FIXTURE: path.join(root, 'site/fixtures', name) },
    encoding: 'utf8',
  })
  return JSON.parse(out.slice(out.indexOf('@@') + 2)) as { fetches: number; version: string; primary: Record<'windows' | 'macos' | 'linux', { name: string; note: string | null } | null> }
}

describe('release.ts with RELEASE_FIXTURE', () => {
  it('builds 0.5.8 from the fixture with no network request', () => {
    const r = loadFixture('release-0.5.8.json')
    assert.equal(r.fetches, 0)
    assert.equal(r.version, '0.5.8')
    assert.equal(r.primary.windows?.name, 'PrismaLens-Setup-0.5.8-win-x64-unsigned.exe')
    assert.equal(r.primary.macos?.name, 'PrismaLens-0.5.8-mac-arm64-unsigned.dmg')
    assert.equal(r.primary.linux?.name, 'prismalens-app_0.5.8_amd64-unsigned.deb')
    assert.notEqual(r.primary.windows?.note ?? null, null)
    assert.notEqual(r.primary.macos?.note ?? null, null)
    assert.equal(r.primary.linux?.note, null)
  })
  it('builds 0.5.7 (no manifest) with every primary null', () => {
    const r = loadFixture('release-0.5.7.json')
    assert.equal(r.version, '0.5.7')
    assert.ok(Object.keys(r.primary).length > 0)
    for (const v of Object.values(r.primary)) assert.equal(v, null)
  })
})
