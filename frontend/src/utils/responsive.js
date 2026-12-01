/**
 * Release Gate 2 Cross-Device Viewport & Responsive Layout Utilities (VT-FE-23)
 * Defines standard device profiles (iPhone 12, Samsung Galaxy S21, 1080p Desktop)
 * and layout containment / breakpoint verification helpers.
 */

export const RELEASE_GATE_2_DEVICES = [
  {
    id: 'samsung_s21',
    name: 'Samsung Galaxy S21',
    category: 'mobile',
    width: 360,
    height: 800,
    sidebarVisibleByDefault: false,
    expectedMinTouchTargetPx: 40,
  },
  {
    id: 'iphone_12',
    name: 'iPhone 12',
    category: 'mobile',
    width: 390,
    height: 844,
    sidebarVisibleByDefault: false,
    expectedMinTouchTargetPx: 40,
  },
  {
    id: 'desktop_1080p',
    name: '1080p Desktop',
    category: 'desktop',
    width: 1920,
    height: 1080,
    sidebarVisibleByDefault: true,
    expectedMinTouchTargetPx: 32,
  },
];

export const TAILWIND_BREAKPOINTS = {
  sm: 640,
  md: 768,
  lg: 1024,
  xl: 1280,
  '2xl': 1536,
};

/**
 * Classifies viewport dimensions against VOLUNTECH layout breakpoints.
 */
export function resolveLayoutModeForViewport(width = 1920) {
  const w = Math.max(240, Number(width) || 360);
  if (w < TAILWIND_BREAKPOINTS.sm) {
    return {
      tier: 'mobile_compact',
      columns: 1,
      drawerSidebar: true,
      maxContentWidthPx: w,
    };
  }
  if (w < TAILWIND_BREAKPOINTS.lg) {
    return {
      tier: 'tablet',
      columns: 2,
      drawerSidebar: true,
      maxContentWidthPx: w,
    };
  }
  return {
    tier: 'desktop_wide',
    columns: 3,
    drawerSidebar: false,
    maxContentWidthPx: 1440,
  };
}

/**
 * Validates that rendered DOM metrics pass Release Gate 2 no-horizontal-overflow
 * and bounded container constraints on a target device profile.
 */
export function evaluateViewportOverflowCheck({
  deviceId = 'iphone_12',
  viewportWidth = 390,
  scrollWidth = 390,
  overflowingSelectors = [],
} = {}) {
  const horizontalOverflowPx = Math.max(0, Number(scrollWidth) - Number(viewportWidth));
  const passed = horizontalOverflowPx <= 1 && (overflowingSelectors || []).length === 0;

  return {
    deviceId,
    viewportWidth,
    scrollWidth,
    horizontalOverflowPx,
    overflowingSelectors,
    passed,
  };
}

/**
 * Audits JSX/HTML layout constraints statically so table containers and narrow-screen
 * controls preserve safe responsive behavior across 360px..1920px viewports.
 */
export function detectUnsafeUnwrappedTables(sourceCode = '') {
  const tableMatches = Array.from(String(sourceCode).matchAll(/<table\b/g));
  if (tableMatches.length === 0) return [];

  const issues = [];
  for (const match of tableMatches) {
    const startIdx = Math.max(0, match.index - 220);
    const contextBefore = String(sourceCode).slice(startIdx, match.index);
    if (!contextBefore.includes('overflow-x-auto') && !contextBefore.includes('overflow-auto')) {
      issues.push({ index: match.index, snippet: contextBefore.trim().slice(-80) });
    }
  }
  return issues;
}
