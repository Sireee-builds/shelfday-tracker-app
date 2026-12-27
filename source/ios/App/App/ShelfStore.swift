import UIKit
import Capacitor

class ShelfController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(ShelfStore())
    }
}

@objc(ShelfStore)
public class ShelfStore: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "ShelfStore"
    public let jsName = "ShelfStore"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "read", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "save", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "prepareShare", returnType: CAPPluginReturnPromise)
    ]

    private func fileURL() throws -> URL {
        let fm = FileManager.default
        let root = try fm.url(for: .applicationSupportDirectory, in: .userDomainMask, appropriateFor: nil, create: true)
        var dir = root.appendingPathComponent("Shelfday", isDirectory: true)
        try fm.createDirectory(at: dir, withIntermediateDirectories: true)
        var values = URLResourceValues()
        values.isExcludedFromBackup = true
        try dir.setResourceValues(values)
        return dir.appendingPathComponent("products.json")
    }

    @objc func read(_ call: CAPPluginCall) {
        do {
            let url = try fileURL()
            let data = FileManager.default.fileExists(atPath: url.path) ? try String(contentsOf: url, encoding: .utf8) : ""
            call.resolve(["result": data])
        } catch {
            call.reject("Could not read products.")
        }
    }

    @objc func save(_ call: CAPPluginCall) {
        guard let value = call.getString("value"), value.utf16.count <= 8000000 else {
            call.reject("Invalid shelf data.")
            return
        }
        do {
            try Data(value.utf8).write(to: fileURL(), options: [.atomic, .completeFileProtection])
            call.resolve(["result": ""])
        } catch {
            call.reject("Could not save your changes.")
        }
    }

    @objc func prepareShare(_ call: CAPPluginCall) {
        guard let name = call.getString("name"),
              name.range(of: "^Shelfday-(report-[0-9-]+[.]pdf|backup-[0-9-]+[.]json)$", options: .regularExpression) != nil,
              let source = call.getString("data"),
              let bytes = name.hasSuffix(".pdf") ? Data(base64Encoded: source) : source.data(using: .utf8)
        else { call.reject("Invalid share file."); return }
        do {
            let folder = try FileManager.default.url(for: .cachesDirectory, in: .userDomainMask, appropriateFor: nil, create: true)
            let destination = folder.appendingPathComponent(name)
            try bytes.write(to: destination, options: [.atomic, .completeFileProtection])
            call.resolve(["result": destination.absoluteString])
        } catch { call.reject("Could not prepare the file.") }
    }
}
