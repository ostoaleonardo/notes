import { Path } from 'react-native-svg'

import { IconSvg } from '@/ui/icons/icon-svg'

export const Title = (props) => (
    <IconSvg {...props}>
        <Path d='M466,748L466,241L253,241L253,212L708,212L708,241L495,241L495,748L466,748Z' />
    </IconSvg>
)

Title.source = require('./xml/title_sharp_wght100.xml')
