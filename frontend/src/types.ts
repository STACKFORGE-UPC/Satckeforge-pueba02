export type RiskLevel = 'Crítico' | 'Preventivo' | 'Estable';
export type EduClass = 'L' | 'M' | 'H';

export interface Student {
  id: number;
  gender: string;
  nationality: string;
  placeOfBirth: string;
  stageId: string;
  gradeId: string;
  sectionId: string;
  topic: string;
  semester: string;
  relation: string;
  raisedHands: number;
  visitedResources: number;
  announcementsView: number;
  discussion: number;
  parentAnsweringSurvey: string;
  parentSchoolSatisfaction: string;
  studentAbsenceDays: string;
  actualClass: EduClass;
  engagementScore: number;
  riskScore: number;
  riskLevel: RiskLevel;
  predictedClass: EduClass;
  factors: string[];
  recommendations: string[];
  summary: string;
}

export interface TopicStat {
  topic: string;
  total: number;
  L: number;
  M: number;
  H: number;
  avgRisk: number;
}

export interface AnalyticsSummary {
  totalStudents: number;
  classDistribution: Record<EduClass, number>;
  riskDistribution: Record<RiskLevel, number>;
  absenceImpact: Record<string, { total: number; L: number; M: number; H: number }>;
  averages: {
    raisedHands: number;
    visitedResources: number;
    announcementsView: number;
    discussion: number;
    riskScore: number;
  };
  topics: TopicStat[];
  attribution: {
    dataset: string;
    source: string;
    license: string;
  };
}

export interface RiskEvaluation {
  engagementScore: number;
  riskScore: number;
  riskLevel: RiskLevel;
  predictedClass: EduClass;
  factors: string[];
  recommendations: string[];
  summary: string;
}
