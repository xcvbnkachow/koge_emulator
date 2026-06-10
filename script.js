// Состояние приложения
let currentVariant = null;
let currentVariantPath = null;
let currentVariantId = null;
let timerInterval = null;
let variantKeys = null;
let variantInfo = null;
let examFinished = false;
let timerStarted = false;
let helpModeActive = false;
let currentTaskIndex = 1;
let tasksCount = 16;
let timeLeft = 8999;
let currentZoom = 100;
let originalFontSizes = new Map();
let userAnswers = {};
let uploadedFiles = {};

// Элементы DOM
const uploadBtn = document.getElementById('uploadKimBtn');
const uploadCenter = document.getElementById('uploadCenter');
const brMain = document.getElementById('brMain');
const zipInput = document.getElementById('kimZipUpload');
const tabBtns = document.querySelectorAll('.tab-btn');
const tabContents = document.querySelectorAll('.tab-content');
const tasksTabBtn = document.getElementById('tasksTabBtn');
const reviewTabBtn = document.getElementById('reviewTabBtn');
const finishTabBtn = document.getElementById('finishTabBtn');
const barcodeInput = document.getElementById('barcodeInput');
const checkMessage = document.getElementById('checkMessage');
const navArrows = document.getElementById('navArrows');
const taskText = document.getElementById('taskText');
const taskAnswer = document.getElementById('taskAnswer');
const timer = document.getElementById('timer');
const answersCounter = document.getElementById('answersCounter');
const reviewTableBody = document.getElementById('reviewTableBody');
const newExamBtn = document.getElementById('newExamBtn');
const finalTime = document.getElementById('finalTime');
const controlSummary = document.getElementById('controlSummary');

// Элементы навигации
const zoomInTop = document.getElementById('zoomInTop');
const zoomOutTop = document.getElementById('zoomOutTop');
const taskBtns = document.querySelectorAll('.task-btn');

const prevTaskArrow = document.getElementById('prevTaskArrow');
const nextTaskArrow = document.getElementById('nextTaskArrow');
const tasksGrid = document.getElementById('tasksGrid');

const infoDisplay = document.getElementById('infoDisplay');
const kimNumberDisplay = document.getElementById('kimNumberDisplay');
const brNumberDisplay = document.getElementById('brNumberDisplay');

const demoFilesBtn = document.getElementById('demoFilesBtn');
const exportFilesBtn = document.getElementById('exportFilesBtn');
const helpBtn = document.getElementById('helpBtn');
const minimizeBtn = document.getElementById('minimizeBtn');
const appContainer = document.querySelector('.app-container');

const modeInstruction = document.getElementById('modeInstruction');
const modeHelp = document.getElementById('modeHelp');

// Встроенные модули
const path = require('path');
const fs = require('fs');


// ========== ЗУМ (УВЕЛИЧЕНИЕ ВСЕГО КОНТЕНТА) ==========

function zoomIn() {
    currentZoom = Math.min(currentZoom + 10, 300);
    applyZoom();
}

function zoomOut() {
    currentZoom = Math.max(currentZoom - 10, 50);
    applyZoom();
}

function applyZoom() {
    document.querySelectorAll('.task-img, .logo-img').forEach(img => {
        const naturalWidth = img.naturalWidth;
        if (naturalWidth === 0) return;
        
        const scale = currentZoom / 100;
        img.style.width = (naturalWidth * scale) + 'px';
        img.style.height = 'auto';
    });

    if (taskText) {
        if (!originalFontSizes.has(taskText)) {
            const computedStyle = getComputedStyle(taskText);
            const baseSize = parseFloat(computedStyle.fontSize);
            originalFontSizes.set(taskText, baseSize);
        }
        
        const baseSize = originalFontSizes.get(taskText);
        const scale = currentZoom / 100;
        taskText.style.fontSize = (baseSize * scale) + 'px';
    }
    
    if (checkMessage) {
        if (!originalFontSizes.has(checkMessage)) {
            originalFontSizes.set(checkMessage, parseFloat(getComputedStyle(checkMessage).fontSize));
        }
        checkMessage.style.fontSize = (originalFontSizes.get(checkMessage) * (currentZoom / 100)) + 'px';
    }
    
    document.querySelectorAll('.instruction-box p, .finish-container p, .finish-container button').forEach(el => {
        if (!originalFontSizes.has(el)) {
            originalFontSizes.set(el, parseFloat(getComputedStyle(el).fontSize));
        }
        el.style.fontSize = (originalFontSizes.get(el) * (currentZoom / 100)) + 'px';
    });

    document.querySelectorAll('.instruction-box h3').forEach(el => {
        if (!originalFontSizes.has(el)) {
            originalFontSizes.set(el, parseFloat(getComputedStyle(el).fontSize));
        }
        el.style.fontSize = (originalFontSizes.get(el) * (currentZoom / 100)) + 'px';
    });

    document.querySelectorAll('.instruction-box h4, .finish-container h2').forEach(el => {
        if (!originalFontSizes.has(el)) {
            originalFontSizes.set(el, parseFloat(getComputedStyle(el).fontSize));
        }
        el.style.fontSize = (originalFontSizes.get(el) * (currentZoom / 100)) + 'px';
    });
    
    const tableCells = document.querySelectorAll('.review-table, .review-table td, .review-table th, .files-table, .files-table td, .files-table th');
    tableCells.forEach(el => {
        if (!originalFontSizes.has(el)) {
            originalFontSizes.set(el, parseFloat(getComputedStyle(el).fontSize));
        }
        el.style.fontSize = (originalFontSizes.get(el) * (currentZoom / 100)) + 'px';
    });
    
    console.log('Zoom applied:', currentZoom + '%');
}

if (zoomInTop) zoomInTop.addEventListener('click', zoomIn);
if (zoomOutTop) zoomOutTop.addEventListener('click', zoomOut);


// Запрещаем копирование, вырезание, контекстное меню
document.addEventListener('copy', (e) => {
    e.preventDefault();
    return false;
});

document.addEventListener('cut', (e) => {
    e.preventDefault();
    return false;
});

document.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    return false;
});


if (minimizeBtn) {
    minimizeBtn.addEventListener('click', () => {
        if (appContainer) {
            appContainer.style.display = 'none';
            
            const restoreBar = document.createElement('div');
            restoreBar.className = 'restore-bar';
            restoreBar.innerHTML = `
                <span>Станция КОГЭ (свернуто)</span>
                <button class="restore-btn">Развернуть</button>
            `;
            
            document.body.appendChild(restoreBar);
            
            restoreBar.querySelector('.restore-btn').addEventListener('click', () => {
                appContainer.style.display = 'flex';
                restoreBar.remove();
            });
        }
    });
}


