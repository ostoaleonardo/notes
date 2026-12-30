import { Path } from 'react-native-svg'

import { IconSvg } from '@/ui/icons/icon-svg'

export const Undo = (props) => (
    <IconSvg {...props}>
        <Path d='M301,708L301,680L593,680Q655,680 698,636.5Q741,593 741,531Q741,469 698,426Q655,383 593,383L266,383L389,506L369,526L212,369L369,212L389,232L266,355L593,355Q666,355 717.5,406.5Q769,458 769,531Q769,604 717.5,656Q666,708 593,708L301,708Z' />
    </IconSvg>
)

Undo.source = require('./xml/undo_sharp_wght100.xml')
