import { Path } from 'react-native-svg'

import { IconSvg } from '@/ui/icons/icon-svg'

export const DataObject = (props) => (
    <IconSvg {...props}>
        <Path
            transform='translate(0 -960)'
            d='M587,748L587,720L720,720L720,487L800,487L800,473L720,473L720,240L587,240L587,212L748,212L748,451L828,451L828,509L748,509L748,748L587,748ZM212,748L212,509L132,509L132,451L212,451L212,212L373,212L373,240L240,240L240,473L160,473L160,487L240,487L240,720L373,720L373,748L212,748Z'
        />
    </IconSvg>
)

DataObject.source = require('./xml/data_object_sharp_wght100.xml')
