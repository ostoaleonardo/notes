import { Path } from 'react-native-svg'

import { IconSvg } from '@/ui/icons/icon-svg'

export const ArrowDownward = (props) => (
    <IconSvg {...props}>
        <Path d='M466,212L466,694L232,460L212,480L480,748L748,480L728,460L494,694L494,212L466,212Z' />
    </IconSvg>
)

ArrowDownward.source = require('./xml/arrow_downward_sharp_wght100.xml')
