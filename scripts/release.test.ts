import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { buildRelease, classifyAsset, formatSize, parseSums } from '../site/src/lib/release-parse'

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
    assert.equal(release.desktop.windows?.name, 'PrismaLens-Windows-x64.zip')
    assert.equal(release.desktop.windows?.url, 'https://downloads.prismalens.io/v0.5.9/PrismaLens-Windows-x64.zip')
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
    assert.equal(kindBeatsArch.desktop.windows?.kind, 'zip')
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

  it('fixture (b): native-asset release with zips and electron-builder artifacts picks Windows zip and macOS/Linux natives', () => {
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
      kind: 'zip',
      name: 'PrismaLens-Windows-X64-unsigned.zip',
      url: 'https://downloads.prismalens.io/v0.5.8/PrismaLens-Windows-X64-unsigned.zip',
      githubUrl: 'https://example.test/win.zip',
      bytes: 205691281,
      size: '196 MB',
      sha256: hashA,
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
