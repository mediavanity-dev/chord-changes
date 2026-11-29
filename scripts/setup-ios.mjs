// One-time edits to the Capacitor iOS template that patch-capacitor-ios.cjs does not cover. Safe to run again.
//  - the audio session plays through the ring/silent switch ("Hear it" is the point of a music app)
//    and mixes with other apps' audio rather than stopping it
//  - the web view's controller: registers AppPlugin (Pro purchase), no zoom, only vertical scrolling,
//    background matched to the page
// iPhone and iPad, all orientations (the template's defaults) are kept.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const app = join(dirname(fileURLToPath(import.meta.url)), '..', 'ios', 'App', 'App');
const edit = (file, fn) => {
  const p = join(app, file);
  const before = readFileSync(p, 'utf8');
  const after = fn(before);
  if (after !== before) writeFileSync(p, after);
};
const must = (text, needle, what) => { if (!text.includes(needle)) throw new Error(`${what}: expected to find ${needle}`); };

edit('AppDelegate.swift', (s) => {
  if (s.includes('AVAudioSession')) return s;
  must(s, 'import Capacitor\n', 'AppDelegate.swift');
  must(s, '        // Override point for customization after application launch.\n', 'AppDelegate.swift');
  return s
    .replace('import Capacitor\n', 'import Capacitor\nimport AVFoundation\n')
    .replace('        // Override point for customization after application launch.\n',
      '        // Play chords even with the ring/silent switch on, alongside any music already playing.\n' +
      '        try? AVAudioSession.sharedInstance().setCategory(.playback, mode: .default, options: [.mixWithOthers])\n');
});

edit('SceneDelegate.swift', (s) => {
  if (s.includes('AppViewController') && !s.includes('registerPluginInstance')) {
    return s.replace('    override func capacitorDidLoad() {\n', '    override func capacitorDidLoad() {\n        bridge?.registerPluginInstance(AppPlugin())\n');
  }
  if (s.includes('AppViewController')) return s;
  must(s, 'window?.rootViewController = CAPBridgeViewController()', 'SceneDelegate.swift');
  return s.replace('window?.rootViewController = CAPBridgeViewController()', 'window?.rootViewController = AppViewController()') + `
// The web view's controller: turns off zoom and matches the page's background (light or dark)
// so nothing flashes while it loads.
class AppViewController: CAPBridgeViewController {
    private static let pageBackground = UIColor { traits in
        traits.userInterfaceStyle == .dark
            ? UIColor(red: 22 / 255, green: 21 / 255, blue: 19 / 255, alpha: 1)     // #161513
            : UIColor(red: 247 / 255, green: 245 / 255, blue: 240 / 255, alpha: 1)  // #F7F5F0
    }

    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(AppPlugin())
        view.backgroundColor = AppViewController.pageBackground
        webView?.isOpaque = false
        webView?.backgroundColor = AppViewController.pageBackground
        webView?.scrollView.backgroundColor = AppViewController.pageBackground
        webView?.scrollView.minimumZoomScale = 1
        webView?.scrollView.maximumZoomScale = 1
        webView?.scrollView.bouncesZoom = false
        webView?.scrollView.alwaysBounceHorizontal = false
    }
}
`;
});
console.log('iOS project set up: audio session, AppViewController with AppPlugin');
