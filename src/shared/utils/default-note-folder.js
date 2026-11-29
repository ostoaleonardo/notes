export const resolveDefaultNoteFolder = ({ storedId, activeFolder, descendants }) => {
    const folder = descendants.find((descendant) => descendant.id === storedId)

    return folder ? folder.id : activeFolder.id
}
