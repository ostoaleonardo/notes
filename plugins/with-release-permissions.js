const { withAndroidManifest } = require('expo/config-plugins')

const BLOCKED_PERMISSIONS = ['android.permission.SYSTEM_ALERT_WINDOW']

const withReleasePermissions = (config) => withAndroidManifest(config, (modConfig) => {
    const manifest = modConfig.modResults.manifest

    manifest['uses-permission'] = (manifest['uses-permission'] || []).filter(
        (permission) => !BLOCKED_PERMISSIONS.includes(permission.$['android:name'])
    )

    return modConfig
})

module.exports = withReleasePermissions
