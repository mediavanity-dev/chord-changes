// Chord Changes' own Capacitor plugin: the one-time Pro purchase (StoreKit 2). JS side: src/native.js.
// Registered in AppViewController (SceneDelegate.swift).


import UIKit
import StoreKit
import Capacitor

@objc(AppPlugin)
public class AppPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "AppPlugin"
    public let jsName = "ChordChanges"   // registerPlugin("ChordChanges") in native.js
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "proStatus", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "buyPro", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "restorePro", returnType: CAPPluginReturnPromise),
    ]

    static let proProduct = "com.mediavanity.chordchanges.pro"   // must match App Store Connect exactly
    private static var cachedProduct: Product?
    // Why the last lookup found nothing, sent with "unavailable" so a failure can be
    // told apart on a tester's phone: not found, timed out, or StoreKit's own error.
    private static var lookupProblem = ""
    private var purchaseUpdates: Task<Void, Never>?

    override public func load() {
        // Purchases completed outside the app's own flow (Ask to Buy approved later,
        // a refund, Family Sharing changes): finish them and tell the page.
        purchaseUpdates = Task.detached { [weak self] in
            for await result in Transaction.updates {
                if case .verified(let transaction) = result { await transaction.finish() }
                await self?.announcePro()
            }
        }
    }

    // StoreKit can take minutes (or never answer) when products can't load: no
    // network, the in-app purchase not set up, the Paid Apps agreement not Active.
    // So the lookup gives up after `timeout` seconds. (Not withTaskGroup: it waits
    // for the hung child.)
    private static func proProductLookup(timeout: Double = 15) async -> Product? {
        if let p = cachedProduct { return p }
        let product: Product? = await withCheckedContinuation { cont in
            let once = Once()
            Task {
                do {
                    let found = try await Product.products(for: [proProduct])
                    once.run {
                        lookupProblem = found.isEmpty ? "the App Store returned no product" : ""
                        cont.resume(returning: found.first)
                    }
                } catch {
                    once.run {
                        lookupProblem = "StoreKit: \(error.localizedDescription)"
                        cont.resume(returning: nil)
                    }
                }
            }
            Task {
                try? await Task.sleep(nanoseconds: UInt64(timeout * 1_000_000_000))
                once.run {
                    lookupProblem = "no answer from the App Store in \(Int(timeout)) seconds"
                    cont.resume(returning: nil)
                }
            }
        }
        if let p = product { cachedProduct = p }
        return product
    }

    private static func ownsPro() async -> Bool {
        for await result in Transaction.currentEntitlements {
            if case .verified(let t) = result, t.productID == proProduct, t.revocationDate == nil { return true }
        }
        return false
    }

    private func announcePro() async {
        let pro = await AppPlugin.ownsPro()
        DispatchQueue.main.async { self.notifyListeners("proChanged", data: ["pro": pro]) }
    }

    // { pro, price? }: owned (works offline), and the local price when reachable.
    @objc func proStatus(_ call: CAPPluginCall) {
        Task {
            var out: [String: Any] = ["pro": await AppPlugin.ownsPro()]
            if let product = await AppPlugin.proProductLookup() { out["price"] = product.displayPrice }
            call.resolve(out)
        }
    }

    // { pro, cancelled?, pending?, error?, detail? }
    @objc func buyPro(_ call: CAPPluginCall) {
        Task {
            do {
                guard let product = await AppPlugin.proProductLookup() else {
                    call.resolve(["pro": false, "error": "unavailable", "detail": AppPlugin.lookupProblem])
                    return
                }
                // Found: the page can say "Opening the purchase sheet…".
                DispatchQueue.main.async { self.notifyListeners("proStep", data: ["step": "found"]) }
                switch try await purchase(product) {
                case .success(let verification):
                    if case .verified(let transaction) = verification {
                        await transaction.finish()
                        call.resolve(["pro": true])
                    } else {
                        call.resolve(["pro": false, "error": "unverified"])
                    }
                case .pending:
                    call.resolve(["pro": false, "pending": true])   // Ask to Buy
                case .userCancelled:
                    call.resolve(["pro": false, "cancelled": true])
                @unknown default:
                    call.resolve(["pro": false])
                }
            } catch {
                call.resolve(["pro": false, "error": error.localizedDescription])
            }
        }
    }

    // A scene-based app must name the window scene for the purchase sheet (iOS 17+);
    // without it the sheet may never appear.
    private func purchase(_ product: Product) async throws -> Product.PurchaseResult {
        if #available(iOS 17.0, *) {
            let scene: UIScene? = await MainActor.run {
                self.bridge?.viewController?.view.window?.windowScene
                    ?? UIApplication.shared.connectedScenes.first { $0.activationState == .foregroundActive }
            }
            if let scene = scene { return try await product.purchase(confirmIn: scene) }
        }
        return try await product.purchase()
    }

    // Restore Purchases (Apple requires the button): sync, then re-check.
    @objc func restorePro(_ call: CAPPluginCall) {
        Task {
            var failed: String? = nil
            do { try await AppStore.sync() } catch { failed = error.localizedDescription }
            var out: [String: Any] = ["pro": await AppPlugin.ownsPro()]
            if let failed = failed { out["error"] = failed }
            call.resolve(out)
        }
    }
}

// Runs its closure the first time only (for a continuation two tasks race to resume).
final class Once {
    private let lock = NSLock()
    private var done = false
    func run(_ body: () -> Void) {
        lock.lock()
        defer { lock.unlock() }
        if done { return }
        done = true
        body()
    }
}
