import { useCallback, useMemo } from 'react'
import { useTranslation } from 'react-i18next'

import { SelectOption } from './select-option'

import { useSetting } from '@/shared/hooks/use-setting'
import { getSettingTestId } from '@/features/settings/utils/test-ids'

export const SettingSelectOption = ({
    settingKey,
    translationKey,
    values,
    translateValues = true,
    countLabel = false,
    zeroValue = null
}) => {
    const { t } = useTranslation()
    const [current, setCurrent] = useSetting(settingKey)

    const getValueLabel = useCallback((value) => {
        if (value === zeroValue) return t(`${translationKey}.zero`)
        if (countLabel) return t(`${translationKey}.value`, { count: Number(value) })

        return translateValues ? t(`${translationKey}.${value}`) : String(value)
    }, [translateValues, countLabel, zeroValue, translationKey, t])

    const items = useMemo(() => values.map((value) => ({
        value,
        title: getValueLabel(value)
    })), [values, getValueLabel])

    return (
        <SelectOption
            title={t(`${translationKey}.title`)}
            description={getValueLabel(current)}
            items={items}
            selectedValue={current}
            onSelect={setCurrent}
            testID={getSettingTestId(settingKey)}
        />
    )
}
