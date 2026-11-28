import { useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  BookOpen,
  GraduationCap,
  PlusCircle,
  Sparkles,
  Users,
} from 'lucide-react';
import type { AnalyticsSummary, RiskEvaluation, Student } from './types';

type Tab = 'overview' | 'students' | 'simulator';

const CLASS_LABEL: Record<string, string> = {
  L: 'L · Bajo',
  M: 'M · Medio',
  H: 'H · Alto',
};

function riskBadgeClass(level: string) {
  if (level === 'Crítico') return 'badge badge-critico';
  if (level === 'Preventivo') return 'badge badge-preventivo';
  return 'badge badge-estable';
}

export default function App() {
  const [tab, setTab] = useState<Tab>('overview');
  const [summary, setSummary] = useState<AnalyticsSummary | null>(null);
  const [students, setStudents] = useState<Student[]>([]);
  const [totalFiltered, setTotalFiltered] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState('ALL');
  const [topicFilter, setTopicFilter] = useState('ALL');
  const [riskFilter, setRiskFilter] = useState('ALL');

  // Detail Modal
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [aiExplanation, setAiExplanation] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);

  // Simulator state
  const [simForm, setSimForm] = useState({
    topic: 'IT',
    raisedHands: 25,
    visitedResources: 20,
    announcementsView: 15,
    discussion: 20,
    studentAbsenceDays: 'Above-7',
    parentAnsweringSurvey: 'No',
    parentSchoolSatisfaction: 'Bad',
  });
  const [simResult, setSimResult] = useState<RiskEvaluation | null>(null);
  const [simSaving, setSimSaving] = useState(false);

  async function fetchSummary() {
    const res = await fetch('/api/analytics/summary');
    if (!res.ok) throw new Error('No se pudo cargar el resumen analítico');
    const data: AnalyticsSummary = await res.json();
    setSummary(data);
  }

  async function fetchStudents() {
    const params = new URLSearchParams({
      limit: '80',
      class: classFilter,
      topic: topicFilter,
      riskLevel: riskFilter,
      search,
    });
    const res = await fetch(`/api/students?${params.toString()}`);
    if (!res.ok) throw new Error('No se pudo cargar el listado de estudiantes');
    const data = await res.json();
    setStudents(data.items);
    setTotalFiltered(data.total);
  }

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        await Promise.all([fetchSummary(), fetchStudents()]);
        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Error de conexión con el backend');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  useEffect(() => {
    fetchStudents().catch(() => {});
  }, [classFilter, topicFilter, riskFilter, search]);

  async function handlePredict(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch('/api/predict', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(simForm),
    });
    if (res.ok) {
      setSimResult(await res.json());
    }
  }

  async function handleSaveSimulatedStudent() {
    try {
      setSimSaving(true);
      const res = await fetch('/api/students', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(simForm),
      });
      if (res.ok) {
        await Promise.all([fetchSummary(), fetchStudents()]);
        setTab('students');
      }
    } finally {
      setSimSaving(false);
    }
  }

  async function handleExplainStudent(student: Student) {
    setSelectedStudent(student);
    setAiExplanation(null);
    setAiLoading(true);
    try {
      const res = await fetch('/api/ai/explain', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(student),
      });
      if (res.ok) {
        const data = await res.json();
        setAiExplanation(data.explanation);
      }
    } finally {
      setAiLoading(false);
    }
  }

  const criticalCount = summary?.riskDistribution['Crítico'] ?? 0;
  const above7 = summary?.absenceImpact['Above-7'];
  const above7LowPct =
    above7 && above7.total > 0 ? Math.round((above7.L / above7.total) * 100) : 0;

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-icon">
            <GraduationCap size={22} />
          </div>
          <div>
            <h1>Stackforge · Alerta Temprana Estudiantil</h1>
            <p>Analítica LMS sobre xAPI-Edu-Data · Build with Gemini UPC</p>
          </div>
        </div>

        <nav className="tabs">
          <button
            className={`tab-btn ${tab === 'overview' ? 'active' : ''}`}
            onClick={() => setTab('overview')}
          >
            <BarChart3 size={16} /> Resumen
          </button>
          <button
            className={`tab-btn ${tab === 'students' ? 'active' : ''}`}
            onClick={() => setTab('students')}
          >
            <Users size={16} /> Estudiantes ({summary?.totalStudents ?? 0})
          </button>
          <button
            className={`tab-btn ${tab === 'simulator' ? 'active' : ''}`}
            onClick={() => setTab('simulator')}
          >
            <Sparkles size={16} /> Simulador de Riesgo
          </button>
        </nav>
      </header>

      {error && (
        <div className="error-box">
          <strong>Error de conexión:</strong> {error}. Asegúrate de iniciar el backend en{' '}
          <code>http://localhost:4000</code>.
        </div>
      )}

      {loading && !summary ? (
        <div className="card">Cargando analítica educativa...</div>
      ) : (
        <>
          {tab === 'overview' && summary && (
            <>
              <section className="kpi-grid">
                <div className="card kpi-card">
                  <div className="kpi-label">
                    Total Estudiantes <Users size={16} />
                  </div>
                  <div className="kpi-value">{summary.totalStudents}</div>
                  <div className="kpi-sub">Registros normalizados desde CSV</div>
                </div>

                <div className="card kpi-card">
                  <div className="kpi-label">
                    Alerta Crítica <AlertTriangle size={16} color="#ef4444" />
                  </div>
                  <div className="kpi-value" style={{ color: '#fca5a5' }}>
                    {criticalCount}
                  </div>
                  <div className="kpi-sub">
                    {Math.round((criticalCount / summary.totalStudents) * 100)}% del total requiere intervención
                  </div>
                </div>

                <div className="card kpi-card">
                  <div className="kpi-label">
                    Impacto Inasistencia (&gt;7 días) <Activity size={16} color="#f59e0b" />
                  </div>
                  <div className="kpi-value" style={{ color: '#fcd34d' }}>
                    {above7LowPct}%
                  </div>
                  <div className="kpi-sub">
                    De alumnos con &gt;7 faltas caen en rendimiento Bajo (L)
                  </div>
                </div>

                <div className="card kpi-card">
                  <div className="kpi-label">
                    Uso Promedio de Recursos <BookOpen size={16} color="#3b82f6" />
                  </div>
                  <div className="kpi-value">{summary.averages.visitedResources}/100</div>
                  <div className="kpi-sub">
                    Manos levantadas prom: {summary.averages.raisedHands}/100
                  </div>
                </div>
              </section>

              <section className="grid-2">
                <div className="card">
                  <h2 className="card-title">Distribución por Rendimiento (Class)</h2>
                  {(['L', 'M', 'H'] as const).map((cls) => {
                    const count = summary.classDistribution[cls] || 0;
                    const pct = Math.round((count / summary.totalStudents) * 100);
                    const color =
                      cls === 'L' ? '#ef4444' : cls === 'M' ? '#f59e0b' : '#10b981';
                    return (
                      <div className="bar-row" key={cls}>
                        <div className="bar-header">
                          <span>{CLASS_LABEL[cls]}</span>
                          <span>
                            {count} ({pct}%)
                          </span>
                        </div>
                        <div className="bar-track">
                          <div
                            className="bar-fill"
                            style={{ width: `${pct}%`, background: color }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="card">
                  <h2 className="card-title">Promedios de Participación en Plataforma</h2>
                  {[
                    { label: 'Recursos Visitados', val: summary.averages.visitedResources, color: '#3b82f6' },
                    { label: 'Manos Levantadas', val: summary.averages.raisedHands, color: '#6366f1' },
                    { label: 'Discusiones', val: summary.averages.discussion, color: '#10b981' },
                    { label: 'Avisos Revisados', val: summary.averages.announcementsView, color: '#f59e0b' },
                  ].map((m) => (
                    <div className="bar-row" key={m.label}>
                      <div className="bar-header">
                        <span>{m.label}</span>
                        <span>{m.val} / 100</span>
                      </div>
                      <div className="bar-track">
                        <div
                          className="bar-fill"
                          style={{ width: `${m.val}%`, background: m.color }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              <section className="card">
                <h2 className="card-title">Rendimiento y Riesgo por Materia (Topic)</h2>
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Materia</th>
                        <th>Estudiantes</th>
                        <th>Bajo (L)</th>
                        <th>Medio (M)</th>
                        <th>Alto (H)</th>
                        <th>Riesgo Promedio</th>
                      </tr>
                    </thead>
                    <tbody>
                      {summary.topics.map((t) => (
                        <tr key={t.topic}>
                          <td>
                            <strong>{t.topic}</strong>
                          </td>
                          <td>{t.total}</td>
                          <td style={{ color: '#fca5a5' }}>{t.L}</td>
                          <td style={{ color: '#fcd34d' }}>{t.M}</td>
                          <td style={{ color: '#6ee7b7' }}>{t.H}</td>
                          <td>
                            <span
                              className={riskBadgeClass(
                                t.avgRisk >= 65
                                  ? 'Crítico'
                                  : t.avgRisk >= 40
                                    ? 'Preventivo'
                                    : 'Estable'
                              )}
                            >
                              {t.avgRisk}/100
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </>
          )}

          {tab === 'students' && (
            <section className="card">
              <div className="filters-bar">
                <input
                  className="input"
                  placeholder="Buscar por ID, materia, país o grado..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
                <select
                  className="select"
                  value={riskFilter}
                  onChange={(e) => setRiskFilter(e.target.value)}
                >
                  <option value="ALL">Todos los riesgos</option>
                  <option value="Crítico">Crítico</option>
                  <option value="Preventivo">Preventivo</option>
                  <option value="Estable">Estable</option>
                </select>
                <select
                  className="select"
                  value={classFilter}
                  onChange={(e) => setClassFilter(e.target.value)}
                >
                  <option value="ALL">Todas las clases</option>
                  <option value="L">L · Bajo</option>
                  <option value="M">M · Medio</option>
                  <option value="H">H · Alto</option>
                </select>
                <select
                  className="select"
                  value={topicFilter}
                  onChange={(e) => setTopicFilter(e.target.value)}
                >
                  <option value="ALL">Todas las materias</option>
                  {summary?.topics.map((t) => (
                    <option key={t.topic} value={t.topic}>
                      {t.topic}
                    </option>
                  ))}
                </select>
              </div>

              <p className="kpi-sub" style={{ marginBottom: 12 }}>
                Mostrando {students.length} de {totalFiltered} estudiantes filtrados
              </p>

              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Materia / Grado</th>
                      <th>País</th>
                      <th>Recursos</th>
                      <th>Manos</th>
                      <th>Faltas</th>
                      <th>Clase</th>
                      <th>Riesgo</th>
                      <th>Acción</th>
                    </tr>
                  </thead>
                  <tbody>
                    {students.map((s) => (
                      <tr key={s.id}>
                        <td>#{s.id}</td>
                        <td>
                          <strong>{s.topic}</strong> · {s.gradeId}
                        </td>
                        <td>{s.nationality}</td>
                        <td>{s.visitedResources}</td>
                        <td>{s.raisedHands}</td>
                        <td>{s.studentAbsenceDays}</td>
                        <td>
                          <span className="badge badge-class">{s.actualClass}</span>
                        </td>
                        <td>
                          <span className={riskBadgeClass(s.riskLevel)}>
                            {s.riskLevel} ({s.riskScore})
                          </span>
                        </td>
                        <td>
                          <button
                            className="btn btn-secondary"
                            style={{ padding: '5px 10px', fontSize: '0.78rem' }}
                            onClick={() => handleExplainStudent(s)}
                          >
                            Ver alerta
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {tab === 'simulator' && (
            <section className="sim-grid">
              <form className="card" onSubmit={handlePredict}>
                <h2 className="card-title">
                  <Sparkles size={18} /> Simulador de Intervención Temprana
                </h2>

                <div className="form-group">
                  <label>Materia</label>
                  <select
                    className="select"
                    style={{ width: '100%' }}
                    value={simForm.topic}
                    onChange={(e) => setSimForm({ ...simForm, topic: e.target.value })}
                  >
                    {(summary?.topics.map((t) => t.topic) ?? ['IT', 'Math', 'Science']).map(
                      (t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      )
                    )}
                  </select>
                </div>

                {[
                  { key: 'visitedResources', label: 'Recursos Visitados' },
                  { key: 'raisedHands', label: 'Manos Levantadas' },
                  { key: 'announcementsView', label: 'Avisos Vistos' },
                  { key: 'discussion', label: 'Participación en Discusiones' },
                ].map((field) => (
                  <div className="form-group" key={field.key}>
                    <label>
                      <span>{field.label}</span>
                      <strong>{simForm[field.key as keyof typeof simForm]}</strong>
                    </label>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={Number(simForm[field.key as keyof typeof simForm])}
                      onChange={(e) =>
                        setSimForm({ ...simForm, [field.key]: Number(e.target.value) })
                      }
                    />
                  </div>
                ))}

                <div className="form-group">
                  <label>Días de inasistencia</label>
                  <select
                    className="select"
                    style={{ width: '100%' }}
                    value={simForm.studentAbsenceDays}
                    onChange={(e) =>
                      setSimForm({ ...simForm, studentAbsenceDays: e.target.value })
                    }
                  >
                    <option value="Under-7">Menos de 7 días (Under-7)</option>
                    <option value="Above-7">Más de 7 días (Above-7)</option>
                  </select>
                </div>

                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  <button type="submit" className="btn">
                    Evaluar Riesgo
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    disabled={simSaving}
                    onClick={handleSaveSimulatedStudent}
                  >
                    <PlusCircle size={16} />
                    {simSaving ? 'Guardando...' : 'Guardar en Dataset'}
                  </button>
                </div>
              </form>

              <div className="card">
                <h2 className="card-title">Resultado de la Evaluación</h2>
                {!simResult ? (
                  <p className="kpi-sub">
                    Ajusta las métricas de participación y asistencia, luego presiona{' '}
                    <strong>Evaluar Riesgo</strong>.
                  </p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                    <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                      <span className={riskBadgeClass(simResult.riskLevel)}>
                        {simResult.riskLevel} · {simResult.riskScore}/100
                      </span>
                      <span className="badge badge-class">
                        Clase predicha: {CLASS_LABEL[simResult.predictedClass]}
                      </span>
                    </div>

                    <p style={{ fontSize: '0.92rem' }}>{simResult.summary}</p>

                    {simResult.factors.length > 0 && (
                      <div>
                        <strong style={{ fontSize: '0.85rem', color: '#fca5a5' }}>
                          Factores detectados:
                        </strong>
                        <ul className="list-clean" style={{ marginTop: 6 }}>
                          {simResult.factors.map((f, i) => (
                            <li key={i}>{f}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    <div>
                      <strong style={{ fontSize: '0.85rem', color: '#6ee7b7' }}>
                        Recomendaciones para el docente:
                      </strong>
                      <ul className="list-clean" style={{ marginTop: 6 }}>
                        {simResult.recommendations.map((r, i) => (
                          <li key={i}>{r}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}
              </div>
            </section>
          )}
        </>
      )}

      {selectedStudent && (
        <div className="modal-backdrop" onClick={() => setSelectedStudent(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 14,
              }}
            >
              <h3>
                Estudiante #{selectedStudent.id} · {selectedStudent.topic} (
                {selectedStudent.gradeId})
              </h3>
              <span className={riskBadgeClass(selectedStudent.riskLevel)}>
                {selectedStudent.riskLevel} ({selectedStudent.riskScore}/100)
              </span>
            </div>

            <p style={{ fontSize: '0.88rem', color: 'var(--muted)', marginBottom: 12 }}>
              País: {selectedStudent.nationality} · Nivel: {selectedStudent.stageId} ·
              Inasistencias: {selectedStudent.studentAbsenceDays} · Clase real:{' '}
              {CLASS_LABEL[selectedStudent.actualClass]}
            </p>

            <div
              style={{
                background: 'var(--surface-2)',
                padding: 12,
                borderRadius: 8,
                marginBottom: 14,
              }}
            >
              <strong style={{ fontSize: '0.85rem', display: 'block', marginBottom: 4 }}>
                Diagnóstico asistido:
              </strong>
              <p style={{ fontSize: '0.88rem' }}>
                {aiLoading ? 'Generando diagnóstico...' : aiExplanation || selectedStudent.summary}
              </p>
            </div>

            <div style={{ marginBottom: 16 }}>
              <strong style={{ fontSize: '0.85rem', color: '#6ee7b7' }}>
                Acciones recomendadas:
              </strong>
              <ul className="list-clean" style={{ marginTop: 6 }}>
                {selectedStudent.recommendations.map((rec, i) => (
                  <li key={i}>{rec}</li>
                ))}
              </ul>
            </div>

            <button className="btn" onClick={() => setSelectedStudent(null)}>
              Cerrar
            </button>
          </div>
        </div>
      )}

      <footer className="footer">
        <span>
          Fuente de datos: {summary?.attribution.dataset ?? "Students' Academic Performance (xAPI-Edu-Data)"} —{' '}
          {summary?.attribution.source ?? 'Kaggle'}
        </span>
        <span>Licencia: {summary?.attribution.license ?? 'CC BY-SA 4.0'}</span>
      </footer>
    </div>
  );
}
