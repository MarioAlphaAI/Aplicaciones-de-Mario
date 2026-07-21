# Especificaciones Técnicas y Guía de Replicación: DxSTech Edu SaaS Platform

Este documento detalla la estructura, dependencias y reglas de negocio del proyecto **DxSTech Edu SaaS Platform** estructurado en **exactamente 3 prompts de desarrollo independientes**. Sigue esta especificación al pie de la letra para replicar la aplicación sin errores de integración o diseño.

---

## 📂 Estructura de Directorios del Proyecto
Para garantizar el correcto funcionamiento del ruteo dinámico y la persistencia local, la aplicación debe replicar exactamente la siguiente estructura de archivos:

```text
/ (Raíz del proyecto)
├── package.json
├── server.js
├── data/
│   ├── db.json
│   └── whatsapp_config.json (se autogenera)
├── routes/
│   ├── certificates.js
│   ├── quizzes.js
│   └── whatsapp.js
└── public/
    ├── index.html
    └── js/
        ├── main.js
        └── views/
            ├── CertGenerator.js
            ├── QuizBuilder.js
            ├── WhatsAppBot.js
            └── Settings.js
```

---

## ⚙️ Dependencias de Backend (`package.json`)
El backend requiere los siguientes paquetes y versiones específicas:
```json
{
  "dependencies": {
    "@google/genai": "^2.12.0",
    "archiver": "^6.0.2",
    "cors": "^2.8.5",
    "dotenv": "^16.4.5",
    "express": "^4.19.2",
    "multer": "^1.4.5-lts.1",
    "pdf-lib": "^1.17.1",
    "qrcode": "^1.5.3",
    "whatsapp-web.js": "^1.26.0"
  }
}
```

---

## 📋 PROMPT 1: Estructura del Servidor, SPA Premium con Navegación iOS, Configuración Global de API Keys y Módulo de Certificados

