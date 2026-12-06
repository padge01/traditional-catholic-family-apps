import ExpoModulesCore
import Foundation

public class OremusAssetsModule: Module {
  public func definition() -> ModuleDefinition {
    Name("OremusAssets")

    Constants {
      let root = Bundle.main.resourceURL?.absoluteString ?? ""
      return [
        "bundleResourceRoot": root.hasSuffix("/") ? root : "\(root)/"
      ]
    }

    AsyncFunction("readText") { (path: String) -> String? in
      let clean = path.hasPrefix("/") ? String(path.dropFirst()) : path
      guard let url = Bundle.main.resourceURL?.appendingPathComponent(clean) else {
        return nil
      }
      guard FileManager.default.fileExists(atPath: url.path) else {
        return nil
      }
      return try String(contentsOf: url, encoding: .utf8)
    }
  }
}
