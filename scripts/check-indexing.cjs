// Check public URL consistency before publishing. This cannot query Google's index.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const home = 'https://pulsagi.com/';
const entries = [...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1]);
const sitemap = new Set(entries);
assert.equal(sitemap.size, entries.length, 'Duplicate URL in sitemap');
assert(sitemap.has(home), 'Homepage missing from sitemap');

const links = new Map();
for (const url of sitemap) {
  assert(url.startsWith(home), 'Unexpected sitemap URL ' + url);
  const file = url.slice(home.length) + (url.endsWith('/') ? 'index.html' : '');
  const html = read(file);
  const canonicals = [...html.matchAll(/<link rel="canonical" href="([^"]+)"/g)];
  assert.deepEqual(canonicals.map(match => match[1]), [url], 'Check canonical in ' + file);
  assert.doesNotMatch(html, /<meta[^>]+name="(?:robots|googlebot)"[^>]+content="[^"]*\b(?:noindex|none)\b/i, file);
  const outgoing = new Set();
  for (const [, href] of html.matchAll(/<a\s[^>]*?href="([^"]+)"/gi)) {
    const destination = new URL(href, url);
    if (destination.origin !== new URL(home).origin) continue;
    destination.hash = '';
    destination.search = '';
    if (!/\/$|\.html$/.test(destination.pathname)) continue;
    assert(sitemap.has(destination.href), file + ' links to an unlisted page ' + destination.href);
    outgoing.add(destination.href);
  }
  links.set(url, outgoing);
  for (const [, data] of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    JSON.parse(data);
  }
}

// Follow static links as a crawler would, without executing JavaScript.
const reached = new Set([home]);
for (const url of reached) {
  for (const link of links.get(url)) reached.add(link);
}
for (const url of sitemap) assert(reached.has(url), 'Unreachable from homepage ' + url);
console.log('All', reached.size, 'sitemap pages have matching canonical URLs and are reachable from the homepage.');