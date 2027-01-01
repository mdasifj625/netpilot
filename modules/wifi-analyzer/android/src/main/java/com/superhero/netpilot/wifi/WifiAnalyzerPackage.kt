package com.superhero.netpilot.wifi

import com.facebook.react.BaseReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.module.model.ReactModuleInfo
import com.facebook.react.module.model.ReactModuleInfoProvider

class WifiAnalyzerPackage : BaseReactPackage() {
    override fun getModule(
        name: String,
        reactContext: ReactApplicationContext,
    ): NativeModule? =
        if (name == WifiAnalyzerModule.NAME) {
            WifiAnalyzerModule(reactContext)
        } else {
            null
        }

    override fun getReactModuleInfoProvider(): ReactModuleInfoProvider =
        ReactModuleInfoProvider {
            mapOf(
                WifiAnalyzerModule.NAME to
                    ReactModuleInfo(
                        WifiAnalyzerModule.NAME,
                        WifiAnalyzerModule::class.java.name,
                        false,
                        false,
                        true,
                        false,
                        true,
                    ),
            )
        }
}
