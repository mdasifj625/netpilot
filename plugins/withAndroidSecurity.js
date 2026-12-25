const { withAndroidManifest } = require("@expo/config-plugins");

/**
 * Hardens AndroidManifest.xml security defaults:
 * - Disables cloud/ADB backups of local SQLite history and MMKV settings.
 * - Disables cleartext (plaintext HTTP) traffic globally.
 */
const withAndroidSecurity = (config) => {
  return withAndroidManifest(config, (config) => {
    const manifest = config.modResults;
    const app = manifest.manifest.application?.[0];
    if (!app) return config;

    app.$ = app.$ || {};
    app.$["android:allowBackup"] = "false";
    app.$["android:fullBackupContent"] = "false";
    app.$["android:usesCleartextTraffic"] = "false";

    return config;
  });
};

module.exports = withAndroidSecurity;
