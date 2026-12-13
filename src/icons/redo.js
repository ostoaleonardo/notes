import { Path } from 'react-native-svg'

import { IconSvg } from '@/ui/icons/icon-svg'

export const Redo = (props) => (
    <IconSvg {...props}>
        <Path d='M367,708Q294,708 242.5,656Q191,604 191,531Q191,458 242.5,406.5Q294,355 367,355L694,355L571,232L591,212L748,369L591,526L571,506L694,383L367,383Q305,383 262,426Q219,469 219,531Q219,593 262,636.5Q305,680 367,680L659,680L659,708L367,708Z' />
    </IconSvg>
)

Redo.source = require('./xml/redo_sharp_wght100.xml')