// ========== ФОРМАТИРОВАНИЕ ВРЕМЕНИ ==========

function formatTime(seconds) {
    if (seconds < 0) seconds = 0;
    const minutes = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

function formatTimeSpent(seconds) {
    if (seconds < 0) seconds = 0;
    const minutes = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

function getSpentTime() {
    const totalSeconds = 8999;
    const spentSeconds = totalSeconds - timeLeft;
    return formatTimeSpent(spentSeconds);
}

function updateTimerDisplay() {
    if (timer) timer.textContent = formatTime(timeLeft);
}

function updateAnswersCounter() {
    if (!answersCounter) return;
    const answered = Object.keys(userAnswers).filter(key => userAnswers[key] && userAnswers[key].trim() !== '').length;
    answersCounter.textContent = `${answered}/${tasksCount}`;
}


// ========== ТАЙМЕР ==========

function startTimer() {
    if (timerInterval) clearInterval(timerInterval);
    timerStarted = true;
    
    timerInterval = setInterval(() => {
        if (timeLeft > 0) {
            timeLeft--;
            updateTimerDisplay();
        } else {
            clearInterval(timerInterval);
            timerInterval = null;
            alert('Время выполнения экзамена истекло!');
            finishExam();
        }
    }, 1000);
}

function stopTimer() {
    if (timerInterval) {
        clearInterval(timerInterval);
        timerInterval = null;
    }
}

function finishExam() {
    examFinished = true;
    if (reviewTabBtn) reviewTabBtn.disabled = false;
    document.querySelectorAll('.file-upload-btn').forEach(btn => btn.disabled = true);
    stopTimer();
    if (finalTime) finalTime.textContent = getSpentTime();
}


// ========== ПЕРЕКЛЮЧЕНИЕ ВКЛАДОК ==========

function switchTab(tabId) {
    tabBtns.forEach(btn => {
        btn.classList.remove('active');
        if (btn.dataset.tab === tabId) btn.classList.add('active');
    });
    
    tabContents.forEach(content => {
        content.classList.remove('active');
        if (content.id === `tab-${tabId}`) content.classList.add('active');
    });
    
    if (navArrows) navArrows.style.display = tabId === 'tasks' ? 'flex' : 'none';
    
    if (tabId === 'br') showInstruction();
    
    if (tabId === 'tasks' && !timerStarted && currentVariant) {
        startTimer();
        if (barcodeInput && barcodeInput.disabled) { 
            if (checkMessage) checkMessage.innerHTML = '';
            setInstructionBoxHeight(700);
        }
    }
    
    if (tabId === 'review') {
        updateReviewTable();
        updateFilesTable();
    }
    
    if (tabId === 'finish') {
        if (finalTime) finalTime.textContent = getSpentTime();
    }
}

// Функция для изменения высоты блоков инструкции/справки
function setInstructionBoxHeight(height) {
    const boxes = document.querySelectorAll('.instruction-box');
    boxes.forEach(box => box.style.height = height + 'px');
    
    const container = document.querySelector('.br-content-container');
    if (container) container.style.minHeight = height + 'px';
}

tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        if (!btn.disabled) {
            switchTab(btn.dataset.tab);
        }
    });
});


// ========== СЕТКА ЗАДАНИЙ ==========

function renderTasksGrid() {
    if (!tasksGrid) return;
    
    let html = '';
    for (let i = 1; i <= 16; i++) {
        let classes = 'task-number-item';
        if (i === currentTaskIndex) {
            classes += ' current';
        }
        const hasAnswer = userAnswers[i] && userAnswers[i].trim() !== '';
        if (hasAnswer) {
            classes += ' answered';
        }
        
        html += `<div class="${classes}" data-task="${i}">${i}`;
        if (hasAnswer) {
            html += `<span>*</span>`;
        }
        html += `</div>`;
    }
    tasksGrid.innerHTML = html;
    
    document.querySelectorAll('.task-number-item').forEach(item => {
        item.addEventListener('click', () => {
            const taskNum = parseInt(item.dataset.task);
            if (taskNum !== currentTaskIndex) {
                saveCurrentAnswer();
                loadTask(taskNum);
            }
        });
    });
}


// ========== СОХРАНЕНИЕ ОТВЕТА ==========

function saveCurrentAnswer() {
    if (!taskAnswer) return;
    
    if (currentTaskIndex >= 13 && currentTaskIndex <= 16) {
        if (userAnswers[currentTaskIndex]) {
            taskAnswer.value = userAnswers[currentTaskIndex];
        } else {
            taskAnswer.value = '';
        }
        return;
    }

    userAnswers[currentTaskIndex] = taskAnswer.value;
    updateAnswersCounter();
    renderTasksGrid();
}

if (taskAnswer) {
    taskAnswer.addEventListener('blur', saveCurrentAnswer);
}

// ========== СТРЕЛКИ НАВИГАЦИИ ==========

if (prevTaskArrow) {
    prevTaskArrow.addEventListener('click', () => {
        if (currentTaskIndex > 1) {
            saveCurrentAnswer();
            loadTask(currentTaskIndex - 1);
        }
    });
}

if (nextTaskArrow) {
    nextTaskArrow.addEventListener('click', () => {
        if (currentTaskIndex < 16) {
            saveCurrentAnswer();
            loadTask(currentTaskIndex + 1);
        } else {
            saveCurrentAnswer();
            if (confirm('Это последнее задание. Завершить экзамен?')) {
                finishExam();
                switchTab('finish');
            }
        }
    });
}

// ========== ЗАГРУЗКА ZIP-АРХИВА ==========

if (uploadBtn) {
    uploadBtn.addEventListener('click', () => {
        zipInput.click();
    });
}

