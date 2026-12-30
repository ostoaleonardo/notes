import { Path } from 'react-native-svg'

import { IconSvg } from '@/ui/icons/icon-svg'

export const SortByAlpha = (props) => (
    <IconSvg {...props}>
        <Path d='M112,658L260,302L288,302L434,658L400,658L364,564L182,564L142,658L112,658ZM192,538L352,538L274,344L270,344L192,538ZM570,658L570,632L780,328L578,328L578,302L816,302L816,328L606,632L818,632L818,658L570,658ZM384,190L480,94L576,190L384,190ZM480,866L384,770L576,770L480,866Z' />
    </IconSvg>
)

SortByAlpha.source = require('./xml/sort_by_alpha_sharp_wght100.xml')
