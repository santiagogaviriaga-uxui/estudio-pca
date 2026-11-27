# Estudio PCA Aerocivil

App web estática para practicar el banco de preguntas del examen teórico ELITE de Piloto Comercial de Avión (Aerocivil, Colombia). Funciona en escritorio y móvil, y no tiene cuentas: el progreso se guarda solo en el navegador de cada estudiante.

## Modos
- **Práctica por tema:** con respuesta y explicación inmediatas.
- **Simulacro:** 50 preguntas, 45 minutos, aprobación con 75% general y en cada tema.
- **Repaso de falladas:** cada pregunta sale de la lista cuando se acierta.

## Instalar en el celular
Es una app web instalable (PWA). El botón "Instalar app" del encabezado explica cómo agregarla a la pantalla de inicio en iPhone, Android y computador, y muestra un código QR en el computador. Después de la primera visita funciona sin conexión gracias a `sw.js`. Cuando cambies archivos, sube la versión de `CACHE` en `sw.js`.

## Archivos
- `index.html`, `styles.css`, `app.js`: la app.
- `config.js`: número de preguntas, minutos y porcentaje del simulacro.
- `data/preguntas.json`: 459 preguntas extraídas de "PCA ELITE". `answer` es la letra correcta y `review: true` marca las que están pendientes de verificar.
- `manifest.webmanifest`, `sw.js`, `icons/`: instalación y uso sin conexión.
- `vendor/qrcode.js`: generador de QR (MIT, Kazuhiko Arase).
- `DESVIACIONES.md`: adaptación del design system y contrastes.

## Publicar
Sube la carpeta a un repositorio de GitHub y activa GitHub Pages (Settings → Pages → Deploy from branch → `main` / root).

## Probar en local
`python3 -m http.server` dentro de la carpeta y abre http://localhost:8000. Abrir `index.html` con doble clic no funciona, porque el navegador bloquea la carga del JSON.
