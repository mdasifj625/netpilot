const { withAppBuildGradle } = require("expo/config-plugins");

const withAndroidSigning = (config) => {
  return withAppBuildGradle(config, (config) => {
    if (config.modResults.language !== "groovy") {
      return config;
    }

    let buildGradle = config.modResults.contents;

    const releaseSigningConfig = `
        release {
            def hasKeystoreEnv = System.getenv("KEYSTORE_BASE64") != null &&
                System.getenv("KEYSTORE_PASSWORD") != null &&
                System.getenv("KEY_ALIAS") != null &&
                System.getenv("KEY_PASSWORD") != null
            if (hasKeystoreEnv) {
                def keystoreFile = new File(projectDir, "keystore.jks")
                keystoreFile.withOutputStream { it.write(System.getenv("KEYSTORE_BASE64").decodeBase64()) }
                storeFile keystoreFile
                storePassword System.getenv("KEYSTORE_PASSWORD")
                keyAlias System.getenv("KEY_ALIAS")
                keyPassword System.getenv("KEY_PASSWORD")
            } else if ("true".equalsIgnoreCase(System.getenv("CI"))) {
                throw new GradleException("Missing release signing env vars (KEYSTORE_BASE64, KEYSTORE_PASSWORD, KEY_ALIAS, KEY_PASSWORD) in CI.")
            } else {
                storeFile file('debug.keystore')
                storePassword 'android'
                keyAlias 'androiddebugkey'
                keyPassword 'android'
            }
        }`;

    if (!buildGradle.includes("KEYSTORE_BASE64")) {
      if (buildGradle.includes("signingConfigs {")) {
        buildGradle = buildGradle.replace(/signingConfigs\s*\{/, `signingConfigs {${releaseSigningConfig}`);
      } else {
        buildGradle = buildGradle.replace(
          /buildTypes\s*\{/,
          `    signingConfigs {${releaseSigningConfig}\n    }\n\n    buildTypes {`
        );
      }
    }

    // Scope strictly to buildTypes { ... } so we never match signingConfigs { release { ... } }.
    const buildTypesIdx = buildGradle.indexOf("buildTypes {");
    if (buildTypesIdx !== -1) {
      const before = buildGradle.slice(0, buildTypesIdx);
      let after = buildGradle.slice(buildTypesIdx);
      after = after.replace(
        /(release\s*\{[\s\S]*?)signingConfig\s+signingConfigs\.debug/,
        "$1signingConfig signingConfigs.release"
      );
      buildGradle = before + after;
    }

    config.modResults.contents = buildGradle;
    return config;
  });
};

module.exports = withAndroidSigning;
