import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const FRONTEND_ROOT = path.resolve(__dirname, '../..');
const REPO_ROOT = path.resolve(FRONTEND_ROOT, '..');
const DIST_DIR = path.join(FRONTEND_ROOT, 'dist');
const DIST_ASSETS_DIR = path.join(DIST_DIR, 'assets');

let passed = 0;
let failed = 0;

function test(name, fn) {
  try {
    fn();
    passed += 1;
    console.log(`  PASS  ${name}`);
  } catch (err) {
    failed += 1;
    console.error(`  FAIL  ${name}\n   -> ${err.message}`);
  }
}

console.log('\nVT-FE-24 Production Build & Deployment Config Tests\n');

test('amplify.yml defines monorepo frontend build phases, artifacts, security & cache headers', () => {
  const amplifyPath = path.join(REPO_ROOT, 'amplify.yml');
  assert.equal(fs.existsSync(amplifyPath), true, 'amplify.yml should exist at repo root');

  const raw = fs.readFileSync(amplifyPath, 'utf8');
  assert.match(raw, /version:\s*1/);
  assert.match(raw, /appRoot:\s*frontend/);
  assert.match(raw, /npm ci/);
  assert.match(raw, /npm run build/);
  assert.match(raw, /baseDirectory:\s*dist/);
  assert.match(raw, /pattern:\s*'\/assets\/\*'/);
  assert.match(raw, /max-age=31536000,\s*immutable/);
  assert.match(raw, /pattern:\s*'\/sw\.js'/);
  assert.match(raw, /pattern:\s*'\/index\.html'/);
  assert.match(raw, /Permissions-Policy/);
  assert.match(raw, /camera=\(self\),\s*geolocation=\(self\)/);
  assert.match(raw, /X-Frame-Options/);
  assert.match(raw, /X-Content-Type-Options/);
});

test('netlify.toml defines frontend build, Node 20, SPA fallback redirect, and security headers', () => {
  const netlifyPath = path.join(REPO_ROOT, 'netlify.toml');
  assert.equal(fs.existsSync(netlifyPath), true, 'netlify.toml should exist at repo root');

  const raw = fs.readFileSync(netlifyPath, 'utf8');
  assert.match(raw, /base\s*=\s*"frontend"/);
  assert.match(raw, /command\s*=\s*"npm run build"/);
  assert.match(raw, /publish\s*=\s*"dist"/);
  assert.match(raw, /NODE_VERSION\s*=\s*"20"/);
  assert.match(raw, /\[\[redirects\]\]/);
  assert.match(raw, /from\s*=\s*"\/\*"/);
  assert.match(raw, /to\s*=\s*"\/index\.html"/);
  assert.match(raw, /status\s*=\s*200/);
  assert.match(raw, /Permissions-Policy\s*=\s*"camera=\(self\), geolocation=\(self\)"/);
  assert.match(raw, /for\s*=\s*"\/assets\/\*"/);
  assert.match(raw, /for\s*=\s*"\/sw\.js"/);
  assert.match(raw, /for\s*=\s*"\/index\.html"/);
});

