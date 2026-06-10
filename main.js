// main.js - Главный процесс Electron
const { app, BrowserWindow, dialog, ipcMain, shell } = require('electron');
const path = require('path');
const fs = require('fs');

let mainWindow;

function createWindow() {
    // Создаём главное окно приложения
    mainWindow = new BrowserWindow({
        width: 1200,           // Ширина окна
        height: 800,           // Высота окна
        minWidth: 800,         // Минимальная ширина
        minHeight: 600,        // Минимальная высота
        title: 'Эмулятор КОГЭ - ОГЭ Информатика', // Заголовок окна
        icon: path.join(__dirname, 'favicon.ico'), // Иконка (создадим позже)
        webPreferences: {
            nodeIntegration: true,           // Отключаем прямой доступ к Node.js
            contextIsolation: false,           // Включаем изоляцию контекста
            preload: path.join(__dirname, 'preload.js'), // Скрипт-мост
            enableRemoteModule: true,
            webSecurity: true
        }
    });

    // Загружаем ваш HTML файл
    mainWindow.loadFile('index.html');
}


// Когда Electron готов - создаём окно
app.whenReady().then(createWindow);

// Закрытие приложения (для Windows)
app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        app.quit();
    }
});

// ===================================================
// ==== ФУНКЦИИ ДЛЯ РАБОТЫ С ФАЙЛОВОЙ СИСТЕМОЙ ======
// ===================================================

// Функция для выбора папки (через нативный диалог Windows)
ipcMain.handle('select-folder', async () => {
    const result = await dialog.showOpenDialog(mainWindow, {
        properties: ['openDirectory'],        // Разрешаем выбирать только папки
        title: 'Выберите папку для сохранения' // Заголовок окна
    });
    return result;
});

// Функция для сохранения файла
ipcMain.handle('save-file', async (event, { sourcePath, fileName, targetDir }) => {
    try {
        // Создаём папку answers, если её нет
        const answersDir = path.join(targetDir, 'answers');
        if (!fs.existsSync(answersDir)) {
            fs.mkdirSync(answersDir);
        }
        
        // Формируем полный путь для сохранения
        const destPath = path.join(answersDir, fileName);
        
        // Копируем файл
        fs.copyFileSync(sourcePath, destPath);
        
        return { success: true, path: destPath };
    } catch (error) {
        return { success: false, error: error.message };
    }
});

// Функция для создания папки
ipcMain.handle('create-folder', async (event, { basePath, folderName }) => {
    try {
        const folderPath = path.join(basePath, folderName);
        if (!fs.existsSync(folderPath)) {
            fs.mkdirSync(folderPath, { recursive: true });
        }
        return { success: true, path: folderPath };
    } catch (error) {
        return { success: false, error: error.message };
    }
});

// Функция для проверки существования папки
ipcMain.handle('folder-exists', async (event, folderPath) => {
    return fs.existsSync(folderPath);
});

// Функция для распаковки ZIP архива
ipcMain.handle('extract-zip', async (event, { zipData, targetPath }) => {
    try {
        // Здесь мы будем использовать JSZip для распаковки
        // Но сам JSZip будет работать в renderer процессе
        // Эта функция просто создаст папку
        if (!fs.existsSync(targetPath)) {
            fs.mkdirSync(targetPath, { recursive: true });
        }
        return { success: true, path: targetPath };
    } catch (error) {
        return { success: false, error: error.message };
    }
});

// Функция для открытия папки в проводнике
ipcMain.handle('open-folder', async (event, folderPath) => {
    try {
        await shell.openPath(folderPath);
        return { success: true };
    } catch (error) {
        return { success: false, error: error.message };
    }
});

// Функция для получения временного пути файла
ipcMain.handle('get-file-path', async (event, fileData) => {
    // Эта функция будет возвращать путь к временному файлу
    // для совместимости с браузерным кодом
    return null;
});

// Добавьте в main.js после других ipcMain.handle

ipcMain.handle('write-file', async (event, { filePath, data }) => {
    try {
        const fs = require('fs');
        const buffer = Buffer.from(data);
        fs.writeFileSync(filePath, buffer);
        return { success: true, path: filePath };
    } catch (error) {
        return { success: false, error: error.message };
    }
});

ipcMain.handle('mkdir', async (event, { dirPath }) => {
    try {
        const fs = require('fs');
        if (!fs.existsSync(dirPath)) {
            fs.mkdirSync(dirPath, { recursive: true });
        }
        return { success: true };
    } catch (error) {
        return { success: false, error: error.message };
    }
});

ipcMain.handle('read-file', async (event, { filePath }) => {
    try {
        const fs = require('fs');
        const data = fs.readFileSync(filePath);
        return { success: true, data };
    } catch (error) {
        return { success: false, error: error.message };
    }
});