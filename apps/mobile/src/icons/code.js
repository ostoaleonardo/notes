import { Path } from 'react-native-svg'

import { IconSvg } from '@/ui/icons/icon-svg'

export const Code = (props) => (
    <IconSvg {...props}>
        <Path d='M320,684L116,480L320,276L340,296L156,480L340,664L320,684ZM640,684L620,664L804,480L620,296L640,276L844,480L640,684Z' />
    </IconSvg>
)

Code.source = require('./xml/code_sharp_wght100.xml')
