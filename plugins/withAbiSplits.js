const { withAppBuildGradle, withGradleProperties } = require("@expo/config-plugins");

const RELEASE_ABIS = ["armeabi-v7a", "arm64-v8a"];

/**
 * Configures Android ABI splits for release APKs (arm64-v8a, armeabi-v7a, and universal only)
 * and restricts Gradle's default reactNativeArchitectures so x86/x86_64 are never compiled unnecessarily.
 */
const withAbiSplits = (config) => {
  config = withGradleProperties(config, (config) => {
    const existing = config.modResults.find((item) => item.type === "property" && item.key === "reactNativeArchitectures");
    if (existing) {
      existing.value = RELEASE_ABIS.join(",");
    } else {
      config.modResults.push({
        type: "property",
        key: "reactNativeArchitectures",
        value: RELEASE_ABIS.join(","),
      });
    }
    return config;
  });

  return withAppBuildGradle(config, (config) => {
    if (config.modResults.language === "groovy") {
      const splitConfig = `
    splits {
        abi {
            reset()
            enable true
            universalApk true
            include "armeabi-v7a", "arm64-v8a"
        }
    }`;

      if (!config.modResults.contents.includes("splits {")) {
        config.modResults.contents = config.modResults.contents.replace(/android\s*\{/, `android {${splitConfig}`);
      }
    }
    return config;
  });
};

module.exports = withAbiSplits;
