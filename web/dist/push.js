self.addEventListener('push',event=>{
 event.waitUntil(self.registration.showNotification('Makers & Muse',{body:'Open your account to see a new update.'}))
})
self.addEventListener('notificationclick',event=>{
 event.notification.close()
 event.waitUntil(self.clients.openWindow('/account'))
})
