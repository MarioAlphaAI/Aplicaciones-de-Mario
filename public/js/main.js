// Router and View Management
class Router {
  constructor() {
    this.routes = {
      certificates: CertGenerator,
      quizzes: QuizBuilder,
      whatsapp: WhatsAppBot,
      settings: Settings
    };
    this.currentView = null;
    this.appContainer = document.getElementById('app');
    this.viewTitle = document.getElementById('view-title');

    window.addEventListener('hashchange', () => this.handleRoute());
    window.addEventListener('DOMContentLoaded', () => this.handleRoute());
  }

  handleRoute() {
    const hash = window.location.hash.replace('#', '') || 'certificates';
    const ViewClass = this.routes[hash];

    if (!ViewClass) {
      window.location.hash = 'certificates';
      return;
    }

    // Teardown current view
    if (this.currentView) {
      if (typeof this.currentView.destroy === 'function') {
        this.currentView.destroy();
      }
      this.appContainer.innerHTML = '';
    }

    // Update navigation styles
    this.updateNavigation(hash);

    // Set view title
    const titles = {
      certificates: 'Generador de Certificados',
      quizzes: 'Generador de Quizzes con IA',
      whatsapp: 'WhatsApp AI Bot & Envío Masivo',
      settings: 'Configuración de Credenciales'
    };
    this.viewTitle.textContent = titles[hash] || 'DxSTech Edu';

    // Instantiate and render new view
    this.currentView = new ViewClass();
    this.currentView.render(this.appContainer);

    // Refresh icons
    if (window.lucide) {
      window.lucide.createIcons();
    }
  }

  updateNavigation(activeRoute) {
    // Sidebar nav items
    document.querySelectorAll('.nav-item').forEach(el => {
      const route = el.getAttribute('data-route');
      if (route === activeRoute) {
        el.classList.add('bg-indigo-50', 'text-indigo-600');
        el.classList.remove('text-slate-600');
      } else {
        el.classList.remove('bg-indigo-50', 'text-indigo-600');
        el.classList.add('text-slate-600');
      }
    });

    // Mobile nav items
    document.querySelectorAll('.nav-item-mobile').forEach(el => {
      const route = el.getAttribute('data-route');
      if (route === activeRoute) {
        el.classList.add('text-indigo-600');
        el.classList.remove('text-slate-400');
      } else {
        el.classList.remove('text-indigo-600');
        el.classList.add('text-slate-400');
      }
    });
  }
}

// Global UI Notifications and Modals
window.showToast = function(message, type = 'info') {
  const container = document.getElementById('toasts-container');
  if (!container) return;

  const colors = {
    success: 'bg-emerald-600 text-white',
    error: 'bg-rose-600 text-white',
    info: 'bg-slate-800 text-white',
    warning: 'bg-amber-500 text-white'
  };

  const icons = {
    success: 'check-circle',
    error: 'alert-triangle',
    info: 'info',
    warning: 'alert-circle'
  };

  const toast = document.createElement('div');
  toast.className = `flex items-center gap-3 px-4 py-3 rounded-xl shadow-lg border border-white/10 pointer-events-auto transition-all duration-300 transform translate-y-2 opacity-0 ${colors[type] || colors.info}`;
  
  toast.innerHTML = `
    <i data-lucide="${icons[type] || 'info'}" class="w-5 h-5 shrink-0"></i>
    <span class="text-sm font-medium">${message}</span>
  `;

  container.appendChild(toast);
  if (window.lucide) {
    window.lucide.createIcons();
  }

  // Trigger animation
  setTimeout(() => {
    toast.classList.remove('translate-y-2', 'opacity-0');
  }, 10);

  // Auto remove
  setTimeout(() => {
    toast.classList.add('translate-y-2', 'opacity-0');
    setTimeout(() => toast.remove(), 300);
  }, 3500);
};

window.showModal = function({ title, content, confirmText = 'Aceptar', cancelText = 'Cancelar', onConfirm, onCancel }) {
  const modal = document.getElementById('global-modal');
  const modalContent = document.getElementById('global-modal-content');
  if (!modal || !modalContent) return;

  modalContent.innerHTML = `
    <div class="p-6">
      <div class="flex items-center gap-3 mb-4">
        <div class="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-600 shrink-0">
          <i data-lucide="help-circle" class="w-6 h-6"></i>
        </div>
        <h3 class="text-lg font-bold text-slate-900">${title}</h3>
      </div>
      <div class="text-slate-600 text-sm mb-6 leading-relaxed">
        ${content}
      </div>
      <div class="flex justify-end gap-3">
        <button id="modal-cancel-btn" class="px-4 py-2 border border-slate-200 text-slate-700 font-semibold rounded-xl text-sm hover:bg-slate-50 transition-colors">
          ${cancelText}
        </button>
        <button id="modal-confirm-btn" class="px-4 py-2 bg-indigo-600 text-white font-semibold rounded-xl text-sm hover:bg-indigo-700 transition-colors shadow-sm">
          ${confirmText}
        </button>
      </div>
    </div>
  `;

  if (window.lucide) {
    window.lucide.createIcons();
  }

  modal.classList.remove('hidden');
  modal.classList.add('flex');
  setTimeout(() => {
    modalContent.classList.remove('scale-95');
  }, 10);

  const closeModal = () => {
    modalContent.classList.add('scale-95');
    setTimeout(() => {
      modal.classList.remove('flex');
      modal.classList.add('hidden');
    }, 150);
  };

  document.getElementById('modal-cancel-btn').onclick = () => {
    closeModal();
    if (typeof onCancel === 'function') onCancel();
  };

  document.getElementById('modal-confirm-btn').onclick = () => {
    closeModal();
    if (typeof onConfirm === 'function') onConfirm();
  };
};

// Initialize App
const appRouter = new Router();
window.appRouter = appRouter;
