import cors from 'cors';
import express from 'express';
import {
  addStudent,
  getAllStudents,
  getAnalyticsSummary,
  getStudentById,
  loadDataset,
} from './dataStore.js';
import { evaluateStudentRisk } from './riskEngine.js';

const app = express();
const PORT = Number(process.env.PORT) || 4000;

app.use(cors());
app.use(express.json());

// Initialize dataset on startup
const initialData = loadDataset();
console.log(`Loaded ${initialData.length} normalized records from xAPI-Edu-Data.csv`);

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'stackforge-backend',
    recordsLoaded: getAllStudents().length,
    geminiEnabled: Boolean(process.env.GEMINI_API_KEY),
  });
});

app.get('/api/analytics/summary', (_req, res) => {
  res.json(getAnalyticsSummary());
});

app.get('/api/students', (req, res) => {
  const {
    class: classFilter,
    topic,
    stage,
    absence,
    riskLevel,
    search,
    limit = '50',
    offset = '0',
  } = req.query;

  let filtered = getAllStudents();

  if (classFilter && classFilter !== 'ALL') {
    filtered = filtered.filter((s) => s.actualClass === classFilter);
  }
  if (topic && topic !== 'ALL') {
    filtered = filtered.filter((s) => s.topic === topic);
  }
  if (stage && stage !== 'ALL') {
    filtered = filtered.filter((s) => s.stageId === stage);
  }
  if (absence && absence !== 'ALL') {
    filtered = filtered.filter((s) => s.studentAbsenceDays === absence);
  }
  if (riskLevel && riskLevel !== 'ALL') {
    filtered = filtered.filter((s) => s.riskLevel === riskLevel);
  }
  if (search) {
    const q = String(search).trim().toLowerCase();
    filtered = filtered.filter(
      (s) =>
        String(s.id).includes(q) ||
        s.topic.toLowerCase().includes(q) ||
        s.nationality.toLowerCase().includes(q) ||
        s.gradeId.toLowerCase().includes(q)
    );
  }

  const parsedOffset = Math.max(0, Number(offset) || 0);
  const parsedLimit = Math.min(200, Math.max(1, Number(limit) || 50));

  res.json({
    total: filtered.length,
    offset: parsedOffset,
    limit: parsedLimit,
    items: filtered.slice(parsedOffset, parsedOffset + parsedLimit),
  });
});

app.get('/api/students/:id', (req, res) => {
  const student = getStudentById(req.params.id);
  if (!student) {
    return res.status(404).json({ error: 'Estudiante no encontrado' });
  }
  return res.json(student);
});

app.post('/api/students', (req, res) => {
  const created = addStudent(req.body || {});
  res.status(201).json(created);
});

app.post('/api/predict', (req, res) => {
  const evaluation = evaluateStudentRisk(req.body || {});
  res.json(evaluation);
});

app.post('/api/ai/explain', async (req, res) => {
  const studentData = req.body || {};
  const evaluation = evaluateStudentRisk(studentData);
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    return res.json({
      mode: 'deterministic-rules',
      explanation: `${evaluation.summary} Factores detectados: ${
        evaluation.factors.length > 0 ? evaluation.factors.join('; ') : 'ninguno crítico'
      }.`,
      recommendations: evaluation.recommendations,
      evaluation,
    });
  }

  try {
    const prompt = `Eres un asistente pedagógico para docentes. Analiza este perfil estudiantil y responde en español breve y accionable (máximo 4 líneas):
Materia: ${studentData.topic || 'General'}, Manos levantadas: ${studentData.raisedHands}, Recursos visitados: ${studentData.visitedResources}, Avisos vistos: ${studentData.announcementsView}, Discusión: ${studentData.discussion}, Inasistencias: ${studentData.studentAbsenceDays}, Índice de riesgo: ${evaluation.riskScore}/100 (${evaluation.riskLevel}).`;

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
        }),
      }
    );

    if (!response.ok) {
      throw new Error(`Gemini HTTP ${response.status}`);
    }

    const data = await response.json();
    const text =
      data?.candidates?.[0]?.content?.parts?.[0]?.text || evaluation.summary;

    return res.json({
      mode: 'gemini-api',
      explanation: text,
      recommendations: evaluation.recommendations,
      evaluation,
    });
  } catch (err) {
    return res.json({
      mode: 'deterministic-fallback',
      warning: err.message,
      explanation: evaluation.summary,
      recommendations: evaluation.recommendations,
      evaluation,
    });
  }
});

app.listen(PORT, () => {
  console.log(`Stackforge backend listening on http://localhost:${PORT}`);
});
