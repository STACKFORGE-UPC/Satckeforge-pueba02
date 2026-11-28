import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'csv-parse/sync';
import { evaluateStudentRisk, normalizeLocation } from './riskEngine.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_PATH = path.resolve(__dirname, '../data/xAPI-Edu-Data.csv');

let studentsCache = [];

function mapCsvRow(row, index) {
  const base = {
    id: index + 1,
    gender: row.gender,
    nationality: normalizeLocation(row.NationalITy),
    placeOfBirth: normalizeLocation(row.PlaceofBirth),
    stageId: row.StageID,
    gradeId: row.GradeID,
    sectionId: row.SectionID,
    topic: row.Topic,
    semester: row.Semester,
    relation: row.Relation,
    raisedHands: Number(row.raisedhands),
    visitedResources: Number(row.VisITedResources),
    announcementsView: Number(row.AnnouncementsView),
    discussion: Number(row.Discussion),
    parentAnsweringSurvey: row.ParentAnsweringSurvey,
    parentSchoolSatisfaction: row.ParentschoolSatisfaction,
    studentAbsenceDays: row.StudentAbsenceDays,
    actualClass: row.Class,
  };

  return {
    ...base,
    ...evaluateStudentRisk(base),
  };
}

export function loadDataset() {
  const csvContent = fs.readFileSync(DATA_PATH, 'utf-8');
  const records = parse(csvContent, {
    columns: true,
    skip_empty_lines: true,
    trim: true,
  });
  studentsCache = records.map(mapCsvRow);
  return studentsCache;
}

export function getAllStudents() {
  if (studentsCache.length === 0) {
    loadDataset();
  }
  return studentsCache;
}

export function getStudentById(id) {
  return getAllStudents().find((s) => s.id === Number(id)) || null;
}

export function addStudent(payload) {
  const all = getAllStudents();
  const nextId = all.length > 0 ? Math.max(...all.map((s) => s.id)) + 1 : 1;

  const base = {
    id: nextId,
    gender: payload.gender || 'M',
    nationality: normalizeLocation(payload.nationality || 'Peru'),
    placeOfBirth: normalizeLocation(payload.placeOfBirth || 'Peru'),
    stageId: payload.stageId || 'MiddleSchool',
    gradeId: payload.gradeId || 'G-07',
    sectionId: payload.sectionId || 'A',
    topic: payload.topic || 'IT',
    semester: payload.semester || 'F',
    relation: payload.relation || 'Father',
    raisedHands: Number(payload.raisedHands ?? 0),
    visitedResources: Number(payload.visitedResources ?? 0),
    announcementsView: Number(payload.announcementsView ?? 0),
    discussion: Number(payload.discussion ?? 0),
    parentAnsweringSurvey: payload.parentAnsweringSurvey || 'No',
    parentSchoolSatisfaction: payload.parentSchoolSatisfaction || 'Good',
    studentAbsenceDays: payload.studentAbsenceDays || 'Under-7',
    actualClass: payload.actualClass || null,
  };

  const evaluated = evaluateStudentRisk(base);
  const created = {
    ...base,
    ...evaluated,
    actualClass: base.actualClass || evaluated.predictedClass,
  };

  studentsCache.unshift(created);
  return created;
}

export function getAnalyticsSummary() {
  const students = getAllStudents();
  const total = students.length;

  const classDistribution = { L: 0, M: 0, H: 0 };
  const riskDistribution = { Crítico: 0, Preventivo: 0, Estable: 0 };
  const absenceImpact = {
    'Under-7': { total: 0, L: 0, M: 0, H: 0 },
    'Above-7': { total: 0, L: 0, M: 0, H: 0 },
  };
  const topicMap = new Map();

  let sumHands = 0;
  let sumResources = 0;
  let sumAnnouncements = 0;
  let sumDiscussion = 0;
  let sumRisk = 0;

  for (const s of students) {
    classDistribution[s.actualClass] = (classDistribution[s.actualClass] || 0) + 1;
    riskDistribution[s.riskLevel] = (riskDistribution[s.riskLevel] || 0) + 1;

    const absBucket = absenceImpact[s.studentAbsenceDays];
    if (absBucket) {
      absBucket.total += 1;
      absBucket[s.actualClass] = (absBucket[s.actualClass] || 0) + 1;
    }

    if (!topicMap.has(s.topic)) {
      topicMap.set(s.topic, { topic: s.topic, total: 0, L: 0, M: 0, H: 0, avgRiskSum: 0 });
    }
    const t = topicMap.get(s.topic);
    t.total += 1;
    t[s.actualClass] = (t[s.actualClass] || 0) + 1;
    t.avgRiskSum += s.riskScore;

    sumHands += s.raisedHands;
    sumResources += s.visitedResources;
    sumAnnouncements += s.announcementsView;
    sumDiscussion += s.discussion;
    sumRisk += s.riskScore;
  }

  const topics = Array.from(topicMap.values())
    .map((t) => ({
      topic: t.topic,
      total: t.total,
      L: t.L,
      M: t.M,
      H: t.H,
      avgRisk: Math.round(t.avgRiskSum / t.total),
    }))
    .sort((a, b) => b.total - a.total);

  return {
    totalStudents: total,
    classDistribution,
    riskDistribution,
    absenceImpact,
    averages: {
      raisedHands: Math.round(sumHands / total),
      visitedResources: Math.round(sumResources / total),
      announcementsView: Math.round(sumAnnouncements / total),
      discussion: Math.round(sumDiscussion / total),
      riskScore: Math.round(sumRisk / total),
    },
    topics,
    attribution: {
      dataset: "Students' Academic Performance (xAPI-Edu-Data)",
      source: 'Kaggle (aljarah/xAPI-Edu-Data)',
      license: 'CC BY-SA 4.0',
    },
  };
}
