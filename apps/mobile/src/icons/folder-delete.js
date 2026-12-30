import { Path } from 'react-native-svg'

import { IconSvg } from '@/ui/icons/icon-svg'

export const FolderDelete = (props) => (
    <IconSvg {...props}>
        <Path d='M132,748L132,212L379,212L459,292L828,292L828,748L132,748ZM160,720L800,720L800,320L447.82,320L368,240L160,240L160,720ZM160,720L160,240L160,240L160,320L160,320L160,720ZM522,660L710,660L710,428L740,428L740,400L650,400L650,380L582,380L582,400L492,400L492,428L522,428L522,660ZM550,632L550,428L682,428L682,632L550,632Z' />
    </IconSvg>
)

FolderDelete.source = require('./xml/folder_delete_sharp_wght100.xml')