if (zipInput) {
    zipInput.addEventListener('change', async (event) => {
        const file = event.target.files[0];
        console.log('📁 Файл:', file);
        if (!file) return;
        
        try {
            const zip = new JSZip();
            const contents = await zip.loadAsync(file);
            
            const folderNames = new Set();
            const filesList = [];
            
            contents.forEach((relativePath, zipEntry) => {
                if (!zipEntry.dir) {
                    const parts = relativePath.split('/');
                    if (parts.length > 1) {
                        folderNames.add(parts[0]);
                    }
                    filesList.push({
                        path: relativePath,
                        name: parts.pop(),
                        folder: parts[0] || ''
                    });
                }
            });
            
            const variantFolder = Array.from(folderNames)[0];
            if (!variantFolder) {
                throw new Error('Архив не содержит папок');
            }
            
            currentVariantId = variantFolder;
            
            if (infoDisplay) infoDisplay.style.display = 'flex';
            if (brNumberDisplay) brNumberDisplay.textContent = `БР № ${currentVariantId}`;
            
            let infoContent = null;
            let keysContent = null;
            const taskContents = {};
            let demofilesZipContent = null;
            
            let hasFiles11_12 = false;
            let hasFiles13_14 = false;
            
            for (const fileInfo of filesList) {
                const fullPath = fileInfo.path;
                const fileName = fileInfo.name;
                
                if (!fullPath.startsWith(variantFolder + '/')) continue;
                
                if (fileName === 'info.json') {
                    const content = await contents.file(fullPath).async('string');
                    infoContent = JSON.parse(content);
                }
                else if (fileName === 'keys.json') {
                    const content = await contents.file(fullPath).async('string');
                    keysContent = JSON.parse(content);
                }
                else if (fileName === 'demofiles.zip') {
                    // Сохраняем demofiles.zip для последующей распаковки
                    const content = await contents.file(fullPath).async('blob');
                    const demofilesZip = new JSZip();
                    demofilesZipContent = await demofilesZip.loadAsync(content);
                    console.log('demofiles.zip загружен и готов к распаковке');
                }
                else {
                    const taskMatch = fileName.match(/^(\d+)\./);
                    if (taskMatch) {
                        console.log('Файл: ', fileName, 'мэтч: ', taskMatch);
                        const taskNum = taskMatch[1];
                        
                        
                        const taskNumInt = parseInt(taskNum);
                        if (taskNumInt >= 11 && taskNumInt <= 12) {
                            hasFiles11_12 = true;
                        }

                        if (taskNumInt >= 13 && taskNumInt <= 14) {
                            hasFiles13_14 = true;
                        }
                        
                        if (!taskContents[taskNum]) {
                            taskContents[taskNum] = { text: null, images: [] };
                        }
                        
                        if (fileName.endsWith('.txt')) {
                            const content = await contents.file(fullPath).async('string');
                            taskContents[taskNum].text = content;
                        }

                        else if (fileName.match(/\.(jpg|jpeg|png)$/i)) {
                            const blob = await contents.file(fullPath).async('blob');
                            taskContents[taskNum].images.push({
                                blob: blob,
                                name: fileName,
                                taskNum: taskNum
                            });
                            console.log(`📸 Сохранено изображение: ${fileName} для задания ${taskNum}`);
                        }
                    }
                }
            }
            
            if (!infoContent) throw new Error('Нет info.json');
            if (!keysContent) throw new Error('Нет keys.json');
            
            infoContent.has_files_11_12 = hasFiles11_12;
            infoContent.has_files_13_14 = hasFiles13_14;
            
            variantInfo = infoContent;
            variantKeys = keysContent;
            
            // СОЗДАЕМ currentVariant С УЧЕТОМ demofilesZipContent
            currentVariant = {
                id: variantFolder,
                tasks: taskContents,
                demofilesZip: demofilesZipContent
            };
            
            tasksCount = infoContent.total_tasks || 16;

            try {
                const zipPath = await window.electronAPI.getFilePath(file);
                console.log('📁 Путь через file.path:', zipPath);
                
                if (zipPath) {
                    currentVariantPath = path.dirname(zipPath);
                    console.log('📁 Путь к варианту (папка):', currentVariantPath);
                } else {
                    console.log('⚠️ Путь не получен, будет запрошен при сохранении');
                }
            } catch (pathErr) {
                console.error('❌ Ошибка при сохранении пути:', pathErr);
            }

            if (uploadCenter) uploadCenter.style.display = 'none';
            if (brMain) brMain.style.display = 'flex';
            
            // После загрузки ZIP все вкладки, кроме БР, заблокированы
            if (tasksTabBtn) tasksTabBtn.disabled = true;
            if (finishTabBtn) finishTabBtn.disabled = true;
            if (reviewTabBtn) reviewTabBtn.disabled = true;
            
            loadTask(1);
            updateAnswersCounter();
            renderTasksGrid();
            
        } catch (error) {
            alert('Ошибка: ' + error.message);
        }
    });
}


// Функция сброса интерфейса (блокировка кнопок, очистка сообщений)
function resetUI() {
    taskBtns.forEach(btn => btn.disabled = true);
    if (tasksTabBtn) tasksTabBtn.disabled = true;
    if (finishTabBtn) finishTabBtn.disabled = true;
    if (kimNumberDisplay) kimNumberDisplay.textContent = 'КИМ № —';
}

// ========== ПРОВЕРКА НОМЕРА КИМ ==========
function showSuccessMessage(barcode, hash_11_12, hash_13_14) {
    if (!checkMessage) return;

    const kimNumber = '00250000' + barcode.slice(-3, -1);
    
    checkMessage.innerHTML = `<div class="message-title">Ввод бланка регистрации и сверка номера КИМ</div>
    <div class="check-message">Для введённого вами бланка регистрации ${barcode} номер КИМ ${kimNumber}
    Номер дополнительных файлов для заданий 11-12: ${hash_11_12}.
    Номер дополнительных файлов для заданий 13-14: ${hash_13_14}.</div>
    <div class="message-footer">Внимательно сравните номер КИМ в контрольном листе и указанный на экране.<br>
    Если номер КИМ совпадает, то сообщите организатору о готовности приступить к выполнению заданий; если не совпадает - сообщите об этом организатору в аудитории.</div>`;
    
    taskBtns.forEach(btn => btn.disabled = false);
    
    // АКТИВИРУЕМ ВКЛАДКИ
    if (tasksTabBtn) tasksTabBtn.disabled = false;
    if (finishTabBtn) finishTabBtn.disabled = false;
    
    // ПОКАЗЫВАЕМ КИМ № (только при правильном вводе)
    if (kimNumberDisplay && variantInfo) {
        kimNumberDisplay.textContent = `КИМ № ${kimNumber}`;
        kimNumberDisplay.style.display = 'inline-block';
    }

    // БЛОКИРУЕМ ПОЛЕ ВВОДА ПОСЛЕ УСПЕШНОЙ ПРОВЕРКИ
    if (barcodeInput) {
        barcodeInput.disabled = true;
        barcodeInput.style.backgroundColor = '#f0f0f0';
        barcodeInput.style.cursor = 'not-allowed';
    }
}