```markdown
Desarrolla la estructura base del backend de Express, el frontend SPA premium con navegación responsiva (incluyendo barra inferior estilo iPhone), el módulo de Configuración Global de API Keys y la funcionalidad de Generación Masiva de Certificados en PDF.

### 1. SERVIDOR BASE EXPRESS (`server.js`)
- Configura un servidor Express en el puerto 3000 con middlewares para parsear JSON, URL-encoded y soporte de CORS.
- Sirve los archivos estáticos de la carpeta `./public`.
- Monta las rutas de la API bajo:
  - `/api/certificates` -> `./routes/certificates.js`
  - `/api/quizzes` -> `./routes/quizzes.js`
  - `/api/whatsapp` -> `./routes/whatsapp.js`
- Agrega un fallback comodín (`app.get('*')`) que responda siempre con `./public/index.html` para soportar el comportamiento SPA.
- Añade un middleware global de captura de errores para evitar caídas del servidor por conexiones interrumpidas.

### 2. FRONTEND SPA PREMIUM & REGLAS UI/UX (`public/index.html` y `public/js/main.js`)
- **Estética:** Usa Tailwind CSS (CDN), la tipografía 'Inter' de Google Fonts e iconos de Lucide. Fondo general `bg-slate-50`. Las tarjetas deben ser `rounded-2xl border border-slate-200 shadow-sm`.
- **Estructura SPA:**
  - Sidebar izquierdo (`hidden md:flex md:w-64`) para pantallas grandes.
  - Tab Bar inferior flotante estilo iOS/iPhone (`md:hidden glass-nav border-t fixed bottom-0`) para pantallas móviles.
  - Contenedor dinámico `<div id="app">` para inyectar las vistas.
  - El enrutador en `main.js` debe instanciar las clases de vista (`CertGenerator`, `QuizBuilder`, `WhatsAppBot`, `Settings`), llamar a su método `render()` al cargarlas y a `destroy()` para desmontar temporizadores o listeners globales al cambiar de vista.
- **Prohibición de Diálogos Nativos (CRÍTICO):** No uses jamás `alert()`, `confirm()` o `prompt()`. En su lugar, programa:
  - **Sistema de Toasts:** Mensajes emergentes auto-descartables flotantes en una esquina de la pantalla con animaciones de entrada y salida (`transition-all duration-300`).
  - **Componente Modal Premium:** Un cuadro de diálogo flotante con fondo difuminado de pantalla completa (`backdrop-blur-md bg-slate-900/40`) para confirmaciones críticas o avisos.

### 3. CONFIGURACIÓN GLOBAL DE CREDENCIALES (`public/js/views/Settings.js`)
- Diseña una interfaz que permita introducir, guardar y borrar la Gemini API Key.
- Almacena la llave de forma segura en el cliente usando `localStorage.setItem('gemini_api_key', valor)`.
- El input debe ser de tipo `password` con un icono interactivo de Lucide (`eye` / `eye-off`) para alternar la visibilidad de la contraseña.
- Agrega efectos visuales de guardado exitoso (animación temporal en el botón y mensaje de confirmación).

### 4. MÓDULO DE CERTIFICADOS (FRONTEND Y BACKEND)

#### Frontend (`public/js/views/CertGenerator.js`)
- **Carga de Plantilla:** Permite subir un archivo de imagen (PNG/JPG). Admite selección tradicional, arrastre (drag-and-drop) a una dropzone interactiva y pegado directo desde el portapapeles (capturando el evento `paste` de window).
- **Optimización Local:** Dibuja la plantilla cargada en un Canvas HTML5 oculto y expórtala como un Blob JPEG al 85% de calidad usando `toBlob(..., 'image/jpeg', 0.85)` antes de enviarla.
- **Editor Canvas Visual:**
  - Renderiza la plantilla en un Canvas interactivo.
  - Al hacer clic o arrastrar sobre el Canvas, calcula las coordenadas `X` e `Y` relativas en porcentaje (0-100%). Dibuja guías cruzadas discontinuas (`setLineDash`) y previsualiza en vivo el texto "EJEMPLO NOMBRE" centrado horizontalmente en base a las coordenadas, color y tamaño seleccionados.
- **Entrada de Alumnos:**
  - Pestaña de texto: textarea para ingresar un nombre por línea.
  - Pestaña de Excel: drag-and-drop de archivos `.xlsx` / `.xls`. Lee el archivo usando la librería `xlsx` (SheetJS) con `XLSX.read(data, { type: 'array' })`. Convierte a JSON mediante `XLSX.utils.sheet_to_json(worksheet, { header: 1 })`. Genera un selector dinámico con las columnas y preselecciona automáticamente la columna que contenga palabras clave como "nombre", "alumno", "estudiante".

#### Backend (`routes/certificates.js`)
- **Endpoint:** `POST /api/certificates/generate` procesando con Multer `upload.single('template')`.
- **Lógica PDF (`pdf-lib`):**
  - Para cada nombre en la lista, crea un nuevo documento `PDFDocument`.
  - Verifica si la plantilla es PNG o JPG analizando los primeros bytes del buffer (`89504e470d0a1a0a` para PNG; `ffd8ff` para JPG) e insértala usando `embedPng` o `embedJpg`.
  - Escala la página del PDF al tamaño real de la imagen.
  - Calcula la posición exacta del texto: `pdfX = (x / 100) * width` y `pdfY = ((100 - y) / 100) * height`. (Nota: en pdf-lib el eje Y se mide desde abajo, por lo que la coordenada Y del frontend se traduce a `((100 - y) / 100) * height`).
  - Centra el texto horizontalmente restando de `pdfX` la mitad del ancho del texto (`helveticaFont.widthOfTextAtSize(name, fontSize)`).
  - Agrupa todos los certificados generados en un archivo ZIP utilizando la librería `archiver` y envíalo como descarga de archivo (`application/zip`).
```

---

## 📋 PROMPT 2: Generador de Evaluaciones Interactivas (Quizzes con IA)

