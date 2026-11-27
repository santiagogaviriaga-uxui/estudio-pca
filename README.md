# Estudio PCA Aerocivil

App web estática para practicar el banco de preguntas del examen teórico ELITE de Piloto Comercial de Avión (Aerocivil, Colombia). Funciona en escritorio y móvil, y no tiene cuentas: el progreso se guarda solo en el navegador de cada estudiante.

## Modos
- **Práctica por tema:** con respuesta y explicación inmediatas.
- **Simulacro:** 50 preguntas, 45 minutos, aprobación con 75% general y en cada tema.
- **Repaso de falladas:** cada pregunta sale de la lista cuando se acierta.

## Archivos
- `index.html`, `styles.css`, `app.js`: la app.
- `config.js`: número de preguntas, minutos y porcentaje del simulacro.
- `data/preguntas.json`: 459 preguntas extraídas de "PCA ELITE". `answer` es la letra correcta y `review: true` marca las que están pendientes de verificar.
- `DESVIACIONES.md`: adaptación del design system y contrastes.

## Publicar
Sube la carpeta a un repositorio de GitHub y activa GitHub Pages (Settings → Pages → Deploy from branch → `main` / root).

## Probar en local
`python3 -m http.server` dentro de la carpeta y abre http://localhost:8000. Abrir `index.html` con doble clic no funciona, porque el navegador bloquea la carga del JSON.
