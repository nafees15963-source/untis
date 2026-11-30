// Setzt App-Name, Icon und Manifest dynamisch aus den Admin-Einstellungen,
// damit "Zum Home-Bildschirm" den richtigen Namen und das eigene Logo verwendet.
export function applyBranding(settings) {
  if (!settings) return;
  const name = settings.app_name || 'Stundenplan';
  document.title = name;
  const t = document.querySelector('meta[name="apple-mobile-web-app-title"]');
  if (t) t.setAttribute('content', name);
  const icon = settings.logo || '/icon-192.png';
  document.getElementById('apple-icon')?.setAttribute('href', icon);
  document.getElementById('fav-icon')?.setAttribute('href', icon);
  try {
    const manifest = {
      name,
      short_name: name,
      start_url: window.location.origin + '/',
      scope: window.location.origin + '/',
      display: 'standalone',
      background_color: '#f3f4f6',
      theme_color: '#f3f4f6',
      icons: settings.logo
        ? [{ src: settings.logo, sizes: '512x512', type: 'image/png', purpose: 'any' }]
        : [
            { src: window.location.origin + '/icon-192.png', sizes: '192x192', type: 'image/png' },
            { src: window.location.origin + '/icon-512.png', sizes: '512x512', type: 'image/png' },
          ],
    };
    const url = URL.createObjectURL(new Blob([JSON.stringify(manifest)], { type: 'application/manifest+json' }));
    document.getElementById('manifest-link')?.setAttribute('href', url);
  } catch {
    /* ignorieren */
  }
}
