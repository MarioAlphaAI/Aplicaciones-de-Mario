class QuizBuilder {
  constructor() {
    this.container = null;
    this.quizzes = [];
    this.activeQuiz = null;
    this.answers = {}; // questionIndex: selectedOption
    this.isEvaluated = false;
  }

  async render(container) {
    this.container = container;
    this.renderMainLayout();
    await this.loadQuizzes();
  }

  renderMainLayout() {
    this.container.innerHTML = `
      <div id="quiz-builder-workspace" class="space-y-8">
        
        <!-- Top Section: Grid 2 Column (Creator Form + History List) -->
        <div id="quizzes-dashboard" class="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          <!-- Create Form -->
          <div class="lg:col-span-5 bg-white border border-slate-200 shadow-sm rounded-2xl p-6 flex flex-col gap-5">
            <h3 class="text-base font-bold text-slate-900 flex items-center gap-2">
              <i data-lucide="sparkles" class="w-5 h-5 text-indigo-600"></i>
              Crear Nuevo Quiz con IA
            </h3>

            <div class="space-y-4">
              <div>
                <label for="quiz-title" class="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Título de la Evaluación</label>
                <input type="text" id="quiz-title" placeholder="Ej: Fundamentos de Javascript" class="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600">
              </div>

              <div>
                <div class="flex justify-between items-center mb-2">
                  <label for="quiz-num-questions" class="block text-xs font-semibold text-slate-500 uppercase tracking-wider">Número de Preguntas</label>
                  <span id="num-questions-val" class="text-sm font-bold text-indigo-600 bg-indigo-50 px-2.5 py-0.5 rounded-full">5</span>
                </div>
                <input type="range" id="quiz-num-questions" min="3" max="15" value="5" class="w-full h-1.5 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-indigo-600">
              </div>

              <div>
                <label for="quiz-notes" class="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Notas de Estudio o Apuntes</label>
                <textarea id="quiz-notes" rows="6" placeholder="Pega el contenido o tema sobre el cual la IA generará las preguntas..." class="w-full px-4 py-3 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600"></textarea>
              </div>

              <button id="generate-quiz-btn" class="w-full py-3.5 bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white font-semibold rounded-xl text-sm transition-all shadow-sm flex items-center justify-center gap-2">
                <i data-lucide="cpu" class="w-4 h-4"></i>
                Generar Quiz
              </button>
            </div>
          </div>

          <!-- History Grid -->
          <div class="lg:col-span-7 bg-white border border-slate-200 shadow-sm rounded-2xl p-6 flex flex-col">
            <h3 class="text-base font-bold text-slate-900 mb-4 flex items-center gap-2">
              <i data-lucide="history" class="w-5 h-5 text-indigo-600"></i>
              Historial de Evaluaciones
            </h3>

            <div id="quizzes-list-container" class="flex-1 overflow-y-auto max-h-[460px] space-y-3 pr-2">
              <div class="flex flex-col items-center justify-center py-12 text-slate-400">
                <i data-lucide="loader" class="w-8 h-8 animate-spin text-slate-300 mb-2"></i>
                <p class="text-sm">Cargando evaluaciones...</p>
              </div>
            </div>
          </div>

        </div>

        <!-- Simulated Active Quiz Workspace (Hidden by default) -->
        <div id="quiz-simulator" class="hidden max-w-3xl mx-auto bg-white border border-slate-200 shadow-sm rounded-2xl overflow-hidden">
          <!-- Dynamically populated when playing -->
        </div>

      </div>
    `;

    this.initMainEvents();
  }

  initMainEvents() {
    const slider = document.getElementById('quiz-num-questions');
    const sliderVal = document.getElementById('num-questions-val');
    const generateBtn = document.getElementById('generate-quiz-btn');

    if (slider && sliderVal) {
      slider.oninput = () => {
        sliderVal.textContent = slider.value;
      };
    }

    if (generateBtn) {
      generateBtn.onclick = async () => {
        const title = document.getElementById('quiz-title').value.trim();
        const numQuestions = slider.value;
        const text = document.getElementById('quiz-notes').value.trim();

        // Resolve API Key
        const apiKey = localStorage.getItem('gemini_api_key');
        if (!apiKey) {
          window.showToast('Por favor, configure su Gemini API Key en la sección de Ajustes primero.', 'warning');
          return;
        }

        if (!title || !text) {
          window.showToast('El título y las notas de estudio son requeridos.', 'warning');
          return;
        }

        generateBtn.disabled = true;
        generateBtn.innerHTML = `<i class="animate-spin mr-2 border-2 border-white border-t-transparent rounded-full w-4 h-4 inline-block"></i> Generando Preguntas...`;

        try {
          const res = await fetch('/api/quizzes/generate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text, apiKey, title, numQuestions })
          });

          if (!res.ok) {
            const errData = await res.json().catch(() => ({}));
            throw new Error(errData.error || 'Error al generar quiz.');
          }

          window.showToast('Quiz generado con éxito por la IA.', 'success');
          
          // Clear inputs
          document.getElementById('quiz-title').value = '';
          document.getElementById('quiz-notes').value = '';
          slider.value = 5;
          sliderVal.textContent = 5;

          // Reload list
          await this.loadQuizzes();
        } catch (err) {
          window.showToast(err.message, 'error');
        } finally {
          generateBtn.disabled = false;
          generateBtn.innerHTML = `<i data-lucide="cpu" class="w-4 h-4"></i> Generar Quiz`;
          if (window.lucide) window.lucide.createIcons();
        }
      };
    }
  }

  async loadQuizzes() {
    const listContainer = document.getElementById('quizzes-list-container');
    if (!listContainer) return;

    try {
      const res = await fetch('/api/quizzes');
      if (!res.ok) throw new Error('Failed to fetch quizzes list');
      this.quizzes = await res.json();

      if (this.quizzes.length === 0) {
        listContainer.innerHTML = `
          <div class="flex flex-col items-center justify-center py-16 text-slate-400">
            <div class="w-12 h-12 bg-slate-50 border border-slate-100 rounded-xl flex items-center justify-center mb-3">
              <i data-lucide="clipboard-list" class="w-6 h-6"></i>
            </div>
            <p class="text-sm font-semibold text-slate-600">No hay evaluaciones guardadas</p>
            <p class="text-xs text-slate-400 mt-1">Completa el formulario de la izquierda para generar una.</p>
          </div>
        `;
        if (window.lucide) window.lucide.createIcons();
        return;
      }

      listContainer.innerHTML = '';
      this.quizzes.forEach((quiz) => {
        const dateStr = new Date(quiz.createdAt).toLocaleDateString(undefined, {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit'
        });

        const card = document.createElement('div');
        card.className = "flex items-center justify-between p-4 border border-slate-200 hover:border-indigo-200 rounded-xl bg-slate-50/50 hover:bg-white hover:shadow-sm transition-all group";
        card.innerHTML = `
          <div class="flex items-center gap-3 min-w-0">
            <div class="w-10 h-10 bg-indigo-50 text-indigo-600 rounded-lg flex items-center justify-center shrink-0">
              <i data-lucide="help-circle" class="w-5 h-5"></i>
            </div>
            <div class="min-w-0">
              <h4 class="text-sm font-bold text-slate-800 truncate">${quiz.title}</h4>
              <p class="text-xs text-slate-400 mt-0.5">${quiz.questions.length} preguntas • ${dateStr}</p>
            </div>
          </div>
          <button class="play-quiz-btn px-3 py-1.5 bg-white border border-slate-200 text-slate-700 hover:bg-indigo-600 hover:text-white font-semibold rounded-lg text-xs transition-colors flex items-center gap-1.5 shadow-sm" data-id="${quiz.id}">
            <i data-lucide="play" class="w-3.5 h-3.5"></i>
            Iniciar
          </button>
        `;
        listContainer.appendChild(card);
      });

      // Bind Play Buttons
      listContainer.querySelectorAll('.play-quiz-btn').forEach(btn => {
        btn.onclick = () => {
          const quizId = btn.getAttribute('data-id');
          const quiz = this.quizzes.find(q => q.id === quizId);
          if (quiz) {
            this.startQuiz(quiz);
          }
        };
      });

      if (window.lucide) window.lucide.createIcons();
    } catch (err) {
      listContainer.innerHTML = `
        <div class="flex items-center gap-2 p-4 text-rose-600 bg-rose-50 border border-rose-200 rounded-xl text-sm">
          <i data-lucide="alert-triangle" class="w-5 h-5 shrink-0"></i>
          <span>${err.message}</span>
        </div>
      `;
      if (window.lucide) window.lucide.createIcons();
    }
  }

  startQuiz(quiz) {
    this.activeQuiz = quiz;
    this.answers = {};
    this.isEvaluated = false;

    // Toggle workspaces
    document.getElementById('quizzes-dashboard').classList.add('hidden');
    
    const simulator = document.getElementById('quiz-simulator');
    simulator.classList.remove('hidden');
    this.renderSimulator();
  }

  renderSimulator() {
    const simulator = document.getElementById('quiz-simulator');
    if (!simulator || !this.activeQuiz) return;

    // Generate progress bar percentage
    const answeredCount = Object.keys(this.answers).length;
    const totalCount = this.activeQuiz.questions.length;
    const progressPercent = Math.round((answeredCount / totalCount) * 100);

    let html = `
      <!-- Header -->
      <div class="p-6 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
        <div class="flex items-center gap-3">
          <button id="simulator-back-btn" class="p-2 border border-slate-200 bg-white hover:bg-slate-100 rounded-xl text-slate-600 transition-colors">
            <i data-lucide="arrow-left" class="w-4 h-4"></i>
          </button>
          <div>
            <h3 class="text-base font-bold text-slate-800">${this.activeQuiz.title}</h3>
            <p class="text-xs text-slate-400">Examen de Simulación Socrática</p>
          </div>
        </div>
        <span class="text-xs font-bold text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-full">
          ${answeredCount} de ${totalCount} Respondidas
        </span>
      </div>

      <!-- Progress Bar -->
      <div class="w-full bg-slate-100 h-1">
        <div class="bg-indigo-600 h-full transition-all duration-300" style="width: ${progressPercent}%"></div>
      </div>

      <!-- Score Banner (If evaluated) -->
      <div id="score-banner" class="hidden"></div>

      <!-- Questions content -->
      <div class="p-6 space-y-8">
    `;

    this.activeQuiz.questions.forEach((q, qIdx) => {
      const selected = this.answers[qIdx];
      
      html += `
        <div class="space-y-4 border-b border-slate-100 pb-6 last:border-b-0 last:pb-0">
          <h4 class="text-sm font-semibold text-slate-800 flex gap-2">
            <span class="text-indigo-600 font-bold">${qIdx + 1}.</span>
            ${q.question}
          </h4>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
      `;

      q.options.forEach((opt) => {
        const isSelected = selected === opt;
        
        let buttonClass = "flex items-center justify-between p-3 border rounded-xl text-xs font-medium text-slate-600 text-left hover:bg-slate-50 hover:border-slate-300 transition-all focus:outline-none";
        let iconHtml = "";

        if (isSelected) {
          buttonClass = "flex items-center justify-between p-3 border-2 border-indigo-600 bg-indigo-50 text-indigo-800 text-xs font-bold text-left transition-all focus:outline-none";
        }

        if (this.isEvaluated) {
          const isCorrect = q.correctAnswer === opt;
          if (isCorrect) {
            buttonClass = "flex items-center justify-between p-3 border-2 border-emerald-600 bg-emerald-50 text-emerald-800 text-xs font-bold text-left transition-all focus:outline-none cursor-default";
            iconHtml = `<i data-lucide="check-circle" class="w-4 h-4 text-emerald-600 shrink-0"></i>`;
          } else if (isSelected) {
            buttonClass = "flex items-center justify-between p-3 border-2 border-rose-600 bg-rose-50 text-rose-800 text-xs font-bold text-left transition-all focus:outline-none cursor-default";
            iconHtml = `<i data-lucide="x-circle" class="w-4 h-4 text-rose-600 shrink-0"></i>`;
          } else {
            buttonClass = "flex items-center justify-between p-3 border border-slate-200 text-slate-400 text-xs font-medium text-left opacity-60 cursor-default focus:outline-none";
          }
        }

        html += `
          <button class="option-btn" data-qidx="${qIdx}" data-option="${opt.replace(/"/g, '&quot;')}" ${this.isEvaluated ? 'disabled' : ''} class="${buttonClass}">
            <span class="pr-2 leading-relaxed">${opt}</span>
            ${iconHtml}
          </button>
        `;
      });

      html += `
          </div>
        </div>
      `;
    });

    // Action buttons footer
    html += `
      </div>
      
      <div class="p-6 border-t border-slate-100 flex items-center justify-between bg-slate-50">
        <div>
          ${!this.isEvaluated ? `
            <button id="evaluate-quiz-btn" class="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl text-sm transition-all shadow-sm flex items-center gap-2">
              <i data-lucide="award" class="w-4 h-4"></i>
              Evaluar Examen
            </button>
          ` : `
            <div class="flex gap-2">
              <button id="retry-quiz-btn" class="px-5 py-2.5 border border-slate-200 text-slate-700 hover:bg-slate-100 font-semibold rounded-xl text-sm transition-all flex items-center gap-2">
                <i data-lucide="rotate-ccw" class="w-4 h-4"></i>
                Reintentar
              </button>
              <button id="exit-practice-btn" class="px-5 py-2.5 bg-slate-800 hover:bg-slate-900 text-white font-semibold rounded-xl text-sm transition-all flex items-center gap-2">
                <i data-lucide="log-out" class="w-4 h-4"></i>
                Salir de práctica
              </button>
            </div>
          `}
        </div>
      </div>
    `;

    simulator.innerHTML = html;
    if (window.lucide) window.lucide.createIcons();

    this.initSimulatorEvents();
  }

  initSimulatorEvents() {
    const simulator = document.getElementById('quiz-simulator');
    
    // Select Option logic
    simulator.querySelectorAll('.option-btn').forEach(btn => {
      btn.onclick = () => {
        if (this.isEvaluated) return;
        const qIdx = parseInt(btn.getAttribute('data-qidx'), 10);
        const option = btn.getAttribute('data-option');

        this.answers[qIdx] = option;
        this.renderSimulator();
      };
    });

    // Back button
    const backBtn = document.getElementById('simulator-back-btn');
    if (backBtn) {
      backBtn.onclick = () => this.exitPractice();
    }

    // Evaluate
    const evaluateBtn = document.getElementById('evaluate-quiz-btn');
    if (evaluateBtn) {
      evaluateBtn.onclick = () => {
        const totalCount = this.activeQuiz.questions.length;
        const answeredCount = Object.keys(this.answers).length;

        if (answeredCount < totalCount) {
          window.showModal({
            title: 'Examen Incompleto',
            content: `Has respondido solo ${answeredCount} de ${totalCount} preguntas. ¿Estás seguro de que deseas calificar el examen ahora?`,
            confirmText: 'Sí, Evaluar',
            cancelText: 'Continuar respondiendo',
            onConfirm: () => {
              this.evaluateQuiz();
            }
          });
        } else {
          this.evaluateQuiz();
        }
      };
    }

    // Retry & exit
    const retryBtn = document.getElementById('retry-quiz-btn');
    if (retryBtn) {
      retryBtn.onclick = () => {
        this.answers = {};
        this.isEvaluated = false;
        this.renderSimulator();
      };
    }

    const exitBtn = document.getElementById('exit-practice-btn');
    if (exitBtn) {
      exitBtn.onclick = () => this.exitPractice();
    }

    // Render Score banner if evaluated
    if (this.isEvaluated) {
      this.displayScoreBanner();
    }
  }

  evaluateQuiz() {
    this.isEvaluated = true;
    this.renderSimulator();
  }

  displayScoreBanner() {
    const banner = document.getElementById('score-banner');
    if (!banner || !this.activeQuiz) return;

    let correctCount = 0;
    this.activeQuiz.questions.forEach((q, qIdx) => {
      if (this.answers[qIdx] === q.correctAnswer) {
        correctCount++;
      }
    });

    const totalCount = this.activeQuiz.questions.length;
    const score = Math.round((correctCount / totalCount) * 100);
    const approved = score >= 60;

    banner.classList.remove('hidden');
    if (approved) {
      banner.className = "p-5 bg-gradient-to-r from-emerald-600 to-teal-600 text-white flex flex-col md:flex-row items-center justify-between gap-4";
      banner.innerHTML = `
        <div class="flex items-center gap-3">
          <div class="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center text-white shrink-0">
            <i data-lucide="smile" class="w-6 h-6"></i>
          </div>
          <div>
            <h4 class="font-bold text-base leading-tight">¡Examen Aprobado!</h4>
            <p class="text-xs text-emerald-100">Has demostrado un excelente dominio del tema.</p>
          </div>
        </div>
        <div class="text-right">
          <span class="text-3xl font-extrabold">${score}%</span>
          <p class="text-[10px] text-emerald-100">${correctCount} correctas de ${totalCount}</p>
        </div>
      `;
    } else {
      banner.className = "p-5 bg-gradient-to-r from-rose-600 to-orange-600 text-white flex flex-col md:flex-row items-center justify-between gap-4";
      banner.innerHTML = `
        <div class="flex items-center gap-3">
          <div class="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center text-white shrink-0">
            <i data-lucide="frown" class="w-6 h-6"></i>
          </div>
          <div>
            <h4 class="font-bold text-base leading-tight">Requiere Refuerzo</h4>
            <p class="text-xs text-rose-100">Te recomendamos repasar las notas e intentar nuevamente.</p>
          </div>
        </div>
        <div class="text-right">
          <span class="text-3xl font-extrabold">${score}%</span>
          <p class="text-[10px] text-rose-100">${correctCount} correctas de ${totalCount}</p>
        </div>
      `;
    }

    if (window.lucide) window.lucide.createIcons();
  }

  exitPractice() {
    this.activeQuiz = null;
    this.answers = {};
    this.isEvaluated = false;

    // Toggle workspaces back
    document.getElementById('quiz-simulator').classList.add('hidden');
    document.getElementById('quizzes-dashboard').classList.remove('hidden');

    this.loadQuizzes();
  }

  destroy() {
    // Clean up references
  }
}
