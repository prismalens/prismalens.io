import assert from 'node:assert/strict'

const origin = process.argv[2]
const repo = 'prismalens/prismalens'
const checkRequest = new Request((origin ?? 'https://download-check.invalid') + '/api/downloads')
const headers = { Accept: 'application/vnd.github+json', 'User-Agent': 'prismalens-download-check' }
const latest = await fetch('https://api.github.com/repos/' + repo + '/releases/latest', { headers, signal: AbortSignal.timeout(20_000) })
assert.equal(latest.status, 200, 'GitHub Latest')
const github = await latest.json()
assert.equal(github.draft, false)
assert.equal(github.prerelease, false)

const worker = origin ? null : (await import(new URL('../site/dist/_worker.js', import.meta.url).href)).default
const requestSite = (request: Request): Promise<Response> => worker
  ? worker.fetch(request, undefined, undefined)
  : fetch(request, { redirect: 'manual', signal: AbortSignal.timeout(20_000) })
const resolved = await requestSite(checkRequest)
assert.equal(resolved.status, 200, 'Site download catalog')
const site = await resolved.json()
assert.equal(site.tag, github.tag_name, 'Site release tag')

type Asset = { name: string; browser_download_url: string; size: number }
const packages = (github.assets as Asset[]).filter(({ name }) =>
  !['release-artifacts.json', 'SHA256SUMS'].includes(name) && !name.endsWith('.cdx.json'))
assert.ok(packages.length > 0, 'Latest has installable release assets')
assert.deepEqual(site.assets.map((asset: { name: string }) => asset.name).sort(), packages.map(asset => asset.name).sort(), 'Download file list')

console.log('Site catalog and GitHub Latest agree on ' + site.tag)
if (origin) {
  const home = await requestSite(new Request(origin))
  assert.equal(home.status, 200, 'Site home page')
  const html = await home.text()
  for (const asset of site.assets.filter((item: { primary: boolean }) => item.primary)) {
    assert.ok(html.includes('data-download="' + asset.name + '"'), asset.name + ' home button')
    assert.ok(html.includes('href="' + asset.url + '"'), asset.name + ' home link')
  }
  assert.ok(html.includes(site.tag + ' · '), 'Home page displays the live release tag')
  console.log('Home page installer buttons show ' + site.tag)
}
await Promise.all(packages.map(async asset => {
  const found = site.assets.find((item: { name: string }) => item.name === asset.name)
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
  console.log(site.tag + ' HTTP ' + file.status + ' ' + found.url)
}))
