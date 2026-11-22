import { precacheAndRoute } from 'workbox-precaching';
import { clientsClaim } from 'workbox-core';

// Ensure new service worker activates immediately
self.skipWaiting();
clientsClaim();

// Precache static assets injected by VitePWA
precacheAndRoute(self.__WB_MANIFEST || []);
