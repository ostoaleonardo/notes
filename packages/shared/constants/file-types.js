export const FILE_KINDS = {
    IMAGE: 'image',
    AUDIO: 'audio',
    VIDEO: 'video',
    PDF: 'pdf',
    TEXT: 'text'
}

export const FILE_KIND_BY_EXTENSION = {
    png: FILE_KINDS.IMAGE,
    jpg: FILE_KINDS.IMAGE,
    jpeg: FILE_KINDS.IMAGE,
    gif: FILE_KINDS.IMAGE,
    webp: FILE_KINDS.IMAGE,
    svg: FILE_KINDS.IMAGE,
    bmp: FILE_KINDS.IMAGE,
    avif: FILE_KINDS.IMAGE,
    mp3: FILE_KINDS.AUDIO,
    wav: FILE_KINDS.AUDIO,
    m4a: FILE_KINDS.AUDIO,
    ogg: FILE_KINDS.AUDIO,
    flac: FILE_KINDS.AUDIO,
    '3gp': FILE_KINDS.AUDIO,
    mp4: FILE_KINDS.VIDEO,
    webm: FILE_KINDS.VIDEO,
    ogv: FILE_KINDS.VIDEO,
    mov: FILE_KINDS.VIDEO,
    mkv: FILE_KINDS.VIDEO,
    pdf: FILE_KINDS.PDF,
    txt: FILE_KINDS.TEXT
}