function showErrorMessage(barcode) {
    if (!checkMessage) return;
    
    checkMessage.innerHTML = `<div class="message-title">Ввод бланка регистрации и сверка номера КИМ</div>
        <div class="check-message">Для введённого вами бланка регистрации ${barcode} номер КИМ <span style="color: #ff0000">не найден</span>
        Номер дополнительных файлов для заданий 11-12: <span style="color: #ff0000">не определён</span>.
        Номер дополнительных файлов для заданий 13-14: <span style="color: #ff0000">не определён</span>.</div>
        <div class="message-footer">Введите верный номер бланка регистрации; если бланк регистрации введён верно, обратитесь к организатору в аудитории.</div>`;
    
    resetUI();

    if (barcodeInput) {
        barcodeInput.disabled = false;
        barcodeInput.style.backgroundColor = '';
        barcodeInput.style.cursor = '';
    }
}

if (barcodeInput) {
    let debounceTimer;
    
    barcodeInput.addEventListener('input', () => {
        barcodeInput.value = barcodeInput.value.replace(/[^0-9]/g, '');
        const barcode = barcodeInput.value.trim();
        
        if (infoDisplay) infoDisplay.style.display = currentVariantId ? 'flex' : 'none';
        
        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(() => {
            if (!currentVariantId) {
                if (checkMessage) checkMessage.innerHTML = '';
                resetUI();
                return;
            }
            
            if (barcode === currentVariantId) {
                showSuccessMessage(barcode, variantInfo?.additional_files_11_12 || false, variantInfo?.additional_files_13_14 || false);
            } else {
                showErrorMessage(barcode);
            }
        }, 800);
    });
}


// ========== ПРОСМОТР ОТВЕТОВ ==========

function updateReviewTable() {
    if (!variantKeys || !reviewTableBody) return;
    
    let html = '';
    
    for (let i = 1; i <= 12; i++) {
        const userAnswer = userAnswers[i] || '';
        const correctAnswer = variantKeys[i.toString()] || '';
        const isCorrect = userAnswer.toString().trim().toUpperCase() === correctAnswer.toString().trim().toUpperCase();
        
        const indicator = isCorrect ? '✓' : '✗';
        const indicatorColor = isCorrect ? '#4CAF50' : '#f44336';
        
        html += `
            <tr>
                <td>${i}</td>
                <td>${userAnswer || ''}</td>
                <td style="color: ${indicatorColor}; font-weight: bold; font-size: 18px; text-align: center;">${indicator}</td>
            </tr>
        `;
    }
    
    for (let i = 13; i <= 16; i++) {
        html += `
            <tr>
                <td>${i}</td>
                <td>Другой формат ответа</td>
                <td></td>
            </tr>
        `;
    }

    reviewTableBody.innerHTML = html;

    updateControlSummary();
}


// ========== КНОПКИ НАВИГАЦИИ ==========

if (finishTabBtn) {
    finishTabBtn.addEventListener('click', () => {
        finishExam();
        switchTab('finish');
    });
}

if (newExamBtn) {
    newExamBtn.addEventListener('click', () => {
        originalFontSizes.clear();
        location.reload();
    });
}


// ========== ЗАГРУЗКА ФАЙЛОВ ДЛЯ ЗАДАНИЙ 13-16 ==========

function updateFileUploadButtons() {
    const uploadBtns = document.querySelectorAll('.file-upload-btn')

    if (examFinished) {
        uploadBtns.forEach(btn => btn.disabled = true);
        return;
    }

    uploadBtns.forEach(btn => {
        const task = btn.dataset.task;
        
        if (currentTaskIndex === 13) {
            if (task === '13.1' || task === '13.2') {
                btn.disabled = false;
            } else {
                btn.disabled = true;
            }
        } 
        else {
            if (task === currentTaskIndex.toString()) {
                btn.disabled = false;
            } 

            else if (task === '13.1' || task === '13.2') {
                btn.disabled = true;
            }

            else {
                btn.disabled = true;
            }
        }
    });
}

document.querySelectorAll('.file-upload-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        const task = btn.dataset.task;
        const accept = btn.dataset.accept;
        
        const fileInput = document.createElement('input');
        fileInput.type = 'file';
        fileInput.accept = accept;
        
        fileInput.addEventListener('change', async (event) => {
            const file = event.target.files[0];
            if (file) {
                const fileName = file.name;
                const fileExt = '.' + fileName.split('.').pop().toLowerCase();
                const allowedExts = accept.split(',');
                
                if (allowedExts.includes(fileExt)) {
                    const answerText = `Добавлен файл в ${task}: ${fileName}`;
                    const checksum = generateCheckSum();
                    
                    uploadedFiles[task] = {
                        name: `${task}_${file.name.replace(/[^a-zA-Z0-9.\u0400-\u04FF-]/g, '_')}`,
                        originalName: file.name,
                        data: await file.arrayBuffer(),
                        checksum: checksum,
                        task: task
                    };
                    
                    if (taskAnswer) {
                        taskAnswer.value = answerText;
                        userAnswers[currentTaskIndex] = answerText;
                        updateAnswersCounter();
                        renderTasksGrid();
                        
                        if (currentTaskIndex >= 13 && currentTaskIndex <= 16) {
                            taskAnswer.classList.add('task-13-16-field');
                        }
                    }
                    
                    updateFilesTable();
                } else {
                    alert(`Ошибка: недопустимый тип файла. Разрешены: ${accept.replace(/\./g, ' ')}`);
                }
            }
        });
        
        fileInput.click();
    });
});


// ========== ЗАГРУЗКА ЗАДАНИЯ ==========

