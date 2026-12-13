import { Path } from 'react-native-svg'

import { IconSvg } from '@/ui/icons/icon-svg'

export const FormatStrikethrough = (props) => (
    <IconSvg {...props}>
        <Path d='M132,533L132,505L828,505L828,533L132,533ZM466,427L466,241L253,241L253,212L708,212L708,241L495,241L495,427L466,427ZM466,748L466,611L495,611L495,748L466,748Z' />
    </IconSvg>
)

FormatStrikethrough.source = require('./xml/format_strikethrough_sharp_wght100.xml')
