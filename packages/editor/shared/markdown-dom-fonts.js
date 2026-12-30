import { FONTS } from '@notes/shared/constants/theme'

export const fontFacesCss = (fonts) => {
    if (!fonts?.body) return ''

    return `
        @font-face { font-family: '${FONTS.azeretLight}'; src: url(${fonts.body}); font-weight: 400; font-style: normal; }
        @font-face { font-family: '${FONTS.azeretLight}'; src: url(${fonts.bodyBold}); font-weight: 700; font-style: normal; }
        @font-face { font-family: '${FONTS.azeretLight}'; src: url(${fonts.bodyItalic}); font-weight: 400; font-style: italic; }
        ${fonts.heading ? `@font-face { font-family: '${FONTS.nType82Headline}'; src: url(${fonts.heading}); }` : ''}
        ${fonts.headingGeist ? `@font-face { font-family: '${FONTS.geistRegular}'; src: url(${fonts.headingGeist}); }` : ''}
    `
}
