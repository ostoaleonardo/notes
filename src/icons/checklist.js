import { Path } from 'react-native-svg'

import { IconSvg } from '@/ui/icons/icon-svg'

export const Checklist = (props) => (
    <IconSvg {...props}>
        <Path d='M237,703L132,598L151,579L236,664L406,494L425,514L237,703ZM237,423L132,318L151,299L236,384L406,214L425,234L237,423ZM521,634L521,606L829,606L829,634L521,634ZM521,354L521,326L829,326L829,354L521,354Z' />
    </IconSvg>
)

Checklist.source = require('./xml/checklist_sharp_wght100.xml')
