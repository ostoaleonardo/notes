import { Path } from 'react-native-svg'

import { IconSvg } from '@/ui/icons/icon-svg'

export const CalendarToday = (props) => (
    <IconSvg {...props}>
        <Path d='M172,828L172,212L312,212L312,120L344,120L344,212L620,212L620,120L648,120L648,212L788,212L788,828L172,828ZM200,800L760,800L760,432L200,432L200,800ZM200,404L760,404L760,240L200,240L200,404ZM200,404L200,240L200,240L200,404Z' />
    </IconSvg>
)

CalendarToday.source = require('./xml/calendar_today_sharp_wght100.xml')
