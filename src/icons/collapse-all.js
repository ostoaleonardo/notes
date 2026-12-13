import { Path } from 'react-native-svg'

import { IconSvg } from '@/ui/icons/icon-svg'

export const CollapseAll = (props) => (
    <IconSvg {...props}>
        <Path d='M296,844L276,824L480,620L684,824L664,844L480,660L296,844ZM480,340L276,136L296,116L480,300L664,116L684,136L480,340Z' />
    </IconSvg>
)

CollapseAll.source = require('./xml/collapse_all_sharp_wght100.xml')
