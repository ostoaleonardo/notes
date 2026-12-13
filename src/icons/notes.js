import { Path } from 'react-native-svg'

import { IconSvg } from '@/ui/icons/icon-svg'

export const Notes = (props) => (
    <IconSvg {...props}>
        <Path d='M172 682L172 654L548 654L548 682L172 682ZM172 494L172 466L788 466L788 494L172 494ZM172 306L172 278L788 278L788 306L172 306Z' />
    </IconSvg>
)

Notes.source = require('./xml/notes_sharp_wght100.xml')