test('public static deployment files (_redirects and robots.txt) exist with valid rules', () => {
  const redirectsPath = path.join(FRONTEND_ROOT, 'public', '_redirects');
  const robotsPath = path.join(FRONTEND_ROOT, 'public', 'robots.txt');

  assert.equal(fs.existsSync(redirectsPath), true, 'public/_redirects should exist');
  assert.equal(fs.existsSync(robotsPath), true, 'public/robots.txt should exist');

  const redirects = fs.readFileSync(redirectsPath, 'utf8');
  assert.match(redirects, /^\/\*\s+\/index\.html\s+200/m);

  const robots = fs.readFileSync(robotsPath, 'utf8');
  assert.match(robots, /User-agent:\s*\*/);
  assert.match(robots, /Allow:\s*\/verify/);
  assert.match(robots, /Disallow:\s*\/student\//);
  assert.match(robots, /Disallow:\s*\/ngo\//);
  assert.match(robots, /Disallow:\s*\/admin\//);
});

test('vite.config.js excludes optional mapbox chunk from initial PWA precache and splits vendors', () => {
  const viteConfigPath = path.join(FRONTEND_ROOT, 'vite.config.js');
  const raw = fs.readFileSync(viteConfigPath, 'utf8');

  assert.match(raw, /globIgnores:\s*\[\s*'\*\*\/\*mapbox\*'\s*\]/);
  assert.match(raw, /sourcemap:\s*false/);
  assert.match(raw, /cssCodeSplit:\s*true/);
  assert.match(raw, /rolldownOptions/);
  assert.match(raw, /codeSplitting/);
  assert.match(raw, /name:\s*'vendor-react'/);
  assert.match(raw, /name:\s*'vendor-icons'/);
  assert.match(raw, /name:\s*'vendor-network'/);
});

test('MapboxPinDrop dynamically imports mapbox-gl so NgoCreateEventPage stays lightweight', () => {
  const mapboxComponentPath = path.join(FRONTEND_ROOT, 'src', 'components', 'maps', 'MapboxPinDrop.jsx');
  const raw = fs.readFileSync(mapboxComponentPath, 'utf8');

  assert.doesNotMatch(
    raw,
    /^\s*import\s+[^'"]*['"]mapbox-gl/m,
    'MapboxPinDrop must not statically import mapbox-gl at top level'
  );
  assert.match(raw, /import\('mapbox-gl'\)/);
  assert.match(raw, /import\('mapbox-gl\/dist\/mapbox-gl\.css'\)/);
});

if (fs.existsSync(DIST_ASSETS_DIR)) {
  test('production dist/ bundle stays well under 1.5MB core payload and separates lazy mapbox chunk', () => {
    const assetFiles = fs.readdirSync(DIST_ASSETS_DIR).map((name) => {
      const full = path.join(DIST_ASSETS_DIR, name);
      return { name, size: fs.statSync(full).size };
    });

    const coreAssets = assetFiles.filter((file) => !file.name.includes('mapbox-gl'));
    const totalCoreBytes = coreAssets.reduce((sum, file) => sum + file.size, 0);
    const maxAllowedCoreBytes = 1.5 * 1024 * 1024;

    assert.equal(
      totalCoreBytes < maxAllowedCoreBytes,
      true,
      `Expected core non-mapbox bundle < 1.5MB (${maxAllowedCoreBytes}B), got ${totalCoreBytes}B`
    );

    const ngoCreateChunk = assetFiles.find((file) => file.name.startsWith('NgoCreateEventPage-') && file.name.endsWith('.js'));
    assert.ok(ngoCreateChunk, 'NgoCreateEventPage chunk should be built');
    assert.equal(
      ngoCreateChunk.size < 100 * 1024,
      true,
      `Expected NgoCreateEventPage chunk < 100KB without bundled mapbox, got ${ngoCreateChunk.size}B`
    );

    const entryChunk = assetFiles.find((file) => file.name.startsWith('index-') && file.name.endsWith('.js'));
    assert.ok(entryChunk, 'index entry chunk should be built');
    assert.equal(
      entryChunk.size < 200 * 1024,
      true,
      `Expected entry index chunk < 200KB, got ${entryChunk.size}B`
    );

    assert.equal(fs.existsSync(path.join(DIST_DIR, '_redirects')), true, 'dist/_redirects should be copied');
    assert.equal(fs.existsSync(path.join(DIST_DIR, 'robots.txt')), true, 'dist/robots.txt should be copied');
    assert.equal(fs.existsSync(path.join(DIST_DIR, 'sw.js')), true, 'dist/sw.js should be built');

    const swRaw = fs.readFileSync(path.join(DIST_DIR, 'sw.js'), 'utf8');
    assert.doesNotMatch(swRaw, /mapbox-gl-/, 'initial service worker precache must not embed lazy mapbox-gl chunk');
  });
}

console.log(`\nResults: ${passed} passed, ${failed} failed\n`);
if (failed > 0) {
  process.exit(1);
}
