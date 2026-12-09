import assert from 'node:assert/strict'
import { parse, type DefaultTreeAdapterTypes } from 'parse5'

const origin = process.argv[2]
const repo = 'prismalens/prismalens'
const checkRequest = new Request((origin ?? 'https://download-check.invalid') + '/api/downloads')
// Unauthenticated API calls share the runner IP's 60/hour limit and fail with 403.
const token = process.env.GITHUB_TOKEN
const headers: Record<string, string> = {
  Accept: 'application/vnd.github+json',
  'User-Agent': 'prismalens-download-check',
  ...(token ? { Authorization: `Bearer ${token}` } : {}),
}
const worker = origin ? null : (await import(new URL('../site/dist/_worker.js', import.meta.url).href)).default
const requestSite = (request: Request): Promise<Response> => worker
  ? worker.fetch(request, undefined, undefined)
  : fetch(request, { redirect: 'manual', signal: AbortSignal.timeout(20_000) })

type Asset = { name: string; browser_download_url: string; size: number }
type Release = { tag_name: string; draft: boolean; prerelease: boolean; assets: Asset[] }
type Download = { name: string; os: string | null; primary: boolean; url: string; size: number }

async function githubLatest(): Promise<Release> {
  const latest = await fetch('https://api.github.com/repos/' + repo + '/releases/latest', {
    headers,
    cache: 'no-store',
    signal: AbortSignal.timeout(20_000),
  })
  assert.equal(latest.status, 200, 'GitHub Latest')
  const github: Release = await latest.json()
  assert.equal(github.draft, false)
  assert.equal(github.prerelease, false)
  return github
}

function* downloadLinks(node: DefaultTreeAdapterTypes.Node): Generator<DefaultTreeAdapterTypes.Element> {
  if ('tagName' in node && node.tagName === 'a' && node.attrs.some(attr => attr.name === 'data-download')) yield node
  if ('childNodes' in node) {
    for (const child of node.childNodes) yield* downloadLinks(child)
  }
}

function checkHomepage(html: string, tag: string, assets: Download[]): string {
  const primary = ['win32', 'darwin', 'linux'].map(os => assets.find(asset => asset.os === os && asset.primary))
  const expected = new Map(primary.flatMap(asset => asset ? [[asset.name, asset.url] as const] : []))
  const found = new Set<string>()
  for (const link of downloadLinks(parse(html))) {
    const name = link.attrs.find(attr => attr.name === 'data-download')?.value ?? ''
    assert.ok(expected.has(name), name + ' unexpected home button')
    assert.equal(link.attrs.find(attr => attr.name === 'href')?.value, expected.get(name), name + ' home button href')
    found.add(name)
  }
  assert.deepEqual(found, new Set(expected.keys()), 'Home page installer buttons')
  if (expected.size === 0) return 'No primary installers on the home page for ' + tag
  assert.ok(html.includes(tag + ' · '), 'Home page displays the live release tag')
  return 'Home page installer buttons show ' + tag
}

async function check(github: Release): Promise<string[]> {
  const resolved = await requestSite(checkRequest)
  assert.equal(resolved.status, 200, 'Site download catalog')
  const site: { tag: string; assets: Download[] } = await resolved.json()
  assert.equal(site.tag, github.tag_name, 'Site release tag')

  const packages = github.assets.filter(({ name }) =>
    !['release-artifacts.json', 'SHA256SUMS'].includes(name) && !name.endsWith('.cdx.json'))
  assert.ok(packages.length > 0, 'Latest has installable release assets')
  assert.deepEqual(site.assets.map(asset => asset.name).sort(), packages.map(asset => asset.name).sort(), 'Download file list')

  const output = ['Site catalog and GitHub Latest agree on ' + site.tag]
  if (origin) {
    const home = await requestSite(new Request(origin))
    assert.equal(home.status, 200, 'Site home page')
    output.push(checkHomepage(await home.text(), site.tag, site.assets))
  }
  const downloads = await Promise.all(packages.map(async asset => {
    const found = site.assets.find(item => item.name === asset.name)
    assert.ok(found, asset.name + ' in catalog')
    assert.equal(found.url, asset.browser_download_url, asset.name)
    assert.equal(found.size, asset.size, asset.name)
    const options = { method: 'HEAD', signal: AbortSignal.timeout(20_000) }
    if (asset.name === 'install.sh' || asset.name === 'install.ps1') {
      const script = await requestSite(new Request(new URL('/' + asset.name, checkRequest.url), { method: 'HEAD' }))
      assert.equal(script.status, 302, asset.name + ' site redirect')
      const redirect = script.headers.get('location')
      assert.ok(redirect, asset.name + ' redirect URL')
      const stable = await fetch(redirect, { ...options, redirect: 'manual' })
      assert.equal(stable.headers.get('location'), found.url, asset.name + ' stable URL')
    }
    const file = await fetch(found.url, options)
    assert.equal(file.status, 200, asset.name)
    return site.tag + ' HTTP ' + file.status + ' ' + found.url
  }))
  return [...output, ...downloads]
}

const latest = await githubLatest()
const output = await check(latest).catch(async error => {
  const current = await githubLatest()
  if (current.tag_name === latest.tag_name) throw error
  console.log('GitHub Latest changed from ' + latest.tag_name + ' to ' + current.tag_name + '. Retrying the download check.')
  return check(current)
})
console.log(output.join('\n'))
