// preload.js - Мост между интерфейсом и Node.js
const { ipcRenderer } = require('electron');

window.electronAPI = {
    selectFolder: () => ipcRenderer.invoke('select-folder'),
    saveFile: (sourcePath, fileName, targetDir) => 
        ipcRenderer.invoke('save-file', { sourcePath, fileName, targetDir }),
    createFolder: (basePath, folderName) => 
        ipcRenderer.invoke('create-folder', { basePath, folderName }),
    folderExists: (folderPath) => 
        ipcRenderer.invoke('folder-exists', folderPath),
    openFolder: (folderPath) => 
        ipcRenderer.invoke('open-folder', folderPath),
    extractZip: (zipData, targetPath) => 
        ipcRenderer.invoke('extract-zip', { zipData, targetPath }),
    writeFile: (filePath, data) => 
        ipcRenderer.invoke('write-file', { filePath, data }),
    mkdir: (dirPath) => 
        ipcRenderer.invoke('mkdir', { dirPath }),
    readFile: (filePath) => 
        ipcRenderer.invoke('read-file', { filePath }),
    getFilePath: (file) => file.path   // ← просто используем file.path
};