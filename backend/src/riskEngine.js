const COUNTRY_NORMALIZATION = {
  kw: 'Kuwait',
  kuwait: 'Kuwait',
  lebanon: 'Lebanon',
  venzuela: 'Venezuela',
  lybia: 'Libya',
  saudiarabia: 'Saudi Arabia',
  usa: 'USA',
  tunis: 'Tunisia',
  egypt: 'Egypt',
  jordan: 'Jordan',
  iran: 'Iran',
  syria: 'Syria',
  morocco: 'Morocco',
  palestine: 'Palestine',
  iraq: 'Iraq',
};

/**
 * Normalizes inconsistent country/nationality names from the raw xAPI-Edu-Data CSV.
 */
export function normalizeLocation(value) {
  if (!value) return 'Unknown';
  const key = String(value).trim().toLowerCase();
  return COUNTRY_NORMALIZATION[key] ?? String(value).trim();
}

/**
 * Computes an academic risk score (0-100, higher = more risk), predicted class,
 * key risk factors, and actionable teacher recommendations.
 */
export function evaluateStudentRisk(student) {
  const raisedHands = Number(student.raisedHands ?? 0);
  const visitedResources = Number(student.visitedResources ?? 0);
  const announcementsView = Number(student.announcementsView ?? 0);
  const discussion = Number(student.discussion ?? 0);
  const absenceDays = student.studentAbsenceDays || 'Under-7';
  const parentSurvey = student.parentAnsweringSurvey || 'No';
  const parentSatisfaction = student.parentSchoolSatisfaction || 'Bad';

  // Weighted engagement score (0-100, higher = better engagement)
  const engagementScore = Math.round(
    visitedResources * 0.38 +
      raisedHands * 0.30 +
      announcementsView * 0.20 +
      discussion * 0.12
  );

  // Base risk is inverse of engagement
  let riskScore = 100 - engagementScore;

  const factors = [];
  const recommendations = [];

  if (absenceDays === 'Above-7') {
    riskScore += 18;
    factors.push('Más de 7 días de inasistencia (Above-7)');
    recommendations.push('Contactar a la familia/apoderado para revisar motivos de inasistencia.');
  }

  if (visitedResources < 30) {
    riskScore += 10;
    factors.push(`Bajo uso de recursos digitales (${visitedResources}/100)`);
    recommendations.push('Asignar ruta guiada de recursos clave antes de la próxima evaluación.');
  }

  if (raisedHands < 25) {
    riskScore += 8;
    factors.push(`Baja participación en clase (${raisedHands}/100)`);
    recommendations.push('Fomentar participación activa con preguntas dirigidas o trabajo en parejas.');
  }

  if (announcementsView < 20) {
    factors.push(`Poca revisión de avisos (${announcementsView}/100)`);
    recommendations.push('Verificar que el estudiante reciba notificaciones de anuncios del curso.');
  }

  if (parentSurvey === 'No') {
    riskScore += 5;
    factors.push('Apoderado no respondió encuesta de seguimiento');
  }

  if (parentSatisfaction === 'Bad') {
    riskScore += 4;
    factors.push('Satisfacción escolar del apoderado reportada como baja');
    recommendations.push('Agendar tutoría breve con el apoderado para alinear expectativas.');
  }

  riskScore = Math.max(0, Math.min(100, Math.round(riskScore)));

  let riskLevel = 'Estable';
  if (riskScore >= 65) {
    riskLevel = 'Crítico';
  } else if (riskScore >= 40) {
    riskLevel = 'Preventivo';
  }

  let predictedClass = 'M';
  if (riskScore >= 65) {
    predictedClass = 'L';
  } else if (riskScore <= 30 && absenceDays === 'Under-7') {
    predictedClass = 'H';
  }

  if (recommendations.length === 0) {
    recommendations.push('Mantener seguimiento regular y reforzar logros en clase.');
  }

  const summary =
    riskLevel === 'Crítico'
      ? `Riesgo académico alto (${riskScore}/100). Se recomienda intervención temprana en ${student.topic}.`
      : riskLevel === 'Preventivo'
        ? `Riesgo moderado (${riskScore}/100). Conviene monitorear participación y asistencia.`
        : `Desempeño estable (${riskScore}/100). Participación saludable en plataforma.`;

  return {
    engagementScore,
    riskScore,
    riskLevel,
    predictedClass,
    factors,
    recommendations,
    summary,
  };
}
