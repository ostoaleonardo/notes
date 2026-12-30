import { Path } from 'react-native-svg'

import { IconSvg } from '@/ui/icons/icon-svg'

export const ExpandAll = (props) => (
    <IconSvg {...props}>
        <Path d='M480,844L276,640L296,620L480,802L664,620L684,640L480,844ZM296,340L276,320L480,116L684,320L664,340L480,158L296,340Z' />
    </IconSvg>
)

ExpandAll.source = require('./xml/expand_all_sharp_wght100.xml')
