import { processFile } from './processor.js';
import { createToast, updateRowStatus } from './utils.js';

let directoryHandle = null;
const filesToProcess = new Map(); // handle -> state

const elBtnOpen = document.getElementById('btn-open');
const elBtnChange = document.getElementById('btn-change-dir');
const elBtnRename = document.getElementById('btn-rename-all');
const elFileList = document.getElementById('file-list');
const elEmpty = document.getElementById('empty-state');
const elCount = document.getElementById('file-count');
const elDirName = document.getElementById('current-dir');
const elHeaderFolder = document.getElementById('folder-info');


pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js';

elBtnOpen.addEventListener('click', selectDirectory);
elBtnChange.addEventListener('click', selectDirectory);
elBtnRename.addEventListener('click', renameAllFiles);

async function selectDirectory() {
    try {
        directoryHandle = await window.showDirectoryPicker({
            mode: 'readwrite'
        });
        
        elDirName.textContent = directoryHandle.name;
        elHeaderFolder.classList.remove('hidden');
        elEmpty.classList.add('hidden');
        elFileList.innerHTML = '';
        filesToProcess.clear();
        
        let count = 0;
        for await (const entry of directoryHandle.values()) {
            if (entry.kind === 'file' && entry.name.toLowerCase().endsWith('.pdf')) {
                addFileToList(entry);
                count++;
            }
        }
        
        elCount.textContent = count;
        elBtnRename.disabled = count === 0;
        lucide.createIcons();
        

        startAnalysis();
        
    } catch (err) {
        if (err.name !== 'AbortError') {
            console.error(err);
            createToast('无法访问文件夹或权限被拒绝', 'error');
        }
    }
}

function addFileToList(handle) {
    const row = document.createElement('div');
    row.className = 'file-row';
    // 使用时间戳和随机数生成唯一ID，避免使用btoa()函数
    row.id = `file-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
    
    row.innerHTML = `
        <div class="flex justify-center">
            <i data-lucide="file-text" class="w-5 h-5 text-slate-500"></i>
        </div>
        <div class="overflow-hidden">
            <p class="text-sm truncate text-slate-200" title="${handle.name}">${handle.name}</p>
        </div>
        <div class="text-center">
            <span class="status-chip pending">等待解析</span>
        </div>
        <div class="text-sm font-mono text-blue-300 text-center amount-val">-</div>
        <div class="text-sm text-slate-400 truncate new-name-val">-</div>
    `;
    
    elFileList.appendChild(row);
    filesToProcess.set(handle, { status: 'pending', result: null, el: row });
}

async function startAnalysis() {
    for (const [handle, state] of filesToProcess) {
        updateRowStatus(state.el, 'processing', '解析中...');
        try {
            const file = await handle.getFile();
            const result = await processFile(file);
            
            state.result = result;
            state.status = 'ready';
            
            const amountEl = state.el.querySelector('.amount-val');
            const newNameEl = state.el.querySelector('.new-name-val');
            
            amountEl.textContent = `¥${result.amount}`;
            newNameEl.textContent = `${result.amount}_${result.category}.pdf`;
            
            updateRowStatus(state.el, 'success', '就绪');
        } catch (err) {
            console.error(err);
            updateRowStatus(state.el, 'error', '解析失败');
        }
    }
}

async function renameAllFiles() {
    elBtnRename.disabled = true;
    elBtnRename.innerHTML = `<i data-lucide="loader-2" class="animate-spin"></i> 重命名中...`;
    lucide.createIcons();

    let successCount = 0;
    const usedNames = new Set();

    for (const [handle, state] of filesToProcess) {
        if (state.status !== 'ready') continue;

        try {
            const { amount, category } = state.result;
            let baseName = `${amount}_${category}`;
            let finalName = `${baseName}.pdf`;
            

            let counter = 1;
            while (usedNames.has(finalName)) {
                finalName = `${baseName}_${counter}.pdf`;
                counter++;
            }
            usedNames.add(finalName);


            await handle.move(finalName);
            
            updateRowStatus(state.el, 'success', '已完成');
            state.el.classList.add('opacity-50');
            successCount++;
        } catch (err) {
            console.error(err);
            updateRowStatus(state.el, 'error', '重命名失败');
        }
    }

    createToast(`成功重命名 ${successCount} 个文件`, 'success');
    elBtnRename.innerHTML = `<i data-lucide="check" class="text-green-400"></i> 操作完成`;
    elBtnRename.classList.replace('from-blue-600', 'from-emerald-600');
    lucide.createIcons();
}


lucide.createIcons();
