// Inside the iOS app only: load the native bridge (Pro purchase). In a browser nothing native loads.
if (window.Capacitor?.isNativePlatform?.()) import('./native.js').catch(() => {});
