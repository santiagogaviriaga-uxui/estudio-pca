// Configuración editable del simulacro.
// Valores del examen teórico ELITE PCA (Aerocivil): 50 preguntas, 45 min, 75% general y por área.
window.APP_CONFIG = {
  examQuestions: 50,     // número de preguntas del simulacro
  examMinutes: 45,       // duración en minutos
  passPercent: 75,       // porcentaje mínimo para aprobar (general)
  passPerTopic: true     // exigir también el mínimo en cada tema
};
