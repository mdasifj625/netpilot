const fs = require("fs");
const path = require("path");
const { withAppBuildGradle, withDangerousMod } = require("@expo/config-plugins");

const DEBUG_APP_NAME = "NetPilot Dev";
const DEBUG_ID_SUFFIX = ".dev";
const DEBUG_VERSION_SUFFIX = "-dev";

/**
 * Configures Android debug builds to install side-by-side with production:
 * - applicationId: com.superhero.netpilot.dev
 * - versionName: <version>-dev
 * - app_name: "NetPilot Dev" (via src/debug/res/values/strings.xml overlay)
 */
const withAndroidDebugVariant = (config) => {
  config = withAppBuildGradle(config, (config) => {
    if (config.modResults.language !== "groovy") {
      return config;
    }

    let contents = config.modResults.contents;
    if (!contents.includes(`applicationIdSuffix "${DEBUG_ID_SUFFIX}"`)) {
      contents = contents.replace(
        /(buildTypes\s*\{[\s\S]*?debug\s*\{)/,
        `$1\n            applicationIdSuffix "${DEBUG_ID_SUFFIX}"\n            versionNameSuffix "${DEBUG_VERSION_SUFFIX}"`
      );
      config.modResults.contents = contents;
    }
    return config;
  });

  config = withDangerousMod(config, [
    "android",
    async (config) => {
      const debugValuesDir = path.join(config.modRequest.platformProjectRoot, "app", "src", "debug", "res", "values");
      fs.mkdirSync(debugValuesDir, { recursive: true });
      const stringsXml = `<resources>\n  <string name="app_name">${DEBUG_APP_NAME}</string>\n</resources>\n`;
      fs.writeFileSync(path.join(debugValuesDir, "strings.xml"), stringsXml, "utf8");
      return config;
    },
  ]);

  return config;
};

module.exports = withAndroidDebugVariant;