function loadTask(taskNumber) {
    if (!currentVariant || !currentVariant.tasks || !currentVariant.tasks[taskNumber]) {
        if (taskText) taskText.textContent = `Задание ${taskNumber}. Текст не загружен.`;
        return;
    }
    
    currentTaskIndex = taskNumber;
    const task = currentVariant.tasks[taskNumber];
    const originalText = task.text || `Задание ${taskNumber}. Текст загружается...`;
    
    let formattedText = '';
    
    // Задания 1-10
    if (taskNumber >= 1 && taskNumber <= 10) {
        const taskfooter = `<div class="task-footer"><br>Ответами к заданиям 1-10 являются число, слово, последовательность букв или цифр.<br>Ответ запишите на черновик, внесите в окно ответов, расположенное ниже. Ответ записывается без пробелов, запятых и других дополнительных символов.</div>`

        if (taskNumber == 9) {
            const image9Html = (blob => blob ? `<div><img class="task-img" src="${URL.createObjectURL(blob)}" alt="Схема дорог 9"></div>` : '')(task.images.find(img => img.name?.includes('9'))?.blob);

            formattedText = `<div class="task-title">Задание № 9</div>
<div class="task-body">${originalText}
${image9Html}</div>`
        }
        
        else if (taskNumber == 8) {
            const image8Html = (blob => blob ? `<div><img class="task-img" src="${URL.createObjectURL(blob)}" alt="Таблица 8"></div>` : '')(task.images.find(img => img.name?.includes('8'))?.blob);

            formattedText = `<div class="task-title">Задание № 8</div>
<div class="task-body">В языке запросов поискового сервера для обозначения логической операции «ИЛИ» используется символ «|», а для логической операции «И» — символ «&».
В таблице приведены запросы и количество найденных по ним страниц некоторого сегмента сети Интернет.
${image8Html}
${originalText}</div>`    
        }

        else if (taskNumber == 2 || taskNumber == 4 || taskNumber == 6) {
            const imageHtml = (blob => blob ? `<div><img class="task-img" src="${URL.createObjectURL(blob)}" alt="Таблица ${taskNumber}"></div>` : '')(task.images.find(img => img.name?.includes(`${taskNumber}`))?.blob);

            const parts = originalText.split(/\n\s*\n\s*\n/);
            let part1 = parts[0] || '';
            let part2 = parts[1] || '';
            formattedText = `<div class="task-title">Задание № ${taskNumber}</div>
<div class="task-body">${part1}
${imageHtml}
${part2}</div>`    
        }
        
        else {
            formattedText = `<div class="task-title">Задание № ${taskNumber}</div>
<div class="task-body">${originalText}</div>`
        }
        formattedText += taskfooter;
    }

    else if (taskNumber >= 11 && taskNumber <= 12) {
        formattedText = `<div class="task-title">Задание № ${taskNumber}</div>
<div class="task-body">${originalText}</div>
<div class="task-footer">Ответами к заданиям 11, 12 являются слово или число, которые следует записать в окно ответов, расположенное ниже.<br>Ответ записывается без пробелов, запятых и других дополнительных символов.</div>`;
    }

    else if (taskNumber === 13) {
        const [image13_1Html, image13_2Html] = ['13.1', '13.2'].map(needle => 
            task.images.find(img => img.name?.includes(needle))?.blob
        ).map((blob, i) => 
            blob ? `<div><img class="task-img" src="${URL.createObjectURL(blob)}" alt="${i === 0 ? 'Презентация 13_1' : 'Текст 13_2'}"></div>` : ''
        );
        
        formattedText = `<div class="task-title">Выберите ОДНО из предложенных ниже заданий: 13.1 или 13.2.</div>
<div class="task-title">Задание 13.1</div>
<div class="task-body">${originalText}
    <h4>Требования к оформлению работы</h4>
    1. Ровно три слайда без анимации. Параметры страницы (слайда): экран (16:9), ориентация альбомная.
    2. Содержание, структура, форматирование шрифта и размещение изображений на слайдах:
    &nbsp;&nbsp;&nbsp;&nbsp;- первый слайд – титульный слайд с названием презентации, в подзаголовке титульного слайда в качестве информации об авторе презентации указывается идентификационный номер участника экзамена;
    &nbsp;&nbsp;&nbsp;&nbsp;- второй слайд – основная информация в соответствии с заданием, размещённая по образцу на рисунке макета слайда 2:
        &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;• заголовок слайда;
        &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;• два изображения;
        &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;• два блока текста;
    &nbsp;&nbsp;&nbsp;&nbsp;- третий слайд – дополнительная информация по теме презентации, размещённая по образцу на рисунке макета слайда 3:
        &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;• заголовок слайда;
        &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;• три изображения;
        &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;• три блока текста.<br>
На макетах слайдов существенным является наличие всех объектов, включая заголовки, их взаимное расположение. Выравнивание объектов, ориентация изображений выполняются произвольно в соответствии с замыслом автора работы и служат наилучшему раскрытию темы.
${image13_1Html}
В презентации должен использоваться единый тип шрифта (рубленый, с засечками или моноширинный).
Размер шрифта для названия презентации на титульном слайде – 40 пунктов, для подзаголовка на титульном слайде и заголовок слайдов – 24 пункта, для подзаголовков на втором и третьем слайдах и для основного текста – 20 пунктов.
Текст не должен перекрывать основные изображения и сливаться с фоном.<hr></div><div class="task-title">Задание 13.2</div>
<div class="task-body">Создайте в текстовом редакторе документ и напишите в нём следующий текст, точно воспроизводя всё оформление текста, имеющееся в образце.<br>
Данный текст должен быть написан шрифтом размером 14 пунктов. В тексте и в таблице есть слова, выделенные полужирным шрифтом и курсивом. Отступ первой строки первого и второго абзацев 1 см. Расстояние между строками текста не менее высоты одинарного, но не более полуторного междустрочного интервала. Основной текст выровнен по ширине. В первом столбце таблицы применено выравнивание по левому краю, в ячейках второго столбца – по центру горизонтали. Ширина таблицы меньше ширины основного текста. Таблица выровнена на странице по центру горизонтали.<br>
При этом допустимо, чтобы ширина Вашего текста отличалась от ширины текста зависит от размера страницы и полей. В этом случае разбиение текста на строки должно соответствовать стандартной ширине абзаца.<br>
Интервалы между абзацами, текстом и таблицей не менее 12 пунктов, но не более 24 пунктов.<br>
Текст сохраните в файле, имя которого Вам сообщает организаторы экзамена. Файл ответа необходимо сохранить в одном из следующих форматов: *.odt, или *.doc, или *.docx.
${image13_2Html}<hr></div><div class="task-footer">Для загрузки ответа на это задание используйте соответствующие кнопки загрузки ответов (<span class="no-italic">↑ 13.1</span> или <span class="no-italic">↑ 13.2</span>).<br>Рекомендуем называть файл номером вашего бланка регистрации.</div>`;
    }

    else if (taskNumber === 14) {
        const image14Html = (blob => blob ? `<div><img class="task-img" src="${URL.createObjectURL(blob)}" alt="Таблица 14"></div>` : '')(task.images.find(img => img.name?.includes('14'))?.blob);

        // Разделяем текст по двум пустым строкам (двойной перенос строки)
        const parts = originalText.split(/\n\s*\n\s*\n/);
        let part1 = parts[0] || '';
        let part2 = parts[1] || '';

        formattedText = `<div class="task-title">Задание № 14</div>
<div class="task-body">${part1}
${image14Html}
${part2}
<br>Полученную таблицу необходимо сохранить под именем, указанным организаторами экзамена.</div>
<div class="task-footer">Для загрузки ответа на это задание используйте соответствующую кнопку загрузки ответов (<span class="no-italic">↑ 14</span>).<br>Рекомендуем называть файл номером вашего регистрационного бланка.</div>`;
    }

    else if (taskNumber === 15) {
        const [image15_1Html, image15_2Html] = ['15.1', '15.2'].map(needle => 
            task.images.find(img => img.name?.includes(needle))?.blob
        ).map((blob, i) => 
            blob ? `<div><img class="task-img" src="${URL.createObjectURL(blob)}" alt="${i === 0 ? 'Начальное' : 'Конечное'} положение робота"></div>` : ''
        );

        // Разделяем текст по двум пустым строкам (двойной перенос строки)
        const parts = originalText.split(/\n\s*\n\s*\n/);
        let part1 = parts[0] || '';
        let part2 = parts[1] || '';
        let part3 = parts[2] || '';


        formattedText = `<div class="task-title">Задание № 15</div>
<div class="task-body">Исполнитель Робот умеет перемещаться по лабиринту, начерченному на плоскости, разбитой на клетки. Между соседними (по сторонам) клетками может стоять стена, через которую Робот пройти не может.<br>
У Робота есть девять команд. Четыре команды — это команды-приказы:
<div style="text-align: center;"><strong>вверх   вниз   влево   вправо</strong></div>
При выполнении любой из этих команд Робот перемещается на одну клетку соответственно: вверх ↑, вниз ↓, влево ←, вправо →. Если Робот получит команду передвижения сквозь стену, то он разрушится.<br>
Также у Робота есть команда <strong>закрасить</strong>, при которой закрашивается клетка, в которой Робот находится в настоящий момент.<br>
Ещё четыре команды — это команды проверки условий. Эти команды проверяют, свободен ли путь для Робота в каждом из четырёх возможных направлений:<br>
<div style="text-align: center;"><strong>сверху свободно   снизу свободно   слева свободно   справа свободно</strong></div>
Эти команды можно использовать вместе с условием <strong>«если»</strong>, имеющим следующий вид:
<strong>если</strong> <em>условие</em> <strong>то</strong>
<em>последовательность команд</em>
<strong>все</strong>
Здесь <em>условие</em> — одна из команд проверки условия.
<em>Последовательность команд</em> — это одна или несколько любых команд-приказов.<br>
Например, для передвижения на одну клетку вправо, если справа нет стенки и закрашивания клетки, можно использовать такой алгоритм:
<strong>если справа свободно то</strong>
<strong>вправо</strong>
<strong>закрасить</strong>
<strong>все</strong><br>
В одном условии можно использовать несколько команд проверки условий, применяя логические связки <strong>и, или, не</strong>, например:
<strong>если (справа свободно) и (не снизу свободно) то</strong>
<strong>вправо</strong>
<strong>все</strong><br>
Для повторения последовательности команд можно использовать цикл <strong>«пока»</strong>, имеющий следующий вид:
<strong>нц пока</strong> <em>условие</em>
<em>последовательность команд</em>
<strong>кц</strong><br>
Например, для движения вправо, пока это возможно, можно использовать следующий алгоритм:
<strong>нц пока справа свободно</strong>
<strong>вправо</strong>
<strong>кц</strong><br>
<h4><em>Выполните задание.</em></h4>
${part1}
${image15_1Html}
${part2}
${image15_2Html}
${part3}<br>
Алгоритм может быть выполнен в среде формального исполнителя или записан в текстовом редакторе.<br>
Сохраните алгоритм в формате программы Кумир или в текстовом файле. Название файла и каталог для сохранения Вам сообщат организаторы экзамена.</div>
<div class="task-footer">Для загрузки ответа на это задание используйте соответствующую кнопку загрузки ответов (<span class="no-italic">↑ 15</span>).<br>Рекомендуем называть файл номером вашего бланка регистрации.</div>`;
    }

    else if (taskNumber === 16) {
        const image16Html = (blob => blob ? `<div><img class="task-img" src="${URL.createObjectURL(blob)}" alt="Таблица 16"></div>` : '')(task.images.find(img => img.name?.includes('16'))?.blob);

        formattedText = `<div class="task-title">Задание № 16</div>
<div class="task-body">${originalText}
    <h4>Пример работы программы:</h4>${image16Html}</div><div class="task-footer">Для загрузки ответа на это задание используйте соответствующую кнопку загрузки ответов (<span class="no-italic">↑ 16</span>).<br>Рекомендуем называть файл номером вашего регистрационного бланка.</div>`;
    }
    
    if (taskText) taskText.innerHTML = formattedText;
    
    const newImages = taskText.querySelectorAll('.task-img');
    if (newImages.length === 0) {
        applyZoom();
    } else {
        let loaded = 0;
        newImages.forEach(img => {
            if (img.complete) {
                loaded++;
                if (loaded === newImages.length) applyZoom();
            } else {
                img.onload = () => {
                    loaded++;
                    if (loaded === newImages.length) applyZoom();
                };
            }
        });
    }
    
    if (taskAnswer) {
        taskAnswer.value = userAnswers[taskNumber] || '';
        updateAnswerFieldReadOnly();
    }
    
    if (prevTaskArrow) prevTaskArrow.disabled = taskNumber === 1;
    if (nextTaskArrow) nextTaskArrow.disabled = taskNumber === 16;
    
    updateFileUploadButtons();
    renderTasksGrid();
}

