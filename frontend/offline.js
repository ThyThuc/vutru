if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    const workerUrl = new URL('./sw.js', location.href).href;
    const scriptUrl = window.trustedTypes
      ? window.trustedTypes.createPolicy('sw-url', {
        createScriptURL(value) {
          if (value !== workerUrl) throw new TypeError('Invalid worker URL');
          return value;
        },
      }).createScriptURL(workerUrl)
      : workerUrl;
    navigator.serviceWorker.register(scriptUrl).catch(() => {
      // The game still runs normally when offline caching is unavailable.
    });
  }, { once: true });
}
