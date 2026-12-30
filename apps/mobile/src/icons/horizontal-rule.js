import { Path } from 'react-native-svg'

import { IconSvg } from '@/ui/icons/icon-svg'

export const HorizontalRule = (props) => (
    <IconSvg {...props}>
        <Path d='M212,494L212,466L748,466L748,494L212,494Z' />
    </IconSvg>
)

HorizontalRule.source = require('./xml/horizontal_rule_sharp_wght100.xml')
