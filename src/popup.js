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
        this.updateCard = document.getElementById('updateCard');
        this.updateVersionBadge = document.getElementById('updateVersionBadge');
        this.updateDesc = document.getElementById('updateDesc');
        this.btnDownloadUpdate = document.getElementById('btnDownloadUpdate');
        this.btnCheckUpdate = document.getElementById('btnCheckUpdate');
        this.versionDisplay = document.getElementById('versionDisplay');

        this.currentFontSize = 14;
        this.minFontSize = 8;
        this.maxFontSize = 32;

        this.init();
    }

    async init() {
        this.displayManifestVersion();
        await this.checkStoredUpdates();
        await this.loadCurrentState();
        this.attachEventListeners();
    }

    displayManifestVersion() {
        const manifest = chrome.runtime.getManifest();
        if (this.versionDisplay) {
            this.versionDisplay.textContent = `v${manifest.version} - Feito com IA`;
        }
    }

    async checkStoredUpdates() {
        chrome.storage.local.get(['updateAvailable', 'latestVersion', 'releaseNotes', 'updateDismissed'], (data) => {
            if (data.updateAvailable && !data.updateDismissed) {
                this.showUpdateCard(data.latestVersion, data.releaseNotes);
            }
        });
    }

    showUpdateCard(version, notes) {
        if (!this.updateCard) return;
        this.updateVersionBadge.textContent = `v${version}`;
        if (notes) {
            this.updateDesc.textContent = notes.length > 120 ? notes.substring(0, 120) + '...' : notes;
        }
        this.updateCard.classList.add('visible');
    }

    attachEventListeners() {
        if (this.toggleEnabled) {
            this.toggleEnabled.addEventListener('change', async (e) => {
                const enabled = e.target.checked;
                await this.sendMessage('toggleEnabled', { enabled });
                this.updateStatus(
                    enabled ? 'Extensão Ativa' : 'Extensão Desativada',
                    enabled ? 'active' : 'inactive'
                );
            });
        }

        if (this.decreaseFont) {
            this.decreaseFont.addEventListener('click', async () => {
                if (this.currentFontSize > this.minFontSize) {
                    this.currentFontSize--;
                    this.updateFontSizeDisplay();
                    await this.sendMessage('updateFontSize', { fontSize: this.currentFontSize });
                }
            });
        }

        if (this.increaseFont) {
            this.increaseFont.addEventListener('click', async () => {
                if (this.currentFontSize < this.maxFontSize) {
                    this.currentFontSize++;
                    this.updateFontSizeDisplay();
                    await this.sendMessage('updateFontSize', { fontSize: this.currentFontSize });
                }
            });
        }

        if (this.btnCheckUpdate) {
            this.btnCheckUpdate.addEventListener('click', () => {
                this.btnCheckUpdate.textContent = 'Verificando...';
                chrome.runtime.sendMessage({ action: 'checkUpdate' }, (res) => {
                    this.btnCheckUpdate.textContent = 'Verificar atualizações';
                    if (res && res.hasUpdate) {
                        this.showUpdateCard(res.latest, res.releaseNotes);
                    } else {
                        alert('Você já está com a versão mais recente instalada!');
                    }
                });
            });
        }

        if (this.btnDownloadUpdate) {
            this.btnDownloadUpdate.addEventListener('click', () => {
                this.btnDownloadUpdate.disabled = true;
                this.btnDownloadUpdate.textContent = 'Baixando...';
                chrome.runtime.sendMessage({ action: 'downloadUpdate' }, (res) => {
                    if (res && res.success) {
                        this.btnDownloadUpdate.textContent = 'Download Concluído! (.zip)';
                        setTimeout(() => {
                            if (this.updateCard) this.updateCard.classList.remove('visible');
                        }, 2500);
                    } else {
                        alert('Erro ao baixar: ' + (res?.message || 'Falha desconhecida'));
                        this.btnDownloadUpdate.disabled = false;
                        this.btnDownloadUpdate.textContent = 'Baixar Atualização (.zip)';
                    }
                });
            });
        }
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
            if (this.toggleEnabled) this.toggleEnabled.checked = settings.enabled !== false;
            this.currentFontSize = settings.fontSize || 14;
            this.updateFontSizeDisplay();
        } catch (error) {
            console.error('Erro ao carregar do storage:', error);
        }
    }

    updateFontSizeDisplay() {
        if (this.fontSizeValue) this.fontSizeValue.textContent = this.currentFontSize;
        if (this.decreaseFont) this.decreaseFont.disabled = this.currentFontSize <= this.minFontSize;
        if (this.increaseFont) this.increaseFont.disabled = this.currentFontSize >= this.maxFontSize;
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
        if (this.status) {
            this.status.textContent = message;
            this.status.className = `status ${className}`;
        }
    }
}

document.addEventListener('DOMContentLoaded', () => {
    new PopupController();
});
