package com.superhero.netpilot.sensors

import com.facebook.react.BaseReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.module.model.ReactModuleInfo
import com.facebook.react.module.model.ReactModuleInfoProvider

class SensorLabPackage : BaseReactPackage() {
    override fun getModule(
        name: String,
        reactContext: ReactApplicationContext,
    ): NativeModule? =
        if (name == SensorLabModule.NAME) {
            SensorLabModule(reactContext)
        } else {
            null
        }

    override fun getReactModuleInfoProvider(): ReactModuleInfoProvider =
        ReactModuleInfoProvider {
            mapOf(
                SensorLabModule.NAME to
                    ReactModuleInfo(
                        SensorLabModule.NAME,
                        SensorLabModule::class.java.name,
                        false,
                        false,
                        true,
                        false,
                        true,
                    ),
            )
        }
}
