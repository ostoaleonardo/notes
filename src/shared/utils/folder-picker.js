let openPicker = null

export const registerFolderPicker = (handler) => {
    openPicker = handler
}

export const requestFolder = () => new Promise((resolve) => {
    if (openPicker) openPicker(resolve)
    else resolve(null)
})
