const {
    withAndroidColors,
    withAndroidColorsNight,
    withAndroidStyles,
    AndroidConfig
} = require('expo/config-plugins')

const HANDLE_COLOR_NAME = 'textHandleColor'
const HANDLE_COLORS = { day: '#06080a', night: '#f0f2f1' }
const THEME_ITEMS = ['colorControlActivated', 'colorAccent']

const withTextHandleColor = (config) => {
    config = withAndroidColors(config, (modConfig) => {
        modConfig.modResults = AndroidConfig.Colors.assignColorValue(modConfig.modResults, {
            name: HANDLE_COLOR_NAME,
            value: HANDLE_COLORS.day
        })

        return modConfig
    })

    config = withAndroidColorsNight(config, (modConfig) => {
        modConfig.modResults = AndroidConfig.Colors.assignColorValue(modConfig.modResults, {
            name: HANDLE_COLOR_NAME,
            value: HANDLE_COLORS.night
        })

        return modConfig
    })

    return withAndroidStyles(config, (modConfig) => {
        THEME_ITEMS.forEach((name) => {
            modConfig.modResults = AndroidConfig.Styles.assignStylesValue(modConfig.modResults, {
                add: true,
                parent: AndroidConfig.Styles.getAppThemeGroup(),
                name,
                value: `@color/${HANDLE_COLOR_NAME}`
            })
        })

        return modConfig
    })
}

module.exports = withTextHandleColor
