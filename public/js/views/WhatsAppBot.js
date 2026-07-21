class WhatsAppBot {
  constructor() {
    this.container = null;
    this.activeTab = 'config'; // 'config' or 'mass-send'
    this.statusInterval = null;
    this.connectionState = 'disconnected';
    this.qrCode = '';
  }

  async render(container) {
    this.container = container;
    this.renderMainLayout();
    this.startStatusPolling();
    await this.loadConfig();
  }

  renderMainLayout() {
    this.container.innerHTML = `
      <div class="space-y-6">
        
        <!-- Workspace Tabs -->
        <div class="flex bg-slate-200/50 p-1.5 rounded-2xl max-w-md">
          <button id="wstab-config" class="flex-1 py-2.5 rounded-xl text-xs font-bold text-slate-700 bg-white shadow-sm transition-all flex items-center justify-center gap-2">
            <i data-lucide="bot" class="w-4 h-4"></i>
            Configurar IA
          </button>
          <button id="wstab-send" class="flex-1 py-2.5 rounded-xl text-xs font-bold text-slate-500 hover:text-slate-700 transition-all flex items-center justify-center gap-2">
            <i data-lucide="send" class="w-4 h-4"></i>
            Enviar Masivos
          </button>
        </div>

        <!-- 2 Column layout for Config, or 1 Col layout for Bulk Messenger -->
        <div id="whatsapp-content-area">
          <!-- Dynamic Content -->
        </div>

      </div>
    `;

    this.initMainEvents();
    this.switchTab('config');
  }

  initMainEvents() {
    const btnConfig = document.getElementById('wstab-config');
    const btnSend = document.getElementById('wstab-send');

    if (btnConfig && btnSend) {
      btnConfig.onclick = () => this.switchTab('config');
      btnSend.onclick = () => this.switchTab('mass-send');
    }
  }

  switchTab(tabName) {
    this.activeTab = tabName;
    const btnConfig = document.getElementById('wstab-config');
    const btnSend = document.getElementById('wstab-send');

    if (tabName === 'config') {
      btnConfig.className = "flex-1 py-2.5 rounded-xl text-xs font-bold text-slate-700 bg-white shadow-sm transition-all flex items-center justify-center gap-2";
      btnSend.className = "flex-1 py-2.5 rounded-xl text-xs font-bold text-slate-500 hover:text-slate-700 transition-all flex items-center justify-center gap-2";
      this.renderConfigTab();
    } else {
      btnSend.className = "flex-1 py-2.5 rounded-xl text-xs font-bold text-slate-700 bg-white shadow-sm transition-all flex items-center justify-center gap-2";
      btnConfig.className = "flex-1 py-2.5 rounded-xl text-xs font-bold text-slate-500 hover:text-slate-700 transition-all flex items-center justify-center gap-2";
      this.renderMassSendTab();
    }

    if (window.lucide) window.lucide.createIcons();
  }

  // --- TAB 1: Configurar IA ---
  renderConfigTab() {
    const contentArea = document.getElementById('whatsapp-content-area');
    contentArea.innerHTML = `
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        <!-- Left: Connection Status (QR Panel) -->
        <div class="lg:col-span-4 flex flex-col gap-6">
          <div class="bg-white border border-slate-200 shadow-sm rounded-2xl p-6 flex flex-col items-center justify-center text-center min-h-[350px]">
            <h4 class="text-sm font-bold text-slate-800 mb-4 uppercase tracking-wider">Estado de Conexión</h4>
            <div id="connection-status-panel" class="w-full flex flex-col items-center justify-center gap-4">
              <!-- Dynamically Polled QR / Connection Status -->
              <i data-lucide="loader" class="w-8 h-8 animate-spin text-slate-400"></i>
              <p class="text-xs text-slate-400">Obteniendo estado...</p>
            </div>
          </div>
        </div>

        <!-- Right: Bot Parameters Settings Form -->
        <div class="lg:col-span-8 bg-white border border-slate-200 shadow-sm rounded-2xl p-6 md:p-8 flex flex-col gap-5">
          <h3 class="text-base font-bold text-slate-900 flex items-center gap-2">
            <i data-lucide="settings-2" class="w-5 h-5 text-indigo-600"></i>
            Parámetros del Bot Autoresponder
          </h3>

          <div class="space-y-4">
            <div>
              <label for="wa-apikey" class="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Gemini API Key</label>
              <input type="password" id="wa-apikey" placeholder="Por defecto usa la clave global" class="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 font-mono">
            </div>

            <div>
              <label for="wa-kb" class="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Base de Conocimiento</label>
              <textarea id="wa-kb" rows="6" placeholder="Detalles de cursos, horarios, precios y preguntas frecuentes que el bot utilizará para responder..." class="w-full px-4 py-3 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600"></textarea>
            </div>

            <div class="border border-slate-100 rounded-xl p-4 space-y-3 bg-slate-50/50">
              <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Permisos de Auto-respuesta</label>
              
              <div class="flex items-center justify-between">
                <div class="pr-4">
                  <p class="text-xs font-semibold text-slate-800">Responder en Grupos</p>
                  <p class="text-[10px] text-slate-400">Permitir que el bot escuche y responda en chats grupales.</p>
                </div>
                <input type="checkbox" id="wa-respond-groups" class="w-4 h-4 text-indigo-600 border-slate-300 rounded focus:ring-indigo-500">
              </div>

              <div class="flex items-center justify-between border-t border-slate-100 pt-3">
                <div class="pr-4">
                  <p class="text-xs font-semibold text-slate-800">Responder en Canales</p>
                  <p class="text-[10px] text-slate-400">Permitir responder en transmisiones de canales (si aplica).</p>
                </div>
                <input type="checkbox" id="wa-respond-channels" class="w-4 h-4 text-indigo-600 border-slate-300 rounded focus:ring-indigo-500">
              </div>

              <div class="flex items-center justify-between border-t border-slate-100 pt-3">
                <div class="pr-4">
                  <p class="text-xs font-semibold text-slate-800">Modo Estricto AI</p>
                  <p class="text-[10px] text-slate-400">Si se activa, el bot responderá con una frase predefinida si la consulta no está en la Base de Conocimiento.</p>
                </div>
                <input type="checkbox" id="wa-strict-mode" class="w-4 h-4 text-indigo-600 border-slate-300 rounded focus:ring-indigo-500">
              </div>
            </div>

            <button id="save-wa-config-btn" class="w-full py-3.5 bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white font-semibold rounded-xl text-sm transition-all shadow-sm flex items-center justify-center gap-2">
              <i data-lucide="check" class="w-4 h-4"></i>
              Guardar Configuración
            </button>
          </div>
        </div>

      </div>
    `;

    this.initConfigEvents();
    this.updateConnectionStatusUI();
  }

  initConfigEvents() {
    const btnSave = document.getElementById('save-wa-config-btn');
    if (btnSave) {
      btnSave.onclick = async () => {
        let apiKey = document.getElementById('wa-apikey').value.trim();
        const kb = document.getElementById('wa-kb').value.trim();
        const respondGroups = document.getElementById('wa-respond-groups').checked;
        const respondChannels = document.getElementById('wa-respond-channels').checked;
        const strictMode = document.getElementById('wa-strict-mode').checked;

        // Fallback to global setting key if empty
        if (!apiKey) {
          apiKey = localStorage.getItem('gemini_api_key') || '';
        }

        if (!kb) {
          window.showToast('Debe ingresar un contenido para la Base de Conocimiento.', 'warning');
          return;
        }

        btnSave.disabled = true;
        btnSave.innerHTML = `<i class="animate-spin mr-2 border-2 border-white border-t-transparent rounded-full w-4 h-4 inline-block"></i> Guardando...`;

        try {
          const res = await fetch('/api/whatsapp/config', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ apiKey, kb, respondGroups, respondChannels, strictMode })
          });

          if (!res.ok) throw new Error('Error al actualizar la configuración');

          window.showToast('Configuración del bot de WhatsApp guardada exitosamente.', 'success');
        } catch (err) {
          window.showToast(err.message, 'error');
        } finally {
          btnSave.disabled = false;
          btnSave.innerHTML = `<i data-lucide="check" class="w-4 h-4"></i> Guardar Configuración`;
          if (window.lucide) window.lucide.createIcons();
        }
      };
    }
  }

  async loadConfig() {
    try {
      const res = await fetch('/api/whatsapp/config');
      if (!res.ok) return;
      const cfg = await res.json();

      const keyInput = document.getElementById('wa-apikey');
      const kbInput = document.getElementById('wa-kb');
      const groupsCheck = document.getElementById('wa-respond-groups');
      const channelsCheck = document.getElementById('wa-respond-channels');
      const strictCheck = document.getElementById('wa-strict-mode');

      if (keyInput && cfg.apiKey) keyInput.value = cfg.apiKey;
      if (kbInput && cfg.kb) kbInput.value = cfg.kb;
      if (groupsCheck) groupsCheck.checked = !!cfg.respondGroups;
      if (channelsCheck) channelsCheck.checked = !!cfg.respondChannels;
      if (strictCheck) strictCheck.checked = !!cfg.strictMode;
    } catch (e) {
      console.error(e);
    }
  }

  // --- TAB 2: Enviar Masivos ---
  renderMassSendTab() {
    const contentArea = document.getElementById('whatsapp-content-area');
    contentArea.innerHTML = `
      <div class="bg-white border border-slate-200 shadow-sm rounded-2xl p-6 md:p-8 space-y-6">
        
        <div class="flex items-center gap-3 p-4 bg-amber-50 border border-amber-200 rounded-xl text-amber-800 text-xs">
          <i data-lucide="alert-triangle" class="w-5 h-5 shrink-0 text-amber-600"></i>
          <div>
            <p class="font-bold">Advertencia de Seguridad e Intervalo Seguro</p>
            <p class="mt-0.5 text-amber-700 leading-relaxed">
              Los números deben ingresarse con el código de país (ej: 5493512345678 para Argentina, sin el + y sin espacios/guiones).
              El sistema realiza un retardo seguro de exactamente 1 segundo (1000ms) entre cada mensaje para evitar baneos de WhatsApp Web.
            </p>
          </div>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div class="space-y-4">
            <div>
              <label for="mass-numbers" class="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                Números de Destino (uno por línea)
              </label>
              <textarea id="mass-numbers" rows="6" placeholder="5493511111111&#10;5493522222222&#10;5493533333333" class="w-full px-4 py-3 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 font-mono"></textarea>
            </div>

            <div>
              <label for="mass-message" class="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                Mensaje a Enviar
              </label>
              <textarea id="mass-message" rows="5" placeholder="Hola [Alumno], te notificamos que tu evaluación ya se encuentra disponible..." class="w-full px-4 py-3 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600"></textarea>
            </div>

            <button id="start-mass-send-btn" class="w-full py-3.5 bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white font-semibold rounded-xl text-sm transition-all shadow-sm flex items-center justify-center gap-2">
              <i data-lucide="send" class="w-4 h-4"></i>
              Iniciar Envíos Masivos
            </button>
          </div>

          <!-- Console log output -->
          <div class="flex flex-col border border-slate-200 rounded-xl bg-slate-900 text-slate-200 overflow-hidden min-h-[300px]">
            <div class="bg-slate-950 px-4 py-2.5 flex justify-between items-center border-b border-slate-800">
              <span class="text-xs font-mono font-bold text-slate-400">Bitácora en Vivo</span>
              <span id="mass-progress-badge" class="text-[10px] bg-slate-800 text-slate-300 font-bold px-2 py-0.5 rounded">Detenido</span>
            </div>
            <div id="mass-console-log" class="flex-1 p-4 font-mono text-xs overflow-y-auto space-y-2 max-h-[360px]">
              <div class="text-slate-500">// Esperando que se inicien los envíos masivos...</div>
            </div>
          </div>
        </div>

      </div>
    `;

    this.initMassSendEvents();
  }

  initMassSendEvents() {
    const btnSend = document.getElementById('start-mass-send-btn');
    const txtNumbers = document.getElementById('mass-numbers');
    const txtMessage = document.getElementById('mass-message');
    const logConsole = document.getElementById('mass-console-log');
    const progressBadge = document.getElementById('mass-progress-badge');

    if (btnSend) {
      btnSend.onclick = async () => {
        if (this.connectionState !== 'connected') {
          window.showToast('WhatsApp no está conectado. Vaya a Configurar IA para sincronizar el código QR.', 'warning');
          return;
        }

        const numbers = txtNumbers.value.split('\n').map(n => n.trim()).filter(n => n.length > 0);
        const message = txtMessage.value.trim();

        if (numbers.length === 0 || !message) {
          window.showToast('Debe ingresar al menos un número y redactar un mensaje.', 'warning');
          return;
        }

        // Lock UI
        btnSend.disabled = true;
        btnSend.innerHTML = `<i class="animate-spin mr-2 border-2 border-white border-t-transparent rounded-full w-4 h-4 inline-block"></i> Enviando...`;
        
        progressBadge.className = "text-[10px] bg-indigo-600 text-white font-bold px-2 py-0.5 rounded";
        progressBadge.textContent = `Enviando 0/${numbers.length}`;
        
        logConsole.innerHTML = `<div class="text-indigo-400">[SISTEMA] Iniciando envíos masivos con retardo seguro de 1s...</div>`;

        try {
          // Perform bulk fetch endpoint
          const res = await fetch('/api/whatsapp/send', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ numbers, message })
          });

          const data = await res.json();
          if (!res.ok) {
            throw new Error(data.error || 'Error al ejecutar envío masivo');
          }

          // Output results log
          logConsole.innerHTML = '';
          let successes = 0;
          let failures = 0;

          data.results.forEach((resItem) => {
            const timeStr = new Date().toLocaleTimeString();
            const logItem = document.createElement('div');
            
            if (resItem.status === 'success') {
              successes++;
              logItem.className = "text-emerald-400";
              logItem.textContent = `[${timeStr}] ÉXITO: Mensaje enviado correctamente a ${resItem.number}`;
            } else {
              failures++;
              logItem.className = "text-rose-400";
              logItem.textContent = `[${timeStr}] ERROR: No se pudo enviar a ${resItem.number} (${resItem.error})`;
            }
            logConsole.appendChild(logItem);
          });

          // Final update
          progressBadge.className = "text-[10px] bg-emerald-600 text-white font-bold px-2 py-0.5 rounded";
          progressBadge.textContent = `Completado: ${successes} Éxito / ${failures} Fallas`;
          window.showToast('Envío masivo completado.', 'success');
        } catch (err) {
          logConsole.innerHTML += `<div class="text-rose-500">[ERROR] Falló la operación masiva: ${err.message}</div>`;
          progressBadge.className = "text-[10px] bg-rose-600 text-white font-bold px-2 py-0.5 rounded";
          progressBadge.textContent = 'Fallo';
          window.showToast(err.message, 'error');
        } finally {
          btnSend.disabled = false;
          btnSend.innerHTML = `<i data-lucide="send" class="w-4 h-4"></i> Iniciar Envíos Masivos`;
          if (window.lucide) window.lucide.createIcons();
        }
      };
    }
  }

  // --- POLLING LOGIC & DYNAMIC UI UPDATES ---
  startStatusPolling() {
    // Poll immediately
    this.pollStatus();
    // Setup interval
    this.statusInterval = setInterval(() => this.pollStatus(), 3000);
  }

  async pollStatus() {
    try {
      const res = await fetch('/api/whatsapp/status');
      if (!res.ok) throw new Error('Status server connection error');
      const data = await res.json();

      this.connectionState = data.status;
      this.qrCode = data.qr;

      this.updateConnectionStatusUI();
    } catch (e) {
      console.error('WhatsApp status poll error:', e);
      this.connectionState = 'disconnected';
      this.updateConnectionStatusUI();
    }
  }

  updateConnectionStatusUI() {
    const statusPanel = document.getElementById('connection-status-panel');
    if (!statusPanel) return;

    if (this.connectionState === 'connected') {
      statusPanel.innerHTML = `
        <div class="w-16 h-16 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center shadow-inner mb-2 animate-bounce">
          <i data-lucide="check-circle" class="w-10 h-10"></i>
        </div>
        <div>
          <span class="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
            Conectado
          </span>
        </div>
        <p class="text-xs text-slate-500 max-w-[200px] mt-2 leading-relaxed">
          El bot de auto-respuestas y el módulo de envíos masivos se encuentran en línea y listos.
        </p>
      `;
    } else if (this.connectionState === 'qr') {
      statusPanel.innerHTML = `
        <p class="text-xs text-slate-600 font-bold mb-1">Escanee el código QR para vincular</p>
        <p class="text-[10px] text-slate-400 mb-4 max-w-[200px]">Abre WhatsApp en tu teléfono, ve a Dispositivos vinculados y escanea el código.</p>
        <div class="p-4 bg-white border border-slate-100 rounded-2xl shadow-sm">
          <img src="${this.qrCode}" alt="WhatsApp QR Code" class="w-48 h-48 block">
        </div>
      `;
    } else if (this.connectionState === 'connecting') {
      statusPanel.innerHTML = `
        <div class="relative flex items-center justify-center mb-4">
          <div class="w-12 h-12 rounded-full border-4 border-indigo-100 border-t-indigo-600 animate-spin"></div>
        </div>
        <p class="text-xs font-bold text-slate-700">Inicializando Cliente</p>
        <p class="text-[10px] text-slate-400 max-w-[180px] mt-1 leading-relaxed">Arrancando Puppeteer y cargando credenciales de sesión local...</p>
      `;
    } else {
      statusPanel.innerHTML = `
        <div class="w-12 h-12 bg-slate-100 text-slate-400 rounded-full flex items-center justify-center mb-2">
          <i data-lucide="wifi-off" class="w-6 h-6"></i>
        </div>
        <p class="text-xs font-bold text-slate-700">Desconectado</p>
        <p class="text-[10px] text-slate-400 max-w-[180px] mt-1 leading-relaxed">El bot de WhatsApp está fuera de línea. Reintentando iniciar conexión...</p>
      `;
    }

    if (window.lucide) window.lucide.createIcons();
  }

  destroy() {
    if (this.statusInterval) {
      clearInterval(this.statusInterval);
    }
  }
}
