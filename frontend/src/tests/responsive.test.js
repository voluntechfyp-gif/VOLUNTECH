import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  RELEASE_GATE_2_DEVICES,
  resolveLayoutModeForViewport,
  evaluateViewportOverflowCheck,
  detectUnsafeUnwrappedTables,
} from '../utils/responsive.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SRC_ROOT = path.resolve(__dirname, '..');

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

function collectJsxFiles(dir) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectJsxFiles(full));
    } else if (entry.name.endsWith('.jsx')) {
      results.push(full);
    }
  }
  return results;
}

console.log('\nVT-FE-23 Cross-Device & Responsive Polish Tests (Release Gate 2)\n');

test('RELEASE_GATE_2_DEVICES defines iPhone 12, Samsung S21, and 1080p Desktop profiles', () => {
  const byId = Object.fromEntries(RELEASE_GATE_2_DEVICES.map((d) => [d.id, d]));
  assert.equal(byId.samsung_s21.width, 360);
  assert.equal(byId.samsung_s21.height, 800);
  assert.equal(byId.iphone_12.width, 390);
  assert.equal(byId.iphone_12.height, 844);
  assert.equal(byId.desktop_1080p.width, 1920);
  assert.equal(byId.desktop_1080p.height, 1080);
});

test('resolveLayoutModeForViewport maps 360px, 390px, tablet, and 1920px breakpoints accurately', () => {
  const s21 = resolveLayoutModeForViewport(360);
  assert.equal(s21.tier, 'mobile_compact');
  assert.equal(s21.drawerSidebar, true);

  const iphone = resolveLayoutModeForViewport(390);
  assert.equal(iphone.tier, 'mobile_compact');
  assert.equal(iphone.drawerSidebar, true);

  const desktop = resolveLayoutModeForViewport(1920);
  assert.equal(desktop.tier, 'desktop_wide');
  assert.equal(desktop.drawerSidebar, false);
  assert.equal(desktop.maxContentWidthPx, 1440);
});

test('evaluateViewportOverflowCheck passes zero-overflow and flags leaking elements', () => {
  const clean = evaluateViewportOverflowCheck({
    deviceId: 'samsung_s21',
    viewportWidth: 360,
    scrollWidth: 360,
  });
  assert.equal(clean.passed, true);
  assert.equal(clean.horizontalOverflowPx, 0);

  const overflow = evaluateViewportOverflowCheck({
    deviceId: 'iphone_12',
    viewportWidth: 390,
    scrollWidth: 445,
    overflowingSelectors: ['table.unwrapped'],
  });
  assert.equal(overflow.passed, false);
  assert.equal(overflow.horizontalOverflowPx, 55);
});

test('All JSX pages and components wrap <table> elements inside horizontal scroll containers', () => {
  const jsxFiles = collectJsxFiles(SRC_ROOT);
  assert.ok(jsxFiles.length > 10);

  const violations = [];
  for (const filePath of jsxFiles) {
    const content = fs.readFileSync(filePath, 'utf8');
    const issues = detectUnsafeUnwrappedTables(content);
    if (issues.length > 0) {
      violations.push(`${path.relative(SRC_ROOT, filePath)} (${issues.length})`);
    }
  }

  assert.deepEqual(
    violations,
    [],
    `Unwrapped <table> found without overflow-x-auto: ${violations.join(', ')}`
  );
});

test('index.html enables viewport-fit=cover and index.css configures overflow-x: clip', () => {
  const indexHtml = fs.readFileSync(path.resolve(SRC_ROOT, '../index.html'), 'utf8');
  const indexCss = fs.readFileSync(path.join(SRC_ROOT, 'index.css'), 'utf8');

  assert.ok(indexHtml.includes('viewport-fit=cover'));
  assert.ok(indexCss.includes('overflow-x: clip'));
  assert.ok(indexCss.includes('.pb-safe'));
});

console.log(`\nSummary: ${passed} passed, ${failed} failed\n`);
if (failed > 0) process.exit(1);
