export function createToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    
    const colors = {
        success: 'bg-emerald-500/20 border-emerald-500/50 text-emerald-200',
        error: 'bg-rose-500/20 border-rose-500/50 text-rose-200',
        info: 'bg-blue-500/20 border-blue-500/50 text-blue-200'
    };

    toast.className = `px-6 py-3 rounded-full border backdrop-blur-xl shadow-2xl mb-4 pointer-events-auto transition-all duration-500 opacity-0 translate-y-4 flex items-center gap-3 ${colors[type]}`;
    toast.innerHTML = `
        <span class="text-sm font-medium">${message}</span>
    `;
    
    container.appendChild(toast);
    

    setTimeout(() => {
        toast.classList.remove('opacity-0', 'translate-y-4');
    }, 10);

    setTimeout(() => {
        toast.classList.add('opacity-0', 'translate-y-[-20px]');
        setTimeout(() => toast.remove(), 500);
    }, 3000);
}

export function updateRowStatus(el, status, text) {
    const chip = el.querySelector('.status-chip');
    chip.className = `status-chip ${status}`;
    chip.textContent = text;
    
    if (status === 'processing') {
        chip.classList.add('pulse');
    } else {
        chip.classList.remove('pulse');
    }
}
