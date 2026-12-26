import { precacheAndRoute, cleanupOutdatedCaches, matchPrecache } from 'workbox-precaching';
import { clientsClaim } from 'workbox-core';
import { NavigationRoute, registerRoute } from 'workbox-routing';
import { NetworkFirst } from 'workbox-strategies';

// Ensure new service worker activates immediately and clears stale precaches
self.skipWaiting();
clientsClaim();
cleanupOutdatedCaches();

// Always prefer fresh HTML shell on page navigation so deployments take effect immediately
const navigationStrategy = new NetworkFirst({
  cacheName: 'voluntech-pages',
  networkTimeoutSeconds: 4,
});

registerRoute(
  new NavigationRoute(async (params) => {
    try {
      const response = await navigationStrategy.handle(params);
      if (response) return response;
    } catch {
      // Fall back to precached shell when offline
    }
    return (await matchPrecache('/index.html')) || Response.error();
  })
);

// Precache static assets injected by VitePWA
precacheAndRoute(self.__WB_MANIFEST || []);
