pub const STATE_EXTENSION: &str = ".json";
pub const CORRUPT_SUFFIX: &str = ".corrupt";
pub const PATH_SEPARATOR: &str = "/";
pub const BACKSLASH: char = '\\';
pub const ERROR_INVALID_JSON: &str = "state file is not valid json";
pub const PINNED_FILE: &str = "pinned.json";
pub const RECENTS_FILE: &str = "recents.json";
pub const DRAWER_FILE: &str = "drawer.json";
pub const DAILY_NOTES_FILE: &str = "daily-notes.json";
pub const REPOSITORY_FILE: &str = "repository.json";
pub const ITEM_PATH_FIELD: &str = "path";
pub const RECENTS_ACTIVE_FIELD: &str = "active";
pub const RECENTS_LIST_FIELD: &str = "recents";
pub const DRAWER_COLLAPSED_FIELD: &str = "collapsed";
pub const DAILY_NOTES_FOLDER_FIELD: &str = "folder";
pub const NEW_FILE_FOLDER_FIELD: &str = "newFileFolderPath";
pub const ATTACHMENT_FOLDER_FIELD: &str = "attachmentFolderPath";
pub const SEARCHES_FILE: &str = "searches.json";
pub const DRAWER_SORT_FIELD: &str = "sort";
pub const DRAWER_TAG_SORT_FIELD: &str = "tagSort";
pub const DRAWER_VIEW_FIELD: &str = "view";
pub const SEARCHES_SORT_FIELD: &str = "sort";
pub const SEARCHES_MATCH_CASE_FIELD: &str = "matchCase";
pub const SEARCHES_MORE_CONTEXT_FIELD: &str = "moreContext";
pub const SEARCHES_SAVED_FIELD: &str = "saved";
pub const SEARCHES_RECENT_FIELD: &str = "recent";
pub const SEARCHES_QUERY_FIELD: &str = "query";
pub const DAILY_NOTES_FORMAT_FIELD: &str = "format";
pub const DAILY_NOTES_TEMPLATE_FIELD: &str = "template";
pub const DEFAULT_DAILY_NOTES_FORMAT: &str = "YYYY-MM-DD";
pub const NOTE_SORTS: [&str; 6] = [
	"name-asc",
	"name-desc",
	"modified-desc",
	"modified-asc",
	"created-desc",
	"created-asc",
];
pub const DEFAULT_NOTE_SORT: &str = "name-asc";
pub const TAG_SORTS: [&str; 4] = ["name-asc", "name-desc", "count-desc", "count-asc"];
pub const DEFAULT_TAG_SORT: &str = "name-asc";
pub const DRAWER_VIEWS: [&str; 4] = ["notes", "templates", "tags", "files"];
pub const DEFAULT_DRAWER_VIEW: &str = "notes";
pub const ITEM_TYPE_FIELD: &str = "type";
pub const ITEM_SUBPATH_FIELD: &str = "subpath";
pub const ITEM_TIME_FIELD: &str = "ctime";
pub const NOTE_ITEM_TYPE: &str = "file";
pub const RECENT_NOTES_LIMIT: usize = 10;
pub const RECENT_SEARCHES_LIMIT: usize = 5;
