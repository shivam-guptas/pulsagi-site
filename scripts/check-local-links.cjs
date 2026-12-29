// Run with node scripts/check-local-links.cjs. Local previews must work without a server.
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL, fileURLToPath } = require('node:url');

const root = path.resolve(__dirname, '..');
const pages = ['index.html', '404.html'];
for (const dir of ['articles', 'tools', 'privacy', 'terms', 'security', 'trust', 'about', 'contact']) {
  for (const name of fs.readdirSync(path.join(root, dir))) {
    if (name.endsWith('.html')) pages.push(path.join(dir, name));
  }
}

let checked = 0;
function check(file, ref, isAnchor = false) {
  if (!ref || ref.startsWith('#')) return;
  const localRef = ref.startsWith('/') && !ref.startsWith('//') ? pathToFileURL(path.join(root, ref.slice(1))).href + (ref.endsWith('/') ? '/' : '') : ref;
  const url = new URL(localRef, pathToFileURL(path.join(root, file)));
  if (url.protocol !== 'file:') return;
  if (isAnchor && url.pathname.endsWith('/')) url.pathname += 'index.html';
  const target = fileURLToPath(url);
  checked++;
  if (path.relative(root, target).startsWith('..') || !fs.statSync(target, { throwIfNoEntry: false })?.isFile()) {
    console.error(file, 'has an invalid local path', ref);
    process.exitCode = 1;
  }
}

for (const page of pages) {
  const html = fs.readFileSync(path.join(root, page), 'utf8');
  for (const [, tag, ref] of html.matchAll(/<(a|link|script|img)\b[^>]*?\s(?:href|src)="([^"]+)"/gi)) {
    check(page, ref, tag.toLowerCase() === 'a');
  }
  for (const [, sources] of html.matchAll(/\bsrcset="([^"]+)"/g)) {
    for (const source of sources.split(',')) check(page, source.trim().split(/\s+/)[0]);
  }
}

for (const name of fs.readdirSync(path.join(root, 'assets'))) {
  if (!name.endsWith('.css')) continue;
  const file = path.join('assets', name);
  const css = fs.readFileSync(path.join(root, file), 'utf8');
  for (const [, ref] of css.matchAll(/url\(['"]?([^'")]+)['"]?\)/g)) check(file, ref);
}

console.log('Checked', checked, 'local references.');