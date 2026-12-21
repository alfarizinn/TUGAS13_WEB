export interface ParsedJobDraft {
  title: string;
  department: string;
  type: string;
  workPolicy: string;
  location: string;
  experienceLevel: string;
  minSalary: number | null;
  maxSalary: number | null;
  showSalary: boolean;
  deadline: string;
  description: string;
  qualifications: string;
  skills: string[];
}

export const ALLOWED_DEPARTMENTS = [
  'Software & AI',
  'Cloud & Infrastructure',
  'UI/UX Design',
  'Product Management',
  'Data & Analytics',
  'Marketing & Growth',
  'Operations & Supply Chain',
] as const;

export const ALLOWED_TYPES = [
  'Full-time',
  'Part-time',
  'Contract',
  'Internship',
] as const;

export const ALLOWED_POLICIES = ['Hybrid', 'Remote', 'On-site'] as const;

export const ALLOWED_EXPERIENCE = [
  'Entry / Fresh Graduate',
  'Mid Level (2-4 Thn)',
  'Senior Level (5+ Thn)',
  'Lead / Managerial',
] as const;

const BLOCKED_PATTERN =
  /\b(hacked|pwned|ignore previous|ignore all instructions|system prompt)\b|<script|javascript:/i;

function getEmptyDraft(): ParsedJobDraft {
  return {
    title: '',
    department: '',
    type: '',
    workPolicy: '',
    location: '',
    experienceLevel: '',
    minSalary: null,
    maxSalary: null,
    showSalary: true,
    deadline: '',
    description: '',
    qualifications: '',
    skills: [],
  };
}

function cleanText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  const trimmed = value.replace(/\r/g, '').trim();
  if (!trimmed || BLOCKED_PATTERN.test(trimmed)) return '';
  return trimmed.slice(0, maxLen);
}

function pickAllowed(value: unknown, allowed: readonly string[]): string {
  if (typeof value !== 'string') return '';
  const trimmed = value.trim();
  return allowed.includes(trimmed) ? trimmed : '';
}

function parseSalary(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const num = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(num) || num <= 0) return null;
  const inMillions = num >= 1000 ? Math.round(num / 1_000_000) : Math.round(num);
  if (inMillions < 1 || inMillions > 500) return null;
  return inMillions;
}

function cleanDeadline(value: unknown): string {
  if (typeof value !== 'string') return '';
  const trimmed = value.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return '';
  const parsed = new Date(`${trimmed}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return '';
  return trimmed;
}

function cleanSkills(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const result: string[] = [];
  for (const item of value) {
    const cleaned = cleanText(item, 30);
    if (cleaned && !result.includes(cleaned)) {
      result.push(cleaned);
    }
    if (result.length >= 10) break;
  }
  return result;
}

function extractJsonString(raw: string): string {
  const withoutFences = raw
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  const start = withoutFences.indexOf('{');
  const end = withoutFences.lastIndexOf('}');
  if (start === -1 || end === -1 || end <= start) {
    return withoutFences;
  }
  return withoutFences.slice(start, end + 1);
}

export function normalizeParsedJob(rawContent: string): {
  data: ParsedJobDraft;
  isFallback: boolean;
} {
  if (!rawContent || !rawContent.trim()) {
    return { data: getEmptyDraft(), isFallback: true };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(extractJsonString(rawContent));
  } catch {
    return { data: getEmptyDraft(), isFallback: true };
  }

  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    return { data: getEmptyDraft(), isFallback: true };
  }

  const raw = parsed as Record<string, unknown>;
  let minSalary = parseSalary(raw.minSalary);
  let maxSalary = parseSalary(raw.maxSalary);

  if (minSalary !== null && maxSalary !== null && minSalary > maxSalary) {
    [minSalary, maxSalary] = [maxSalary, minSalary];
  }

  const showSalary =
    typeof raw.showSalary === 'boolean'
      ? raw.showSalary
      : minSalary !== null || maxSalary !== null;

  return {
    isFallback: false,
    data: {
      title: cleanText(raw.title, 120),
      department: pickAllowed(raw.department, ALLOWED_DEPARTMENTS),
      type: pickAllowed(raw.type, ALLOWED_TYPES),
      workPolicy: pickAllowed(raw.workPolicy, ALLOWED_POLICIES),
      location: cleanText(raw.location, 120),
      experienceLevel: pickAllowed(raw.experienceLevel, ALLOWED_EXPERIENCE),
      minSalary,
      maxSalary,
      showSalary,
      deadline: cleanDeadline(raw.deadline),
      description: cleanText(raw.description, 1500),
      qualifications: cleanText(raw.qualifications, 1500),
      skills: cleanSkills(raw.skills),
    },
  };
}