// ========== КОНТРОЛЬНАЯ СУММА ==========

function hasAnswer(taskNumber) {
    return userAnswers[taskNumber] && userAnswers[taskNumber].trim() !== '';
}

function generateCheckSum() {
    const checksum = Math.floor(100000 + Math.random() * 900000);
    return checksum;
}

function generateControlSum() {
    const group1 = '00';
    let has11_12 = false;
    let has13_16 = false;
    let allAnswered = true;
    
    for (let i = 1; i <= 10; i++) {
        if (!hasAnswer(i)) allAnswered = false;
    }
    
    for (let i = 11; i <= 12; i++) {
        if (hasAnswer(i)) has11_12 = true;
        else allAnswered = false;
    }
    
    for (let i = 13; i <= 16; i++) {
        if (hasAnswer(i)) has13_16 = true;
        else allAnswered = false;
    }
    
    const group2 = allAnswered ? '03' 
            : has13_16   ? '02' 
            : has11_12   ? '01' 
            : '00';

    const [group3, group4, group5] = generateCheckSum().toString().match(/.{1,2}/g);
    
    return `${group1}-${group2}-${group3}-${group4}-${group5}`;
}

function updateControlSummary() {
    if (!controlSummary) return;
    const controlsum = generateControlSum();
    controlSummary.textContent = `Контрольная сумма ответов: ${controlsum}`;
}


