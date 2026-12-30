import { Path } from 'react-native-svg'

import { ARROW_FORWARD_ICON_PATH } from '@notes/shared/constants/icon-paths'

import { IconSvg } from '@/ui/icons/icon-svg'

export const ArrowForward = (props) => (
    <IconSvg {...props}>
        <Path d={ARROW_FORWARD_ICON_PATH} />
    </IconSvg>
)

ArrowForward.source = require('./xml/arrow_forward_sharp_wght100.xml')
