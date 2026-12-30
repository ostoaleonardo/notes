import { Path } from 'react-native-svg'

import { IconSvg } from '@/ui/icons/icon-svg'

export const Search = (props) => (
    <IconSvg {...props}>
        <Path d='M778,796L528,546Q498,572 459,586Q420,600 382,600Q290,600 226,536Q162,472 162,380Q162,288 226,224Q290,160 382,160Q474,160 538,224Q602,288 602,380Q602,421 587,460Q572,499 548,526L798,776L778,796ZM382,572Q463,572 518.5,516.5Q574,461 574,380Q574,299 518.5,243.5Q463,188 382,188Q301,188 245.5,243.5Q190,299 190,380Q190,461 245.5,516.5Q301,572 382,572Z' />
    </IconSvg>
)

Search.source = require('./xml/search_sharp_wght100.xml')
