package com.superhero.netpilot.speed

import com.facebook.react.BaseReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.module.model.ReactModuleInfo
import com.facebook.react.module.model.ReactModuleInfoProvider

class NetworkSpeedPackage : BaseReactPackage() {
    override fun getModule(
        name: String,
        reactContext: ReactApplicationContext,
    ): NativeModule? =
        if (name == NetworkSpeedModule.NAME) {
            NetworkSpeedModule(reactContext)
        } else {
            null
        }

    override fun getReactModuleInfoProvider(): ReactModuleInfoProvider =
        ReactModuleInfoProvider {
            mapOf(
                NetworkSpeedModule.NAME to
                    ReactModuleInfo(
                        NetworkSpeedModule.NAME,
                        NetworkSpeedModule::class.java.name,
                        false,
                        false,
                        true,
                        false,
                        true,
                    ),
            )
        }
}
