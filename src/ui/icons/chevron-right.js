import { Path } from 'react-native-svg'

import { IconSvg } from '@/ui/icons/icon-svg'

export const ChevronRight = (props) => (
    <IconSvg {...props}>
        <Path d='M540-480 356-664l20-20 204 204-204 204-20-20 184-184Z' />
    </IconSvg>
)

ChevronRight.source = require('./xml/chevron_right_sharp_wght100.xml')