// ========== БЛОКИРОВКА ПОЛЯ ДЛЯ ЗАДАНИЙ 13-16 ==========
function updateAnswerFieldReadOnly() {
    if (!taskAnswer) return;
    
    if (currentTaskIndex >= 13 && currentTaskIndex <= 16) {
        taskAnswer.readOnly = true;
        taskAnswer.classList.add('task-13-16-field');
        
        if (userAnswers[currentTaskIndex]) {
            taskAnswer.value = userAnswers[currentTaskIndex];
        } else {
            taskAnswer.value = '';
        }
    } 

    else {
        taskAnswer.readOnly = false;
        taskAnswer.classList.remove('task-13-16-field');
        taskAnswer.value = userAnswers[currentTaskIndex] || '';
    }
}


// ========== ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ ДЛЯ УВЕДОМЛЕНИЙ ==========

// Создание уведомления с прогресс-баром
function createProgressNotification(title) {
    const notification = document.createElement('div');
    notification.style.cssText = `
        position: fixed;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        background: linear-gradient(135deg, #1a3a5c, #2c4a6e);
        color: white;
        padding: 30px 40px;
        border-radius: 12px;
        font-size: 18px;
        font-weight: bold;
        box-shadow: 0 10px 30px rgba(0,0,0,0.3);
        z-index: 10000;
        text-align: center;
        min-width: 300px;
        border: 1px solid #4a6a8c;
        animation: fadeIn 0.3s ease;
    `;
    
    // Добавляем стили (один раз)
    if (!document.querySelector('#progress-styles')) {
        const style = document.createElement('style');
        style.id = 'progress-styles';
        style.textContent = `
            @keyframes fadeIn { from { opacity: 0; transform: translate(-50%, -40%); } to { opacity: 1; transform: translate(-50%, -50%); } }
            @keyframes fadeOut { from { opacity: 1; transform: translate(-50%, -50%); } to { opacity: 0; transform: translate(-50%, -60%); } }
            @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
            .hourglass { display: inline-block; width: 40px; height: 40px; margin-bottom: 15px; animation: spin 2s linear infinite; }
            .progress-bar { width: 100%; height: 6px; background-color: rgba(255,255,255,0.2); border-radius: 3px; margin-top: 15px; overflow: hidden; }
            .progress-fill { height: 100%; background-color: #4CAF50; width: 0%; border-radius: 3px; transition: width 0.1s linear; }
        `;
        document.head.appendChild(style);
    }
    
    notification.innerHTML = `
        <div class="hourglass">⏳</div>
        <div>${title}</div>
        <div class="progress-bar"><div class="progress-fill" id="progressFill"></div></div>
        <div style="font-size: 14px; margin-top: 10px; opacity: 0.8;" id="fileCounter">Подготовка...</div>
    `;
    
    document.body.appendChild(notification);
    return {
        element: notification,
        progressFill: document.getElementById('progressFill'),
        fileCounter: document.getElementById('fileCounter')
    };
}

// Закрытие уведомления и показ сообщения об успехе
function finishWithSuccess(notification, style, folderPath, successMessage) {
    notification.element.style.animation = 'fadeOut 0.5s ease forwards';
    
    setTimeout(() => {
        notification.element.remove();
        if (style) style.remove();
        
        window.electronAPI.openFolder(folderPath);
        
        const successMsg = document.createElement('div');
        successMsg.style.cssText = `
            position: fixed;
            bottom: 30px;
            right: 30px;
            background-color: #4CAF50;
            color: white;
            padding: 15px 25px;
            border-radius: 8px;
            font-size: 14px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.2);
            z-index: 10000;
            animation: slideIn 0.3s ease;
        `;
        successMsg.textContent = successMessage;
        document.body.appendChild(successMsg);
        
        setTimeout(() => successMsg.remove(), 3000);
    }, 500);
}

// Получение списка файлов из ZIP
async function getZipFiles(zip) {
    const files = [];
    const zipFiles = zip.files;
    
    for (const [relativePath, zipEntry] of Object.entries(zipFiles)) {
        if (!zipEntry.dir) {
            files.push({ path: relativePath });
        }
    }
    return files;
}

// Распаковка ZIP архива по указанному пути
async function extractZipToPath(zip, targetPath, onProgress) {
    const files = await getZipFiles(zip);
    
    for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const progress = Math.round(((i + 1) / files.length) * 100);
        if (onProgress) onProgress(progress, i + 1, files.length, file.path);
        
        try {
            const fullPath = targetPath + '/' + file.path;
            const pathParts = file.path.split('/');
            let currentPath = targetPath;
            
            for (let j = 0; j < pathParts.length - 1; j++) {
                currentPath = currentPath + '/' + pathParts[j];
                await window.electronAPI.createFolder(currentPath, '');
            }
            
            const fileData = await zip.file(file.path).async('arraybuffer');
            await window.electronAPI.writeFile(fullPath, fileData);
        } catch (err) {
            console.error(`❌ Ошибка ${file.path}:`, err);
        }
    }
}


// ========== КНОПКА ДОП. ФАЙЛЫ ==========
if (demoFilesBtn) {
    demoFilesBtn.addEventListener('click', async () => {
        if (!currentVariantId) {
            alert('Сначала загружите вариант');
            return;
        }
        
        if (!currentVariant?.demofilesZip) {
            alert('В загруженном варианте не найден архив demofiles.zip');
            return;
        }
        
        try {
            const result = await window.electronAPI.selectFolder();
            if (result.canceled || !result.filePaths || !result.filePaths[0]) {
                alert('Каталог не выбран, никаких действий не производилось.');
                return;
            }
            
            const demofilesPath = result.filePaths[0];
            const notification = createProgressNotification('Извлечение файлов...');
            
            await window.electronAPI.createFolder(demofilesPath, 'demofiles');
            
            const demofilesZip = currentVariant.demofilesZip;
            const files = await getZipFiles(demofilesZip);
            
            notification.fileCounter.textContent = 'Распаковка';
            
            await extractZipToPath(demofilesZip, demofilesPath, (progress, current, total, fileName) => {
                notification.progressFill.style.width = progress + '%';
            });
            
            notification.progressFill.style.width = '100%';
            
            setTimeout(() => {
                finishWithSuccess(notification, null, demofilesPath, '✅ Файлы успешно извлечены!');
            }, 1000);
            
        } catch (error) {
            console.error('❌ Ошибка:', error);
            alert(`Ошибка распаковки: ${error.message}`);
        }
    });
}

