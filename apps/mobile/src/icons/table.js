import { Path } from 'react-native-svg'

import { IconSvg } from '@/ui/icons/icon-svg'

export const Table = (props) => (
    <IconSvg {...props}>
        <Path d='M172,788L172,172L788,172L788,788L172,788ZM466,569L200,569L200,760L466,760L466,569ZM494,569L494,760L760,760L760,569L494,569ZM466,541L466,348L200,348L200,541L466,541ZM494,541L760,541L760,348L494,348L494,541ZM200,320L760,320L760,200L200,200L200,320Z' />
    </IconSvg>
)

Table.source = require('./xml/table_sharp_wght100.xml')
