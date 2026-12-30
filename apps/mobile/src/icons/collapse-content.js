import { Path } from 'react-native-svg'

import { IconSvg } from '@/ui/icons/icon-svg'

export const CollapseContent = (props) => (
    <IconSvg {...props}>
        <Path d='M440,520L440,708L412,708L412,548L252,548L252,520L440,520ZM548,252L548,412L708,412L708,440L520,440L520,252L548,252Z' />
    </IconSvg>
)

CollapseContent.source = require('./xml/collapse_content_sharp_wght100.xml')
