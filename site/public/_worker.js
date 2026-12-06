// @ts-check
const POSTHOG_URL = 'https://eu.i.posthog.com/i/v0/e/';
const POSTHOG_TOKEN = 'phc_pCgmw347sL5wFdtsf5eTG4NEki5DyyFwHNXiyUjT5UcW';
const RELEASES = 'https://github.com/prismalens/prismalens/releases';
const LATEST = RELEASES + '/latest/download/';
const MANIFEST = 'release-artifacts.json';
const SCRIPTS = /** @type {Record<string, string>} */ ({ '/install.sh': 'install.sh', '/install.ps1': 'install.ps1' });
const COUNTED_HOSTS = ['prismalens.io', 'www.prismalens.io'];
const DOWNLOAD_OS = { windows: 'win32', macos: 'darwin', linux: 'linux' };
const NO_STORE = 'no-store';

/**
 * @typedef {{name: string, size: number, os: string | null, arch: string | null, kind: string,
 *   format?: string, primary: boolean, hasNote: boolean, url: string}} Download
 */

/** @param {typeof fetch} fetchImpl */
async function latestDownloads(fetchImpl, signal = AbortSignal.timeout(5_000)) {
  /** @type {RequestInit} */
  const options = { signal, cache: NO_STORE };
  // GitHub's Latest redirect chooses the stable tag. Pin the manifest, sums and links to it.
  const latest = await fetchImpl(LATEST + MANIFEST, { ...options, redirect: 'manual' });
  const location = latest.headers.get('location');
  const tag = releaseTag(location);
  const base = RELEASES + '/download/' + tag + '/';
  if (!/^v\d+\.\d+\.\d+$/.test(tag) || location !== base + MANIFEST) throw new Error('No stable release manifest');

  const [manifest, sums] = await Promise.all([
    fetchImpl(base + MANIFEST, options).then(r => r.ok ? r.json() : null),
    fetchImpl(base + 'SHA256SUMS', options).then(r => r.ok ? r.text() : ''),
  ]);
  if (manifest?.schema !== 1 || manifest.channel !== 'release' || 'v' + manifest.version !== tag || !Array.isArray(manifest.artifacts)) {
    throw new Error('Invalid stable release manifest');
  }
  const verified = new Set(Array.from(sums.matchAll(/^[a-f0-9]{64}[ \t]+\*?([^\r\n]+)\r?$/gim), match => match[1]));
  /** @type {Download[]} */
  const assets = [];
  for (const row of manifest.artifacts) {
    if (!row || typeof row.name !== 'string' || !/^[\w][\w.+-]*$/.test(row.name) || !verified.has(row.name)) continue;
    if (row.os == null && row.kind !== 'script') continue;
    assets.push({
      name: row.name,
      size: row.size,
      os: row.os,
      arch: row.arch,
      kind: row.kind,
      format: row.format,
      primary: row.primary === true,
      hasNote: typeof row.note === 'string',
      url: base + encodeURIComponent(row.name),
    });
  }
  if (!assets.length) throw new Error('No downloads in SHA256SUMS');
  return { tag, assets };
}

