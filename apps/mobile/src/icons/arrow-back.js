import { Path } from 'react-native-svg'

import { ARROW_BACK_ICON_PATH } from '@notes/shared/constants/icon-paths'

import { IconSvg } from '@/ui/icons/icon-svg'

export const ArrowBack = (props) => (
    <IconSvg {...props}>
        <Path d={ARROW_BACK_ICON_PATH} />
    </IconSvg>
)

ArrowBack.source = require('./xml/arrow_back_sharp_wght100.xml')
