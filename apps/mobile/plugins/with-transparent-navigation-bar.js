const { withAndroidStyles, AndroidConfig } = require('expo/config-plugins')

const ITEM_NAME = 'android:enforceNavigationBarContrast'

const withTransparentNavigationBar = (config) => withAndroidStyles(config, (modConfig) => {
    modConfig.modResults = AndroidConfig.Styles.assignStylesValue(modConfig.modResults, {
        add: true,
        parent: AndroidConfig.Styles.getAppThemeGroup(),
        name: ITEM_NAME,
        value: 'false'
    })

    return modConfig
})

module.exports = withTransparentNavigationBar
