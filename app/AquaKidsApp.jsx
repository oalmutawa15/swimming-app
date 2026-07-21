'use client';

import { useEffect } from 'react';

// Load order matters: React and ReactDOM (UMD globals the runtime reads),
// then Leaflet (the address-step map), then the dc-runtime which boots the
// app by finding the <x-dc> template we inject below.
const LIBS = [
  '/lib/react.js',
  '/lib/react-dom.js',
  '/lib/leaflet.js',
  '/lib/dc-runtime.js',
];

export default function AquaKidsApp({ markup }) {
  useEffect(() => {
    if (window.__aquaBooted) return;
    window.__aquaBooted = true;

    // Provide the hero image path (also disables the runtime's self-fetch).
    window.__resources = {
      heroImg: '/uploads/COM NMRC Swimming lesson Meta Image 1200 x 630.jpg',
    };

    // Load the libraries strictly in order, then let the runtime mount.
    let i = 0;
    const loadNext = () => {
      if (i >= LIBS.length) return;
      const s = document.createElement('script');
      s.src = LIBS[i++];
      s.async = false;
      s.onload = loadNext;
      document.body.appendChild(s);
    };
    loadNext();
  }, []);

  // The runtime replaces the injected <x-dc> element with its mounted app,
  // so React must not reconcile this subtree after the first paint.
  return (
    <div
      id="aqua-mount"
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: markup }}
    />
  );
}
