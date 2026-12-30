import { Path } from 'react-native-svg'

import { IconSvg } from '@/ui/icons/icon-svg'

export const DataArray = (props) => (
    <IconSvg {...props}>
        <Path d='M622,748L622,720L720,720L720,240L622,240L622,212L748,212L748,748L622,748ZM212,748L212,212L338,212L338,240L240,240L240,720L338,720L338,748L212,748Z' />
    </IconSvg>
)

DataArray.source = require('./xml/data_array_sharp_wght100.xml')