```markdown
Desarrolla el módulo de Quizzes y Evaluaciones de corte socrático. Permite a los usuarios generar exámenes interactivos estructurados por IA a partir de notas de estudio, guardar el historial en un archivo JSON local, y realizar los tests en un simulador visual con feedback inmediato y sin ventanas emergentes nativas.

### 1. PERSISTENCIA EN BACKEND (`data/db.json` y `routes/quizzes.js`)
- Crea un archivo `data/db.json` inicializado con `{"quizzes": []}` si no existe.
- Implementa dos endpoints en Express:
  - `GET /api/quizzes`: Retorna la lista de cuestionarios guardados en formato JSON.
  - `POST /api/quizzes/generate`: Recibe en el cuerpo de la petición: `text` (apuntes), `apiKey` (Gemini key), `title` (título del test) y `numQuestions` (número de preguntas, rango 3-15).
- **Lógica de Generación con Gemini AI SDK (`@google/genai`):**
  - Importa el SDK de Google Gen AI (`const { GoogleGenAI } = require('@google/genai')`) e instáncialo con la clave recibida: `new GoogleGenAI({ apiKey })`.
  - Utiliza el modelo `'gemini-3.1-flash-lite'`.
  - Diseña un prompt de sistema rígido para que genere exactamente la cantidad de preguntas solicitada. Cada pregunta debe tener 4 opciones y una respuesta correcta que debe coincidir textualmente con una de las opciones.
  - Exige al modelo que retorne **exclusivamente un array JSON estructurado**. Limpia de forma segura los bloques de código tipo markdown (removiendo `` ```json `` y `` ``` ``) antes de procesar el JSON.
  - Inserta el examen generado al inicio de la base de datos local (`db.quizzes.unshift()`) y persiste los datos con sangría de 2 espacios.

### 2. FRONTEND DEL CREADOR Y SIMULADOR (`public/js/views/QuizBuilder.js`)
- **Panel de Control:**
  - Muestra un formulario para ingresar el título del examen, un slider para seleccionar el número de preguntas (3 a 15) que actualice un contador visual interactivo, y un textarea para ingresar el material de lectura.
  - Recupera la API Key global guardada en `localStorage` si no se escribe una localmente en el formulario.
- **Grilla de Historial:**
  - Consume la API del backend y muestra las evaluaciones disponibles en tarjetas elegantes con la cantidad de preguntas, la fecha de creación en formato local y un botón con hover para iniciar el examen.
- **Simulador Interactivo de Exámenes:**
  - Oculta la grilla e inyecta la interfaz del examen con un botón superior para volver atrás, el título del examen, y una barra de progreso que indica el porcentaje de preguntas respondidas.
  - Renderiza las preguntas una a una. Cada opción es un botón interactivo que cambia de color al ser seleccionado.
  - **Calificación y Feedback Visual (Sin Alerts):**
    - Si el usuario pulsa "Evaluar" sin responder todas las preguntas, muestra un modal estilizado de confirmación en lugar de un `confirm()` nativo.
    - Al evaluar, calcula la nota en base 100%. Muestra un banner superior degradado: verde esmeralda si aprueba (`>= 60%`) o naranja/rojo si requiere refuerzo.
    - En cada pregunta, resalta en verde con un icono de check Lucide la opción correcta. Si el estudiante falló, resalta su respuesta seleccionada en color rojo con un icono de equis. Bloquea todos los botones para evitar modificaciones.
    - Agrega botones para "Reintentar" (limpiando el estado de respuestas) o "Salir de práctica" para volver a la lista principal.
```

---

## 📋 PROMPT 3: Bot Auto-responder de WhatsApp y Envío Masivo de Mensajes

