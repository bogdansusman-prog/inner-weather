// Service worker pentru notificarile push (Firebase Cloud Messaging).
// Ruleaza separat de aplicatie, chiar si cand tab-ul e inchis.

// a venit o notificare de la server: o aratam
self.addEventListener('push', (event) => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch {
    payload = {};
  }
  const notification = payload.notification || {};
  const data = payload.data || {};
  const title = notification.title || 'Inner Weather';

  event.waitUntil(
    self.registration.showNotification(title, {
      body: notification.body || '',
      icon: '/icon-192.png', // PNG: unele browsere nu arata SVG in notificari
      badge: '/icon-192.png',
      tag: data.alertId || data.type || 'inner-weather', // aceeasi alerta nu apare de doua ori
      data,
    }),
  );
});

// click pe notificare: aducem aplicatia in fata (sau o deschidem)
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windows) => {
      const open = windows.find((w) => new URL(w.url).origin === self.location.origin);
      return open ? open.focus() : self.clients.openWindow('/');
    }),
  );
});