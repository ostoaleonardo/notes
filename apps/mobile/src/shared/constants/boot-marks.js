export const BOOT_MARKS_ENABLED = process.env.EXPO_PUBLIC_PERF_MARKS === '1'
export const BOOT_MARK_PREFIX = '[boot]'

export const BOOT_MARKS = {
    LOAD_START: 'load-start',
    SNAPSHOT_SET: 'snapshot-set',
    SPLASH_HIDE: 'splash-hide',
    SCAN_DONE: 'scan-done',
    INDEX_LIST: 'index-list',
    INDEX_SYNC: 'index-sync',
    LOAD_END: 'load-end',
    SEARCH_FIRST_PAGE: 'search-first-page',
    BACKLINKS: 'backlinks'
}
