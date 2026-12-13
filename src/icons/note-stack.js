import { Path } from 'react-native-svg'

import { IconSvg } from '@/ui/icons/icon-svg'

export const NoteStack = (props) => (
    <IconSvg {...props}>
        <Path d='M332,828L332,332L828,332L828,658L658,828L332,828ZM360,800L640,800L640,640L800,640L800,360L360,360L360,800ZM209,697L123,209L611,123L630,232L602,232L588,155L155,232L232,665L232,693L209,697ZM580,580L580,580L580,580L580,580L580,580Z' />
    </IconSvg>
)

NoteStack.source = require('./xml/note_stack_sharp_wght100.xml')
