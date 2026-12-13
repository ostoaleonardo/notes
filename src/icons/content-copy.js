import { Path } from 'react-native-svg'

import { IconSvg } from '@/ui/icons/icon-svg'

export const ContentCopy = (props) => (
    <IconSvg {...props}>
        <Path
            transform='translate(0 -960)'
            d='M306,668L306,132L722,132L722,668L306,668ZM334,640L694,640L694,160L334,160L334,640ZM198,776L198,272L226,272L226,748L582,748L582,776L198,776ZM334,640L334,160L334,160L334,640Z'
        />
    </IconSvg>
)

ContentCopy.source = require('./xml/content_copy_sharp_wght100.xml')
