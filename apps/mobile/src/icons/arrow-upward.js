import { Path } from 'react-native-svg'

import { IconSvg } from '@/ui/icons/icon-svg'

export const ArrowUpward = (props) => (
    <IconSvg {...props}>
        <Path d='M466,748L466,266L232,500L212,480L480,212L748,480L728,500L494,266L494,748L466,748Z' />
    </IconSvg>
)

ArrowUpward.source = require('./xml/arrow_upward_sharp_wght100.xml')