/** @param {Request} request @param {{ fetch: typeof fetch }} assets @param {typeof fetch} fetchImpl */
async function servePage(request, assets, fetchImpl) {
  const headers = new Headers(request.headers);
  headers.delete('if-none-match');
  headers.delete('if-modified-since');
  const page = await assets.fetch(new Request(request, { headers }));
  if (!page.ok || request.method !== 'GET' || !page.headers.get('content-type')?.includes('text/html')) return page;

  const lookup = AbortSignal.timeout(2_000);
  /** @type {Promise<null>} */
  const deadline = new Promise(resolve => lookup.addEventListener('abort', () => resolve(null), { once: true }));
  const release = await Promise.race([latestDownloads(fetchImpl, lookup).catch(() => null), deadline]);
  const response = new Response(page.body, page);
  response.headers.set('cache-control', NO_STORE);
  response.headers.delete('etag');
  response.headers.delete('last-modified');
  if (!release) return response;
  response.headers.delete('content-length');

  const html = new HTMLRewriter();
  for (const [os, platform] of Object.entries(DOWNLOAD_OS)) {
    const download = release.assets.find(asset => asset.os === platform && asset.primary);
    if (!download) continue;
    const slot = '[data-dl-os="' + os + '"]';
    const mb = download.size / 1024 ** 2;
    const size = mb >= 1000 ? (mb / 1024).toFixed(1) + ' GB' : Math.round(mb) + ' MB';
    html.on(slot, { element: el => el.removeAttribute('hidden') });
    html.on(slot + ' [data-download-link]', { element(el) {
      el.setAttribute('href', download.url);
      el.setAttribute('data-download', download.name);
      const warning = el.getAttribute('data-download-note');
      if (download.hasNote && warning) {
        el.setAttribute('aria-describedby', [el.getAttribute('aria-describedby'), warning].filter(Boolean).join(' '));
      }
      if (os === 'linux' && download.format) el.setInnerContent('Download .' + download.format + ' for Linux');
    } });
    html.on(slot + ' .dl-size', { element: el => el.setInnerContent(release.tag + ' · ' + size + ' · ' + download.arch) });
    if (download.hasNote) html.on(slot + ' .dl-note', { element: el => el.removeAttribute('hidden') });
  }
  return html.transform(response);
}

/** @param {string | null} ua */
export function uaFamily(ua) {
  const s = (ua ?? '').toLowerCase();
  if (s.includes('powershell')) return 'powershell';
  if (s.startsWith('curl/')) return 'curl';
  if (s.startsWith('wget/')) return 'wget';
  if (s.startsWith('mozilla/')) return 'browser';
  return 'other';
}

/** @param {string | null} location */
export function releaseTag(location) {
  return location?.match(/\/releases\/download\/([^/]+)\//)?.[1] ?? 'unknown';
}

/**
 * @param {string} file
 * @param {string | null} ua
 * @param {typeof fetch} fetchImpl
 */
export async function count(file, ua, fetchImpl = fetch) {
  const head = await fetchImpl(LATEST + file, { method: 'HEAD', redirect: 'manual' });
  await fetchImpl(POSTHOG_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      api_key: POSTHOG_TOKEN,
      event: 'install_script_requested',
      distinct_id: 'install-script',
      properties: {
        script: file,
        platform: file.endsWith('.ps1') ? 'windows' : 'macos-linux',
        release: releaseTag(head.headers.get('location')),
        ua_family: uaFamily(ua),
        $process_person_profile: false,
        $geoip_disable: true,
      },
    }),
  });
}

/**
 * @param {Request} request
 * @param {{ ASSETS: { fetch: typeof fetch } }} env
 * @param {{ waitUntil(p: Promise<unknown>): void }} ctx
 * @param {typeof fetch} [fetchImpl]
 */
export function handle(request, env, ctx, fetchImpl = fetch) {
  const url = new URL(request.url);
  if (url.pathname === '/api/downloads') {
    const headers = { 'cache-control': NO_STORE };
    return latestDownloads(fetchImpl).then(
      release => Response.json(release, { headers }),
      () => Response.json({ error: 'Latest downloads unavailable' }, { status: 503, headers }),
    );
  }
  const file = SCRIPTS[url.pathname];
  if (!file) return servePage(request, env.ASSETS, fetchImpl);
  if (COUNTED_HOSTS.includes(url.hostname)) {
    try {
      ctx.waitUntil(count(file, request.headers.get('user-agent'), fetchImpl).catch(() => {}));
    } catch {
      // Counting must never block or break the redirect.
    }
  }
  return new Response(null, { status: 302, headers: { location: LATEST + file, 'cache-control': NO_STORE } });
}

export default { fetch: handle };
