self.addEventListener('push', function(event) {
    if (event.data) {
        try {
            const data = event.data.json();
            const options = {
                body: data.body,
                icon: data.icon || '/images/gaming_laptop.jpg',
                badge: '/globe.svg',
                vibrate: [100, 50, 100],
                data: {
                    url: data.url || '/'
                }
            };
            event.waitUntil(
                self.registration.showNotification(data.title, options)
            );
        } catch (e) {
            // Fallback si la data no es JSON
            const options = {
                body: event.data.text(),
                icon: '/images/gaming_laptop.jpg',
                badge: '/globe.svg',
                data: {
                    url: '/'
                }
            };
            event.waitUntil(
                self.registration.showNotification('¡Alerta de CholloHunter! 📉', options)
            );
        }
    }
});

self.addEventListener('notificationclick', function(event) {
    event.notification.close();
    event.waitUntil(
        clients.matchAll({ type: 'window' }).then(function(clientList) {
            const targetUrl = event.notification.data.url;
            for (let i = 0; i < clientList.length; i++) {
                const client = clientList[i];
                if (client.url === targetUrl && 'focus' in client) {
                    return client.focus();
                }
            }
            if (clients.openWindow) {
                return clients.openWindow(targetUrl);
            }
        })
    );
});
