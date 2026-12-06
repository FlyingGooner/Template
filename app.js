// Template app: shows the version and registers the service worker. No data, no network.
const CONFIG = { prefix: 'tp' }; // localStorage-prefix och cacheprefix i en riktig app
document.getElementById('version').textContent = 'v' + self.APP_VERSION;
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register(window.trustedTypes ? trustedTypes.createPolicy('sw', { createScriptURL: (u) => (u === 'sw.js' ? u : '') }).createScriptURL('sw.js') : 'sw.js', { updateViaCache: 'none' }).catch(() => { /* page still works */ });
}
