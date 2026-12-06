package org.traditionalcatholicfamilyapps.oremus.assets

import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.FileNotFoundException

class OremusAssetsModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("OremusAssets")

    AsyncFunction("readText") { path: String ->
      val clean = path.trimStart('/')
      val assets = appContext.reactContext?.assets
        ?: throw IllegalStateException("Android context unavailable")
      try {
        assets.open(clean).bufferedReader().use { it.readText() }
      } catch (_: FileNotFoundException) {
        null
      }
    }
  }
}
