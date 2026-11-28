import { Path } from 'react-native-svg'

import { IconSvg } from '@/ui/icons/icon-svg'

export const History = (props) => (
    <IconSvg {...props}>
        <Path d='M478-172q-117 0-204-76T173-440h28q17 103 94.5 171.5T478-200q117 0 198.5-81.5T758-480q0-117-81.5-198.5T478-760q-60 0-113 24.5T270-668h96v28H222v-144h28v96q45-47 104-73.5T478-788q64 0 120 24t98 66q42 42 66 98t24 120q0 64-24 120t-66 98q-42 42-98 66t-120 24Zm133-158L467-474v-206h28v194l136 136-20 20Z' />
    </IconSvg>
)

History.source = require('./xml/history_sharp_wght100.xml')
