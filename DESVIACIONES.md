# Adaptación del design system DJI a la app de estudio PCA

DESIGN-dji.md se usó como fuente de la lógica del sistema: Open Sans, tinta casi negra, un único azul para acciones, botones píldora, tarjetas de opción de 8px con anillo azul de 2px al seleccionarlas, superficies planas y paneles grises pálidos. Los contrastes se calcularon con la fórmula WCAG 2.x de luminancia relativa.

## Tabla de desviaciones

| Token DJI | Valor DJI | Valor de la app | Razón |
|---|---|---|---|
| ink-tertiary | #8c8c8c | #6b6b6b | #8c8c8c sobre blanco da 3,36:1 y no cumple AA para texto pequeño. #6b6b6b da 5,33:1. |
| card-border | #d9d9d9 | #8c8c8c | El borde define el área clicable de cada opción. #d9d9d9 da 1,41:1 y WCAG 1.4.11 pide 3:1 para componentes. #8c8c8c da 3,36:1. |
| error | #f5222d | #c4161c | #f5222d da 4,08:1 sobre blanco. #c4161c da 6,04:1 sobre blanco y 5,28:1 sobre su fondo tintado #fdeceb. |
| (nuevo) success | no existe | #1a7f37 / fondo #eaf6ee | DJI no tiene estado "correcto". Verde con 5,08:1 sobre blanco y 4,57:1 sobre su tinta. |
| (nuevo) primary-tint | store-blue-tint #deeafd | #e6f1fb | Fondo de iconos y de preguntas respondidas en el simulacro. Se deriva del azul primario y no del azul de tienda. |
| store-blue | #0060ef | no se usa | El sistema mantiene un solo azul de acción (#0070d5). Dos azules casi iguales confunden sin aportar significado. |
| link-blue | #1890ff | no se usa | Da 3,08:1 sobre blanco. Los enlaces usan el primario #0070d5 (4,91:1). |
| button-primary height | 40px | 48px | Área táctil mínima de 44px en móvil. |
| rounded.xl (botones) | 60px | 9999px | Forma píldora completa a cualquier altura. |
| typography.body letterSpacing | -0.32px | 0 | Lectura larga de enunciados y explicaciones. El tracking negativo se conserva en títulos. |
| typography.button weight | 400 | 600 | Las acciones (Comprobar, Siguiente, Entregar) deben distinguirse del texto de las opciones, que es 400. |
| (nuevo) enunciado | feature-title 20px/1.4, 500 | 20px/1.45, 500 (18px en móvil) | Se reutiliza feature-title para el enunciado de la pregunta. |
| tier-eyebrow | 12px, #be4e04 | 12px, 600, mayúsculas, #be4e04 | Se usa para el nombre del tema sobre cada pregunta. 4,91:1 sobre blanco. |
| option-card padding | 24px | 20px (16px en móvil) | Tres opciones y la explicación caben en pantalla sin desplazarse tanto. |
| option-card-active fondo | canvas #ffffff | #ffffff + círculo de letra relleno en azul | La selección no depende solo del color del borde: la letra cambia de contorno a relleno. |
| (nuevo) foco | no definido | contorno 3px #0070d5, separación 2px | Foco visible en todos los controles (4,91:1 contra blanco). |

## Contrastes verificados (WCAG)

| Primer plano | Fondo | Ratio | Uso |
|---|---|---|---|
| #262626 | #ffffff | 15,13:1 | Texto principal |
| #595959 | #ffffff | 7,00:1 | Texto secundario |
| #6b6b6b | #ffffff | 5,33:1 | Texto terciario |
| #ffffff | #0070d5 | 4,91:1 | Texto de botón primario |
| #0070d5 | #ffffff | 4,91:1 | Enlaces y acciones de texto |
| #be4e04 | #ffffff | 4,91:1 | Nombre del tema |
| #1a7f37 | #eaf6ee | 4,57:1 | Etiqueta "Correcta" |
| #c4161c | #fdeceb | 5,28:1 | Etiqueta "Tu respuesta" |
| #262626 | #f7f9fa | 14,33:1 | Texto de la explicación |
| #8c8c8c | #ffffff | 3,36:1 | Borde de tarjetas de opción (no texto, mínimo 3:1) |

## Modo oscuro

DJI no define un tema oscuro de interfaz. La paleta oscura se deriva de su base carbón (footer #272727, footer-link #b3b3b3) y conserva la misma lógica: un solo azul de acción, superficies planas y estados con ícono y texto. El botón de la barra superior alterna entre claro y oscuro. Sin elección guardada, la app sigue el ajuste del sistema operativo. La elección se guarda en el dispositivo.

| Token DJI | Valor DJI | Valor oscuro de la app | Razón |
|---|---|---|---|
| canvas | #ffffff | #181a1b | Fondo base, un paso más oscuro que footer #272727 para que los paneles se distingan. |
| canvas-soft | #f7f9fa | #232628 | Paneles de explicación y tarjetas de resumen. |
| ink | #262626 | #ececec | 14,78:1 sobre #181a1b. |
| ink-secondary | #595959 | #b3b3b3 | Valor de footer-link de DJI. 8,33:1. |
| ink-tertiary | #8c8c8c | #9da1a4 | 6,71:1. |
| primary (texto, bordes, foco) | #0070d5 | #5aa9f0 | #0070d5 da 3,56:1 sobre el fondo oscuro. #5aa9f0 da 6,96:1. |
| primary (relleno de botón) | #0070d5 | #0070d5 | Se mantiene. Texto blanco 4,91:1. |
| card-border | #d9d9d9 | #7c8083 | 4,38:1 sobre el fondo, mínimo 3:1 para componentes. |
| tier-orange | #be4e04 | #f0883e | 6,90:1. |
| success | (nuevo) | #5cc77a sobre #16301f | 6,71:1. |
| error | #f5222d | #ff7b72 sobre #3a1d1d | 6,06:1. |
| letra sobre círculo de estado | #ffffff | #181a1b | Sobre verde 8,24:1, sobre rojo 6,93:1. |

## El color nunca va solo

- Respuesta correcta: borde y fondo verdes, más el ícono ✓ y la palabra "Correcta".
- Respuesta errada: borde y fondo rojos, más el ícono ✗ y las palabras "Tu respuesta".
- Selección: borde azul y la letra pasa de contorno a círculo relleno. El lector de pantalla anuncia "seleccionado".
- Simulacro: preguntas respondidas con fondo azul y su etiqueta accesible, y marcadas con una esquina naranja y la palabra "marcada".
- Resultado por tema: color más el texto "Aprobado" o "No aprobado".
