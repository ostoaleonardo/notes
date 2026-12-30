const fs = require('fs')
const path = require('path')
const { withAndroidManifest, withDangerousMod } = require('expo/config-plugins')

const RULES_DIR = path.join(__dirname, 'backup-rules')
const XML_DIRECTORY = 'app/src/main/res/xml'
const DATA_EXTRACTION_RULES = 'data_extraction_rules'
const BACKUP_RULES = 'backup_rules'

const withBackupRuleFiles = (config) => withDangerousMod(config, [
    'android',
    (modConfig) => {
        const directory = path.join(modConfig.modRequest.platformProjectRoot, XML_DIRECTORY)

        fs.mkdirSync(directory, { recursive: true })
        fs.readdirSync(RULES_DIR).forEach((file) => {
            fs.copyFileSync(path.join(RULES_DIR, file), path.join(directory, file))
        })

        return modConfig
    }
])

const withBackupRulesManifest = (config) => withAndroidManifest(config, (modConfig) => {
    const application = modConfig.modResults.manifest.application[0]

    application.$['android:dataExtractionRules'] = `@xml/${DATA_EXTRACTION_RULES}`
    application.$['android:fullBackupContent'] = `@xml/${BACKUP_RULES}`

    return modConfig
})

const withBackupRules = (config) => withBackupRulesManifest(withBackupRuleFiles(config))

module.exports = withBackupRules
