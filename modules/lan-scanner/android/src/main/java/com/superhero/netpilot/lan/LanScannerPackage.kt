package com.superhero.netpilot.lan

import com.facebook.react.BaseReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.module.model.ReactModuleInfo
import com.facebook.react.module.model.ReactModuleInfoProvider

class LanScannerPackage : BaseReactPackage() {
    override fun getModule(
        name: String,
        reactContext: ReactApplicationContext,
    ): NativeModule? =
        if (name == LanScannerModule.NAME) {
            LanScannerModule(reactContext)
        } else {
            null
        }

    override fun getReactModuleInfoProvider(): ReactModuleInfoProvider =
        ReactModuleInfoProvider {
            mapOf(
                LanScannerModule.NAME to
                    ReactModuleInfo(
                        LanScannerModule.NAME,
                        LanScannerModule::class.java.name,
                        false,
                        false,
                        true,
                        false,
                        true,
                    ),
            )
        }
}