// ========== КНОПКА ВЫГРУЗИТЬ ОТВЕТЫ ==========
if (exportFilesBtn) {
    exportFilesBtn.addEventListener('click', async () => {
        if (!currentVariantId) {
            alert('Сначала загрузите вариант');
            return;
        }
        
        const hasAnyAnswers = Object.keys(userAnswers).length > 0 || Object.keys(uploadedFiles).length > 0;
        if (!hasAnyAnswers) {
            alert('Нет ответов для выгрузки');
            return;
        }
        
        try {
            const result = await window.electronAPI.selectFolder();
            if (result.canceled || !result.filePaths || !result.filePaths[0]) {
                alert('Каталог не выбран, никаких действий не производилось.');
                return;
            }
            
            const exportPath = result.filePaths[0];
            const notification = createProgressNotification('Выгрузка ответов...');
            
            // 1. Создаём текстовый файл с ответами
            notification.fileCounter.textContent = `Создание файла с ответами...`;
            notification.progressFill.style.width = '10%';
            
            let answersContent = 'Краткие ответы (1-10):\n\n';
            for (let i = 1; i <= 10; i++) {
                answersContent += `${i}. ${userAnswers[i] || ''}\n`;
            }
            answersContent += '\nКраткие ответы (11-12):\n\n';
            for (let i = 11; i <= 12; i++) {
                answersContent += `${i}. ${userAnswers[i] || ''}\n`;
            }
            answersContent += `\nДата выгрузки: ${new Date().toLocaleString()}\n`;
            answersContent += `Номер варианта: ${currentVariantId}\n`;
            
            const answersBuffer = Buffer.from(answersContent, 'utf-8');
            await window.electronAPI.writeFile(exportPath + '/test_answers.txt', answersBuffer);
            
            // 2. Копируем файлы 13-16
            const fileList = Object.entries(uploadedFiles);
            const totalFiles = fileList.length;
            
            if (totalFiles > 0) {
                for (let i = 0; i < fileList.length; i++) {
                    const [taskKey, fileInfo] = fileList[i];
                    const progress = 10 + Math.round(((i + 1) / totalFiles) * 90);
                    notification.progressFill.style.width = progress + '%';
                    notification.fileCounter.textContent = `Копирование: ${i + 1}/${totalFiles} - ${fileInfo.originalName}`;
                    
                    try {
                        const fileData = fileInfo.data;
                        await window.electronAPI.writeFile(exportPath + '/' + fileInfo.originalName, fileData);
                    } catch (err) {
                        console.error(`❌ Ошибка копирования ${fileInfo.originalName}:`, err);
                    }
                    await new Promise(resolve => setTimeout(resolve, 50));
                }
            } else {
                notification.progressFill.style.width = '100%';
                notification.fileCounter.textContent = `Только текстовый файл`;
                await new Promise(resolve => setTimeout(resolve, 500));
            }
            
            notification.progressFill.style.width = '100%';
            notification.fileCounter.textContent = `Готово: test_answers.txt + ${totalFiles} файлов`;
            
            setTimeout(() => {
                finishWithSuccess(notification, null, exportPath, `✅ Выгружено: test_answers.txt + ${totalFiles} файлов`);
            }, 500);
            
        } catch (error) {
            console.error('❌ Ошибка при выгрузке:', error);
            alert(`Ошибка выгрузки: ${error.message}`);
        }
    });
}


// ========== ОБНОВЛЕНИЕ ТАБЛИЦЫ ФАЙЛОВ ==========
function updateFilesTable() {
    const tasks = ['13.1', '13.2', '14', '15', '16'];
    
    tasks.forEach(taskKey => {
        const row = document.querySelector(`.files-table tr[data-task="${taskKey}"]`);
        if (!row) return;
        
        const uploadedFile = uploadedFiles[taskKey];
        const hasFile = !!uploadedFile;
        
        const checkboxCell = row.querySelector('.checkbox-cell');
        const fileNameCell = row.querySelector('.file-name');
        const checksumCell = row.querySelector('.checksum');
        
        if (checkboxCell) checkboxCell.textContent = hasFile ? '☑' : '☐'; 
        if (fileNameCell) fileNameCell.textContent = hasFile ? uploadedFile.originalName : '';
        if (checksumCell) checksumCell.textContent = hasFile ? uploadedFile.checksum : '';
    });
}


// Функция переключения на инструкцию
function showInstruction() {
    if (!modeInstruction || !modeHelp) return;
    console.log('Показываем инструкцию');
    modeHelp.classList.remove('active');
    modeInstruction.classList.remove('inactive');
    helpModeActive = false;
}

// Функция переключения на справку
function showHelp() {
    if (!modeInstruction || !modeHelp) return;
    console.log('Показываем справку');
    modeHelp.classList.add('active');
    modeInstruction.classList.add('inactive');
    helpModeActive = true;
}

// ЕДИНСТВЕННЫЙ обработчик кнопки справки
if (helpBtn) {
    const newHelpBtn = helpBtn.cloneNode(true);
    helpBtn.parentNode.replaceChild(newHelpBtn, helpBtn);
    
    newHelpBtn.addEventListener('click', () => {
        console.log('Кнопка справки нажата');
        
        switchTab('br');
        
        // Небольшая задержка для завершения переключения вкладки
        setTimeout(() => {
            if (helpModeActive) showInstruction();
            else showHelp();
        }, 50);
    });
}

tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        if (btn.dataset.tab !== 'br') showInstruction();
    });
});

document.addEventListener('click', (e) => {
    const taskItem = e.target.closest('.task-number-item');
    if (taskItem && helpModeActive) showInstruction();
});

if (prevTaskArrow) {
    prevTaskArrow.addEventListener('click', () => {
        if (helpModeActive) showInstruction();
    });
}

if (nextTaskArrow) {
    nextTaskArrow.addEventListener('click', () => {
        if (helpModeActive) showInstruction();
    });
}

document.querySelectorAll('.file-upload-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        if (helpModeActive) showInstruction();
    });
});

const originalSwitchTab = switchTab;
switchTab = function(tabId) {
    originalSwitchTab(tabId);
    if (tabId === 'br') showInstruction();
};

window.switchTab = switchTab;

// ========== ИНИЦИАЛИЗАЦИЯ ==========
updateTimerDisplay();
updateAnswersCounter();
if (tasksGrid) renderTasksGrid();
updateFilesTable();
