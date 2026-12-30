import { Path } from 'react-native-svg'

import { IconSvg } from '@/ui/icons/icon-svg'

export const Picture = (props) => (
    <IconSvg {...props}>
        <Path d='M318,654L650,654L548,518L448,642L384,568L318,654ZM172,788L172,172L788,172L788,788L172,788ZM200,760L760,760L760,200L200,200L200,760ZM200,760L200,200L200,200L200,760Z' />
    </IconSvg>
)

Picture.source = require('./xml/image_sharp_wght100.xml')
