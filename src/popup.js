/**
 * Popup Controller
 * Gerencia a interface do popup da extensão CodeMirror Resizer
 */

class PopupController {
    constructor() {
        this.toggleEnabled = document.getElementById('toggleEnabled');
        this.fontSizeValue = document.getElementById('fontSizeValue');
        this.decreaseFont = document.getElementById('decreaseFont');
        this.increaseFont = document.getElementById('increaseFont');
        this.status = document.getElementById('status');
        this.currentFontSize = 14;
        this.minFontSize = 8;
        this.maxFontSize = 32;
        
        this.init();
    }

    async init() {
        await this.loadCurrentState();
        this.attachEventListeners();
    }

    async loadCurrentState() {
        try {
            const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
            
            if (tab && tab.url && (tab.url.startsWith('chrome://') || 
                           tab.url.startsWith('about:') || 
                           tab.url.startsWith('edge://') ||
                           tab.url.startsWith('chrome-extension://'))) {
                this.updateStatus('Página não suportada', 'inactive');
                this.loadFromStorage();
                return;
            }
            
            chrome.tabs.sendMessage(tab.id, { action: 'getState' }, (response) => {
                if (chrome.runtime.lastError) {
                    this.loadFromStorage();
                    this.updateStatus('Recarregue a página', 'inactive');
                    return;
                }
                
                if (response) {
                    this.toggleEnabled.checked = response.enabled;
                    this.currentFontSize = response.fontSize;
                    this.updateFontSizeDisplay();
                    this.updateStatus(
                        response.enabled ? 'Extensão Ativa' : 'Extensão Desativada',
                        response.enabled ? 'active' : 'inactive'
                    );
                } else {
                    this.loadFromStorage();
                }
            });
        } catch (error) {
            console.error('Erro ao carregar estado:', error);
            this.loadFromStorage();
            this.updateStatus('Configurações carregadas', 'inactive');
        }
    }

    async loadFromStorage() {
        try {
            const settings = await chrome.storage.sync.get(['enabled', 'fontSize']);
            this.toggleEnabled.checked = settings.enabled !== false;
            this.currentFontSize = settings.fontSize || 14;
            this.updateFontSizeDisplay();
        } catch (error) {
            console.error('Erro ao carregar do storage:', error);
        }
    }

    updateFontSizeDisplay() {
        this.fontSizeValue.textContent = this.currentFontSize;
        this.decreaseFont.disabled = this.currentFontSize <= this.minFontSize;
        this.increaseFont.disabled = this.currentFontSize >= this.maxFontSize;
    }

    attachEventListeners() {
        this.toggleEnabled.addEventListener('change', async (e) => {
            const enabled = e.target.checked;
            await this.sendMessage('toggleEnabled', { enabled });
            this.updateStatus(
                enabled ? 'Extensão Ativa' : 'Extensão Desativada',
                enabled ? 'active' : 'inactive'
            );
        });

        this.decreaseFont.addEventListener('click', async () => {
            if (this.currentFontSize > this.minFontSize) {
                this.currentFontSize--;
                this.updateFontSizeDisplay();
                await this.sendMessage('updateFontSize', { fontSize: this.currentFontSize });
            }
        });

        this.increaseFont.addEventListener('click', async () => {
            if (this.currentFontSize < this.maxFontSize) {
                this.currentFontSize++;
                this.updateFontSizeDisplay();
                await this.sendMessage('updateFontSize', { fontSize: this.currentFontSize });
            }
        });
    }

    async sendMessage(action, data) {
        try {
            const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
            
            if (tab && tab.url && (tab.url.startsWith('chrome://') || 
                           tab.url.startsWith('about:') || 
                           tab.url.startsWith('edge://') ||
                           tab.url.startsWith('chrome-extension://'))) {
                await this.saveToStorage(data);
                return;
            }
            
            chrome.tabs.sendMessage(tab.id, { action, ...data }, async (response) => {
                if (chrome.runtime.lastError) {
                    await this.saveToStorage(data);
                    return;
                }
                
                if (response && response.error) {
                    console.error('Erro na resposta:', response.error);
                }
            });
        } catch (error) {
            console.error('Erro ao enviar mensagem:', error);
            await this.saveToStorage(data);
        }
    }

    async saveToStorage(data) {
        try {
            if (data.enabled !== undefined) {
                await chrome.storage.sync.set({ enabled: data.enabled });
            }
            if (data.fontSize !== undefined) {
                await chrome.storage.sync.set({ fontSize: data.fontSize });
            }
        } catch (error) {
            console.error('Erro ao salvar no storage:', error);
        }
    }

    updateStatus(message, className) {
        this.status.textContent = message;
        this.status.className = `status ${className}`;
    }
}

document.addEventListener('DOMContentLoaded', () => {
    new PopupController();
});
