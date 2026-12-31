// Shows a notification when the server signals that something is new
self.addEventListener("push", e => e.waitUntil(self.registration.showNotification("RATRATON", {
  body: "You have a new message or alert.", icon: "/ratraton.PNG", tag: "ratraton", renotify: true
})));
self.addEventListener("notificationclick", e => {
  e.notification.close();
  e.waitUntil(clients.matchAll({ type: "window", includeUncontrolled: true }).then(open => open.length ? open[0].focus() : clients.openWindow("/")));
});
