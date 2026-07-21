class CertGenerator {
  constructor() {
    this.container = null;
    this.templateImage = null; // HTMLImageElement
    this.templateBlob = null;  // JPEG Blob at 85%
    this.selectedX = 50;       // Percentage 0-100
    this.selectedY = 50;       // Percentage 0-100
    this.fontSize = 32;
    this.textColor = '#1e293b';
    this.studentNames = [];
    this.pasteHandler = null;
  }

  render(container) {
    this.container = container;
    this.container.innerHTML = `
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        <!-- Left Panel: Template Canvas Editor -->
        <div class="lg:col-span-7 flex flex-col gap-6">
          <div class="bg-white border border-slate-200 shadow-sm rounded-2xl p-6">
            <h3 class="text-base font-bold text-slate-900 mb-4 flex items-center gap-2">
              <i data-lucide="image" class="w-5 h-5 text-indigo-600"></i>
              1. Plantilla del Certificado
            </h3>

            <!-- Dropzone -->
            <div id="dropzone" class="border-2 border-dashed border-slate-200 hover:border-indigo-500 rounded-2xl p-8 flex flex-col items-center justify-center cursor-pointer transition-all bg-slate-50/50 group min-h-[220px]">
              <div class="w-12 h-12 bg-white border border-slate-100 rounded-xl flex items-center justify-center text-slate-400 group-hover:text-indigo-600 transition-colors shadow-sm mb-4">
                <i data-lucide="upload-cloud" class="w-6 h-6"></i>
              </div>
              <p class="text-sm font-semibold text-slate-700">Arrastra tu plantilla aquí</p>
              <p class="text-xs text-slate-400 mt-1">Soporta PNG, JPG o pegar desde el portapapeles (Ctrl+V)</p>
              <input type="file" id="template-input" accept="image/png, image/jpeg" class="hidden">
            </div>

            <!-- Canvas Editor Workspace (Hidden until template uploaded) -->
            <div id="canvas-workspace" class="hidden flex flex-col gap-4 mt-4">
              <div class="relative overflow-auto border border-slate-200 rounded-xl max-h-[450px] bg-slate-900 flex justify-center items-center">
                <canvas id="editor-canvas" class="cursor-crosshair max-w-full block"></canvas>
              </div>
              <div class="grid grid-cols-2 md:grid-cols-4 gap-3">
                <div>
                  <label class="block text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1">X (%)</label>
                  <input type="number" id="coord-x" value="50" min="0" max="100" class="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-indigo-600">
                </div>
                <div>
                  <label class="block text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1">Y (%)</label>
                  <input type="number" id="coord-y" value="50" min="0" max="100" class="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-indigo-600">
                </div>
                <div>
                  <label class="block text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1">Tamaño Texto</label>
                  <input type="number" id="font-size" value="32" min="10" max="150" class="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-indigo-600">
                </div>
                <div>
                  <label class="block text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1">Color Texto</label>
                  <input type="color" id="text-color" value="#1e293b" class="w-full h-[38px] p-1 border border-slate-200 rounded-xl cursor-pointer">
                </div>
              </div>
              <p class="text-[11px] text-slate-400">Haz clic o arrastra sobre la plantilla para posicionar dinámicamente el nombre del alumno.</p>
            </div>

          </div>
        </div>

        <!-- Right Panel: Student List Upload & Execution -->
        <div class="lg:col-span-5 flex flex-col gap-6">
          <div class="bg-white border border-slate-200 shadow-sm rounded-2xl p-6">
            <h3 class="text-base font-bold text-slate-900 mb-4 flex items-center gap-2">
              <i data-lucide="users" class="w-5 h-5 text-indigo-600"></i>
              2. Listado de Alumnos
            </h3>

            <!-- Tabs -->
            <div class="flex border-b border-slate-200 mb-4">
              <button id="tab-text" class="flex-1 pb-3 text-sm font-semibold border-b-2 border-indigo-600 text-indigo-600">
                Texto Manual
              </button>
              <button id="tab-excel" class="flex-1 pb-3 text-sm font-semibold border-b-2 border-transparent text-slate-400 hover:text-slate-600">
                Importar Excel
              </button>
            </div>

            <!-- Tab Content: Manual Text -->
            <div id="content-text" class="space-y-4">
              <div>
                <label class="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Ingresa nombres (uno por línea)</label>
                <textarea id="names-textarea" rows="8" placeholder="Juan Pérez&#10;María Gómez&#10;Carlos Rodríguez" class="w-full px-4 py-3 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 font-mono"></textarea>
              </div>
            </div>

            <!-- Tab Content: Excel -->
            <div id="content-excel" class="hidden space-y-4">
              <div id="excel-dropzone" class="border-2 border-dashed border-slate-200 hover:border-indigo-500 rounded-xl p-6 flex flex-col items-center justify-center cursor-pointer transition-all bg-slate-50/50">
                <i data-lucide="file-spreadsheet" class="w-8 h-8 text-slate-400 mb-2"></i>
                <p class="text-xs font-medium text-slate-700">Arrastra tu archivo .xlsx o .xls aquí</p>
                <input type="file" id="excel-input" accept=".xlsx, .xls" class="hidden">
              </div>
              <div id="excel-column-selector" class="hidden space-y-2">
                <label class="block text-xs font-semibold text-slate-500 uppercase tracking-wider">Seleccionar columna de nombres</label>
                <select id="excel-column" class="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-indigo-600"></select>
                <p class="text-[11px] text-slate-400" id="excel-preview-text"></p>
              </div>
            </div>

            <div class="pt-4 border-t border-slate-100 mt-6">
              <button id="generate-btn" class="w-full py-3.5 bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white font-semibold rounded-xl text-sm transition-all shadow-sm flex items-center justify-center gap-2">
                <i data-lucide="download" class="w-4 h-4"></i>
                Generar y Descargar ZIP
              </button>
            </div>

          </div>
        </div>

      </div>
    `;

    this.initEvents();
  }

  initEvents() {
    const dropzone = document.getElementById('dropzone');
    const templateInput = document.getElementById('template-input');
    const canvasWorkspace = document.getElementById('canvas-workspace');
    const generateBtn = document.getElementById('generate-btn');

    // Controls
    const coordXInput = document.getElementById('coord-x');
    const coordYInput = document.getElementById('coord-y');
    const fontSizeInput = document.getElementById('font-size');
    const textColorInput = document.getElementById('text-color');

    // Tabs
    const tabText = document.getElementById('tab-text');
    const tabExcel = document.getElementById('tab-excel');
    const contentText = document.getElementById('content-text');
    const contentExcel = document.getElementById('content-excel');

    // Excel items
    const excelDropzone = document.getElementById('excel-dropzone');
    const excelInput = document.getElementById('excel-input');
    const excelColumnSelector = document.getElementById('excel-column-selector');
    const excelColumn = document.getElementById('excel-column');
    const excelPreviewText = document.getElementById('excel-preview-text');
    let excelRows = [];

    // Tab switcher
    tabText.onclick = () => {
      tabText.className = "flex-1 pb-3 text-sm font-semibold border-b-2 border-indigo-600 text-indigo-600";
      tabExcel.className = "flex-1 pb-3 text-sm font-semibold border-b-2 border-transparent text-slate-400 hover:text-slate-600";
      contentText.classList.remove('hidden');
      contentExcel.classList.add('hidden');
    };

    tabExcel.onclick = () => {
      tabExcel.className = "flex-1 pb-3 text-sm font-semibold border-b-2 border-indigo-600 text-indigo-600";
      tabText.className = "flex-1 pb-3 text-sm font-semibold border-b-2 border-transparent text-slate-400 hover:text-slate-600";
      contentExcel.classList.remove('hidden');
      contentText.classList.add('hidden');
    };

    // Dropzone logic for template
    dropzone.onclick = () => templateInput.click();
    dropzone.ondragover = (e) => {
      e.preventDefault();
      dropzone.classList.add('border-indigo-600', 'bg-indigo-50/20');
    };
    dropzone.ondragleave = () => {
      dropzone.classList.remove('border-indigo-600', 'bg-indigo-50/20');
    };
    dropzone.ondrop = (e) => {
      e.preventDefault();
      dropzone.classList.remove('border-indigo-600', 'bg-indigo-50/20');
      if (e.dataTransfer.files.length) {
        this.processTemplateFile(e.dataTransfer.files[0]);
      }
    };

    templateInput.onchange = () => {
      if (templateInput.files.length) {
        this.processTemplateFile(templateInput.files[0]);
      }
    };

    // Paste handler
    this.pasteHandler = (e) => {
      const items = (e.clipboardData || e.originalEvent.clipboardData).items;
      for (let index in items) {
        let item = items[index];
        if (item.kind === 'file' && item.type.startsWith('image/')) {
          let blob = item.getAsFile();
          this.processTemplateFile(blob);
          window.showToast('Imagen pegada desde el portapapeles', 'info');
        }
      }
    };
    window.addEventListener('paste', this.pasteHandler);

    // Canvas click & drag interaction
    const canvas = document.getElementById('editor-canvas');
    if (canvas) {
      let isDragging = false;

      const updateCoordinates = (evt) => {
        if (!this.templateImage) return;
        const rect = canvas.getBoundingClientRect();
        
        // Calculate coordinate in canvas resolution space
        const scaleX = canvas.width / rect.width;
        const scaleY = canvas.height / rect.height;

        const xVal = (evt.clientX - rect.left) * scaleX;
        const yVal = (evt.clientY - rect.top) * scaleY;

        this.selectedX = Math.round((xVal / canvas.width) * 100);
        this.selectedY = Math.round((yVal / canvas.height) * 100);

        // Keep values in boundary
        this.selectedX = Math.max(0, Math.min(100, this.selectedX));
        this.selectedY = Math.max(0, Math.min(100, this.selectedY));

        coordXInput.value = this.selectedX;
        coordYInput.value = this.selectedY;

        this.drawPreview();
      };

      canvas.onmousedown = (evt) => {
        isDragging = true;
        updateCoordinates(evt);
      };

      canvas.onmousemove = (evt) => {
        if (isDragging) {
          updateCoordinates(evt);
        }
      };

      window.addEventListener('mouseup', () => {
        isDragging = false;
      });
    }

    // Config inputs changes
    [coordXInput, coordYInput, fontSizeInput, textColorInput].forEach(el => {
      el.oninput = () => {
        this.selectedX = parseFloat(coordXInput.value || 50);
        this.selectedY = parseFloat(coordYInput.value || 50);
        this.fontSize = parseInt(fontSizeInput.value || 30, 10);
        this.textColor = textColorInput.value || '#000000';
        this.drawPreview();
      };
    });

    // Excel parsing
    excelDropzone.onclick = () => excelInput.click();
    excelDropzone.ondragover = (e) => {
      e.preventDefault();
      excelDropzone.classList.add('border-indigo-600', 'bg-indigo-50/20');
    };
    excelDropzone.ondragleave = () => {
      excelDropzone.classList.remove('border-indigo-600', 'bg-indigo-50/20');
    };
    excelDropzone.ondrop = (e) => {
      e.preventDefault();
      excelDropzone.classList.remove('border-indigo-600', 'bg-indigo-50/20');
      if (e.dataTransfer.files.length) {
        this.processExcelFile(e.dataTransfer.files[0]);
      }
    };
    excelInput.onchange = () => {
      if (excelInput.files.length) {
        this.processExcelFile(excelInput.files[0]);
      }
    };

    excelColumn.onchange = () => {
      const colIndex = parseInt(excelColumn.value, 10);
      this.extractNamesFromExcel(colIndex);
    };

    // Trigger generation
    generateBtn.onclick = async () => {
      if (!this.templateBlob) {
        window.showToast('Por favor cargue una plantilla de certificado.', 'warning');
        return;
      }

      // Collect names based on active tab
      const isManual = !contentExcel.classList.contains('hidden') ? false : true;
      if (isManual) {
        const lines = document.getElementById('names-textarea').value.split('\n');
        this.studentNames = lines.map(l => l.trim()).filter(l => l.length > 0);
      }

      if (this.studentNames.length === 0) {
        window.showToast('La lista de nombres de alumnos está vacía.', 'warning');
        return;
      }

      generateBtn.disabled = true;
      generateBtn.innerHTML = `<i class="animate-spin mr-2 border-2 border-white border-t-transparent rounded-full w-4 h-4 inline-block"></i> Generando...`;

      try {
        const formData = new FormData();
        formData.append('template', this.templateBlob, 'template.jpg');
        formData.append('names', JSON.stringify(this.studentNames));
        formData.append('x', this.selectedX);
        formData.append('y', this.selectedY);
        formData.append('fontSize', this.fontSize);
        formData.append('textColor', this.textColor);

        const response = await fetch('/api/certificates/generate', {
          method: 'POST',
          body: formData
        });

        if (!response.ok) {
          const errData = await response.json().catch(() => ({}));
          throw new Error(errData.error || 'Error al generar los certificados.');
        }

        const blob = await response.blob();
        const downloadUrl = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = downloadUrl;
        a.download = 'certificados_generados.zip';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);

        window.showToast('Certificados generados exitosamente. Iniciando descarga.', 'success');
      } catch (err) {
        window.showToast(err.message, 'error');
      } finally {
        generateBtn.disabled = false;
        generateBtn.innerHTML = `<i data-lucide="download" class="w-4 h-4"></i> Generar y Descargar ZIP`;
        if (window.lucide) window.lucide.createIcons();
      }
    };
  }

  processTemplateFile(file) {
    if (!file.type.startsWith('image/')) {
      window.showToast('El archivo cargado no es una imagen válida.', 'error');
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        this.templateImage = img;
        
        // Hide upload dropzone and show visual canvas workspace
        document.getElementById('dropzone').classList.add('hidden');
        document.getElementById('canvas-workspace').classList.remove('hidden');

        // Draw and compress locally to Blob JPEG 85%
        const tempCanvas = document.createElement('canvas');
        tempCanvas.width = img.naturalWidth;
        tempCanvas.height = img.naturalHeight;
        const tempCtx = tempCanvas.getContext('2d');
        tempCtx.drawImage(img, 0, 0);

        tempCanvas.toBlob((blob) => {
          this.templateBlob = blob;
        }, 'image/jpeg', 0.85);

        // Setup main editor canvas resolution
        const canvas = document.getElementById('editor-canvas');
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;

        this.drawPreview();
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  }

  processExcelFile(file) {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target.result);
        const workbook = XLSX.read(data, { type: 'array' });
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];
        
        // Convert to JSON
        const rawJson = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
        if (rawJson.length === 0) {
          window.showToast('El archivo Excel está vacío.', 'warning');
          return;
        }

        excelRows = rawJson;
        
        // Get header row
        const headers = rawJson[0] || [];
        const excelColumn = document.getElementById('excel-column');
        excelColumn.innerHTML = '';

        let preSelectedIndex = 0;
        headers.forEach((header, idx) => {
          const option = document.createElement('option');
          option.value = idx;
          option.textContent = header || `Columna ${idx + 1}`;
          excelColumn.appendChild(option);

          // Detect columns named with student / name
          const hLower = String(header).toLowerCase();
          if (hLower.includes('nombre') || hLower.includes('alumno') || hLower.includes('estudiante') || hLower.includes('student') || hLower.includes('name')) {
            preSelectedIndex = idx;
          }
        });

        // Set value and trigger names extract
        excelColumn.value = preSelectedIndex;
        this.extractNamesFromExcel(preSelectedIndex);

        document.getElementById('excel-column-selector').classList.remove('hidden');
      } catch (err) {
        window.showToast('Error al leer el archivo Excel: ' + err.message, 'error');
      }
    };
    reader.readAsArrayBuffer(file);
  }

  extractNamesFromExcel(colIndex) {
    if (excelRows.length <= 1) return;
    
    // Skip header row
    const names = [];
    for (let i = 1; i < excelRows.length; i++) {
      const name = excelRows[i][colIndex];
      if (name) {
        names.push(String(name).trim());
      }
    }

    this.studentNames = names;
    document.getElementById('excel-preview-text').textContent = `Se encontraron ${names.length} nombres en esta columna.`;
    window.showToast(`Importados ${names.length} nombres del archivo Excel`, 'success');
  }

  drawPreview() {
    if (!this.templateImage) return;

    const canvas = document.getElementById('editor-canvas');
    const ctx = canvas.getContext('2d');
    
    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Draw template
    ctx.drawImage(this.templateImage, 0, 0);

    // Calculate visual coordinates in px
    const targetPxX = (this.selectedX / 100) * canvas.width;
    const targetPxY = (this.selectedY / 100) * canvas.height;

    // Draw Cross Guideline dashed
    ctx.save();
    ctx.strokeStyle = '#6366f1';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);

    // Horizontal Guide
    ctx.beginPath();
    ctx.moveTo(0, targetPxY);
    ctx.lineTo(canvas.width, targetPxY);
    ctx.stroke();

    // Vertical Guide
    ctx.beginPath();
    ctx.moveTo(targetPxX, 0);
    ctx.lineTo(targetPxX, canvas.height);
    ctx.stroke();

    ctx.restore();

    // Draw Preview Name Text
    ctx.save();
    ctx.fillStyle = this.textColor;
    ctx.font = `bold ${this.fontSize}px Inter, Helvetica, Arial, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('EJEMPLO NOMBRE', targetPxX, targetPxY);
    ctx.restore();
  }

  destroy() {
    // Teardown the clipboard paste listener
    if (this.pasteHandler) {
      window.removeEventListener('paste', this.pasteHandler);
    }
  }
}
