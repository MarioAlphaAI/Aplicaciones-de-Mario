class Settings {
  constructor() {
    this.container = null;
  }

  render(container) {
    this.container = container;
    const currentKey = localStorage.getItem('gemini_api_key') || '';

    this.container.innerHTML = `
      <div class="max-w-xl mx-auto">
        <div class="bg-white border border-slate-200 shadow-sm rounded-2xl p-6 md:p-8">
          <div class="flex items-center gap-3 mb-6">
            <div class="w-10 h-10 bg-indigo-50 rounded-xl flex items-center justify-center text-indigo-600">
              <i data-lucide="key-round" class="w-5 h-5"></i>
            </div>
            <div>
              <h3 class="text-lg font-bold text-slate-900">Credenciales de Gemini</h3>
              <p class="text-xs text-slate-400">Configuración global del SDK de Inteligencia Artificial.</p>
            </div>
          </div>

          <div class="space-y-4">
            <div>
              <label for="gemini-key-input" class="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                Gemini API Key
              </label>
              <div class="relative">
                <input 
                  type="password" 
                  id="gemini-key-input" 
                  value="${currentKey}" 
                  placeholder="AIzaSy..." 
                  class="w-full pl-4 pr-11 py-3 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 transition-all font-mono"
                >
                <button 
                  type="button" 
                  id="toggle-visibility-btn" 
                  class="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 focus:outline-none"
                >
                  <i data-lucide="eye" class="w-5 h-5" id="visibility-icon"></i>
                </button>
              </div>
              <p class="text-[11px] text-slate-400 mt-2">
                Esta clave se almacena localmente en su navegador para realizar las peticiones a la API de Gemini de forma directa.
              </p>
            </div>

            <div class="flex gap-3 pt-4">
              <button 
                id="save-key-btn" 
                class="flex-1 py-3 bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white font-semibold rounded-xl text-sm transition-all shadow-sm flex items-center justify-center gap-2"
              >
                <i data-lucide="save" class="w-4 h-4"></i>
                Guardar Clave
              </button>
              <button 
                id="clear-key-btn" 
                class="px-4 py-3 border border-rose-200 text-rose-600 hover:bg-rose-50 rounded-xl text-sm font-semibold transition-all flex items-center justify-center gap-2"
              >
                <i data-lucide="trash-2" class="w-4 h-4"></i>
                Limpiar
              </button>
            </div>
          </div>
        </div>
      </div>
    `;

    this.initEvents();
  }

  initEvents() {
    const input = document.getElementById('gemini-key-input');
    const toggleBtn = document.getElementById('toggle-visibility-btn');
    const visibilityIcon = document.getElementById('visibility-icon');
    const saveBtn = document.getElementById('save-key-btn');
    const clearBtn = document.getElementById('clear-key-btn');

    if (toggleBtn && input && visibilityIcon) {
      toggleBtn.onclick = () => {
        if (input.type === 'password') {
          input.type = 'text';
          visibilityIcon.setAttribute('data-lucide', 'eye-off');
        } else {
          input.type = 'password';
          visibilityIcon.setAttribute('data-lucide', 'eye');
        }
        if (window.lucide) {
          window.lucide.createIcons();
        }
      };
    }

    if (saveBtn && input) {
      saveBtn.onclick = () => {
        const val = input.value.trim();
        if (!val) {
          window.showToast('Por favor ingrese una clave válida', 'warning');
          return;
        }

        // Save
        localStorage.setItem('gemini_api_key', val);

        // Success animation effect
        saveBtn.classList.add('bg-emerald-600', 'hover:bg-emerald-700');
        saveBtn.classList.remove('bg-indigo-600', 'hover:bg-indigo-700');
        saveBtn.innerHTML = `<i data-lucide="check" class="w-4 h-4"></i> Guardado Exitosamente`;
        if (window.lucide) {
          window.lucide.createIcons();
        }

        window.showToast('Gemini API Key guardada correctamente.', 'success');

        setTimeout(() => {
          saveBtn.classList.remove('bg-emerald-600', 'hover:bg-emerald-700');
          saveBtn.classList.add('bg-indigo-600', 'hover:bg-indigo-700');
          saveBtn.innerHTML = `<i data-lucide="save" class="w-4 h-4"></i> Guardar Clave`;
          if (window.lucide) {
            window.lucide.createIcons();
          }
        }, 2000);
      };
    }

    if (clearBtn && input) {
      clearBtn.onclick = () => {
        localStorage.removeItem('gemini_api_key');
        input.value = '';
        window.showToast('API Key eliminada localmente.', 'info');
      };
    }
  }

  destroy() {
    // No timers to tear down
  }
}
