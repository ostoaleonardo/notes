import { Path } from 'react-native-svg'

import { IconSvg } from '@/ui/icons/icon-svg'

export const Folder = (props) => (
    <IconSvg {...props}>
        <Path d='M132,748L132,212L379,212L459,292L828,292L828,748L132,748ZM160,720L800,720L800,320L448,320L368,240L160,240L160,720ZM160,720L160,240L160,240L160,320L160,320L160,720Z' />
    </IconSvg>
)

Folder.source = require('./xml/folder_sharp_wght100.xml')
