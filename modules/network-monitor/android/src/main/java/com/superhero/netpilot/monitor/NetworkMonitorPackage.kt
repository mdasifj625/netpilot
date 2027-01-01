package com.superhero.netpilot.monitor

import com.facebook.react.BaseReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.module.model.ReactModuleInfo
import com.facebook.react.module.model.ReactModuleInfoProvider

class NetworkMonitorPackage : BaseReactPackage() {
    override fun getModule(
        name: String,
        reactContext: ReactApplicationContext,
    ): NativeModule? =
        if (name == NetworkMonitorModule.NAME) {
            NetworkMonitorModule(reactContext)
        } else {
            null
        }

    override fun getReactModuleInfoProvider(): ReactModuleInfoProvider =
        ReactModuleInfoProvider {
            mapOf(
                NetworkMonitorModule.NAME to
                    ReactModuleInfo(
                        NetworkMonitorModule.NAME,
                        NetworkMonitorModule::class.java.name,
                        false,
                        false,
                        true,
                        false,
                        true,
                    ),
            )
        }
}