```markdown
Desarrolla el módulo de integración de WhatsApp para dar soporte automático a los estudiantes mediante IA usando una Base de Conocimiento y realizar envíos de notificaciones masivas con retardo seguro.

### 1. CLIENTE DE WHATSAPP Y CONFIGURACIÓN EN BACKEND (`routes/whatsapp.js`)
- **Inicialización de Cliente (`whatsapp-web.js`):**
  - Instancia el cliente de WhatsApp Web indicando a Puppeteer que corra en modo headless con los argumentos necesarios (`--no-sandbox`, `--disable-setuid-sandbox`).
  - Escucha los eventos del ciclo de vida del cliente:
    - `qr`: Genera una URL en formato base64 con la librería `qrcode` (`qrcode.toDataURL(qr)`) y actualiza el estado de conexión a `'qr'`.
    - `ready`: Establece el estado de conexión a `'connected'`.
    - `auth_failure` / `disconnected`: Limpia los tokens de conexión, cambia el estado a `'disconnected'` y vuelve a inicializar el cliente de inmediato.
- **Configuración Persistente (data/whatsapp_config.json):**
  - Crea un endpoint `POST /api/whatsapp/config` para recibir y persistir en disco la API Key de Gemini, el texto de la Base de Conocimiento, y banderas para responder en grupos (`respondGroups`), canales (`respondChannels`) y activar el Modo Estricto (`strictMode`).
- **Motor Auto-responder de IA:**
  - Escucha el evento `message` del cliente. Si proviene de un grupo y `respondGroups` está deshabilitado en la configuración, ignora el mensaje.
  - Inicializa el SDK `@google/genai` con la clave guardada y llama al modelo `'gemini-3.1-flash-lite'`.
  - Diseña un prompt donde inyectes la Base de Conocimiento y el cuerpo del mensaje recibido.
    - **Modo Estricto:** Si `strictMode` está activo y la información no se halla en la base de datos, el bot debe responder exactamente: *"Lo siento, solo puedo responder preguntas sobre la base de conocimiento proporcionada."* y nada más.
    - Si no es estricto, responde amigablemente utilizando tus conocimientos generales pero priorizando la base.
    - Envía la respuesta al usuario mediante `message.reply()`.

### 2. ENVÍOS MASIVOS ANTI-BLOQUEO
- **Endpoint:** `POST /api/whatsapp/send`
- **Payload:** Recibe un array de números de teléfono (`numbers`) y un mensaje string (`message`).
- **Procesamiento de Seguridad (Crucial):**
  - Valida que el cliente esté conectado.
  - Recorre el listado de números sanitizándolos (remueve espacios, signos + o guiones) y añádeles el sufijo `@c.us` si no lo tienen.
  - Implementa un retardo asíncrono exacto de **1 segundo** (1000ms usando una promesa con `setTimeout`) entre cada envío individual de mensaje (`client.sendMessage()`) para mitigar el riesgo de baneo de la línea por comportamiento automatizado.
  - Retorna al frontend la bitácora con los resultados individuales (éxito/error) de cada número.

### 3. FRONTEND DEL BOT (`public/js/views/WhatsAppBot.js`)
- **Estructura de Pestañas:** Botones superiores de navegación interna para alternar de forma limpia entre "Configurar IA" y "Enviar Masivos".
- **Configuración de IA & Polling de Conexión:**
  - Formulario con campos de edición para los parámetros del bot de WhatsApp.
  - **Panel de Vinculación de Estado:** Realiza peticiones de polling de forma periódica cada 3 segundos a `/api/whatsapp/status` para obtener el estado actual y el código QR.
  - Muestra dinámicamente: un spinner de carga si está conectando, la imagen del código QR para escaneo si está disponible, o un check grande de éxito color verde con la etiqueta "Conectado" si la vinculación está activa.
- **Módulo de Mensajería Masiva:**
  - Agrega una advertencia visual sobre el formato requerido para los números (sin +, sin espacios, incluyendo código de país).
  - Un textarea para ingresar números (uno por línea) y un textarea para redactar el mensaje.
  - **Consola de Bitácora Interactiva:** Al pulsar "Iniciar Envíos Masivos", deshabilita el botón principal, muestra un contador de progreso y renderiza una bitácora en vivo donde se listen los envíos exitosos en verde y los fallidos en rojo con su respectivo mensaje de error.
