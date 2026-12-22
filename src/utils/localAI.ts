import {
  AIResultMeta,
  BiasFlag,
  BooleanConfig,
  BooleanPlatform,
  Candidate,
  FitVerdict,
  JDAnalysis,
  JobRequisition,
  RubricWeights,
  ScoreBreakdownItem,
  SkillEvidence,
} from '../types/hiring';

// Rich industry skill taxonomy & synonym graph for high-precision local matching & Boolean expansion
export const SKILL_TAXONOMY: { canonical: string; aliases: string[]; domain: string }[] = [
  // Frontend & Web
  { canonical: 'React', aliases: ['react', 'reactjs', 'react.js', 'react 18', 'react 19'], domain: 'Frontend' },
  { canonical: 'Next.js', aliases: ['next.js', 'nextjs', 'next js'], domain: 'Frontend' },
  { canonical: 'TypeScript', aliases: ['typescript', 'ts'], domain: 'Frontend' },
  { canonical: 'JavaScript', aliases: ['javascript', 'js', 'es6', 'ecmascript'], domain: 'Frontend' },
  { canonical: 'Vue.js', aliases: ['vue', 'vuejs', 'vue.js', 'nuxt'], domain: 'Frontend' },
  { canonical: 'Angular', aliases: ['angular', 'angularjs'], domain: 'Frontend' },
  { canonical: 'HTML/CSS', aliases: ['html', 'html5', 'css', 'css3', 'scss', 'sass'], domain: 'Frontend' },
  { canonical: 'Tailwind CSS', aliases: ['tailwind', 'tailwindcss', 'tailwind css'], domain: 'Frontend' },
  { canonical: 'Redux', aliases: ['redux', 'rtk', 'redux toolkit', 'zustand'], domain: 'Frontend' },
  { canonical: 'GraphQL', aliases: ['graphql', 'apollo', 'gql'], domain: 'API' },
  { canonical: 'REST APIs', aliases: ['rest', 'restful', 'rest api', 'rest apis', 'openapi', 'swagger'], domain: 'API' },
  // Backend
  { canonical: 'Node.js', aliases: ['node.js', 'nodejs', 'node js', 'express', 'express.js', 'nestjs'], domain: 'Backend' },
  { canonical: 'Python', aliases: ['python', 'python3', 'django', 'flask', 'fastapi'], domain: 'Backend' },
  { canonical: 'Java', aliases: ['java', 'spring boot', 'springboot', 'spring'], domain: 'Backend' },
  { canonical: 'Go', aliases: ['golang', 'go language', ' go ', 'gin'], domain: 'Backend' },
  { canonical: 'C#/.NET', aliases: ['c#', '.net', 'dotnet', 'asp.net'], domain: 'Backend' },
  { canonical: 'Ruby on Rails', aliases: ['ruby', 'rails', 'ruby on rails'], domain: 'Backend' },
  { canonical: 'Microservices', aliases: ['microservices', 'microservice', 'distributed systems', 'event-driven'], domain: 'Architecture' },
  { canonical: 'System Design', aliases: ['system design', 'architecture', 'scalability', 'high availability'], domain: 'Architecture' },
  // Data & AI
  { canonical: 'SQL', aliases: ['sql', 'mysql', 'postgresql', 'postgres', 'mssql', 'oracle'], domain: 'Data' },
  { canonical: 'PostgreSQL', aliases: ['postgresql', 'postgres', 'psql'], domain: 'Data' },
  { canonical: 'MongoDB', aliases: ['mongodb', 'mongo', 'nosql'], domain: 'Data' },
  { canonical: 'Redis', aliases: ['redis', 'caching', 'memcached'], domain: 'Data' },
  { canonical: 'Kafka', aliases: ['kafka', 'rabbitmq', 'sqs', 'message queue'], domain: 'Data' },
  { canonical: 'Machine Learning', aliases: ['machine learning', 'ml', 'scikit-learn', 'xgboost', 'pytorch', 'tensorflow'], domain: 'AI' },
  { canonical: 'LLMs / GenAI', aliases: ['llm', 'llms', 'genai', 'generative ai', 'openai', 'langchain', 'rag', 'prompt engineering'], domain: 'AI' },
  { canonical: 'Data Engineering', aliases: ['etl', 'airflow', 'spark', 'dbt', 'snowflake', 'bigquery', 'databricks'], domain: 'Data' },
  // Cloud & DevOps
  { canonical: 'AWS', aliases: ['aws', 'amazon web services', 'ec2', 's3', 'lambda', 'eks', 'rds', 'ecs'], domain: 'Cloud' },
  { canonical: 'GCP', aliases: ['gcp', 'google cloud', 'cloud run', 'gke'], domain: 'Cloud' },
  { canonical: 'Azure', aliases: ['azure', 'microsoft azure', 'aks'], domain: 'Cloud' },
  { canonical: 'Docker', aliases: ['docker', 'containerization', 'containers'], domain: 'DevOps' },
  { canonical: 'Kubernetes', aliases: ['kubernetes', 'k8s', 'helm', 'istio'], domain: 'DevOps' },
  { canonical: 'CI/CD', aliases: ['ci/cd', 'cicd', 'github actions', 'jenkins', 'gitlab ci', 'circleci'], domain: 'DevOps' },
  { canonical: 'Terraform', aliases: ['terraform', 'iac', 'infrastructure as code', 'cloudformation'], domain: 'DevOps' },
  { canonical: 'Observability', aliases: ['datadog', 'prometheus', 'grafana', 'opentelemetry', 'new relic', 'sentry'], domain: 'DevOps' },
  // Testing & Quality
  { canonical: 'Automated Testing', aliases: ['jest', 'vitest', 'cypress', 'playwright', 'selenium', 'pytest', 'unit testing', 'tdd'], domain: 'QA' },
  { canonical: 'Security / OAuth', aliases: ['oauth', 'jwt', 'oidc', 'sso', 'owasp', 'soc2', 'rbac', 'security'], domain: 'Security' },
  // Product / Design / Business / Recruiting
  { canonical: 'Agile / Scrum', aliases: ['agile', 'scrum', 'kanban', 'jira', 'sprint'], domain: 'Process' },
  { canonical: 'Leadership / Mentoring', aliases: ['mentoring', 'mentor', 'tech lead', 'led a team', 'leadership', 'coaching', 'code review'], domain: 'Leadership' },
  { canonical: 'Product Strategy', aliases: ['product strategy', 'roadmap', 'okr', 'kpi', 'stakeholder management'], domain: 'Product' },
  { canonical: 'SaaS / B2B', aliases: ['saas', 'b2b', 'enterprise software', 'multi-tenant'], domain: 'Domain' },
  { canonical: 'Fintech / Payments', aliases: ['fintech', 'stripe', 'payments', 'pci', 'banking'], domain: 'Domain' },
  { canonical: 'UX / Figma', aliases: ['figma', 'ux', 'ui/ux', 'design system', 'accessibility', 'wcag', 'a11y'], domain: 'Design' },
  { canonical: 'Sales / CRM', aliases: ['salesforce', 'hubspot', 'pipeline', 'arr', 'quota', 'b2b sales', 'account executive'], domain: 'Sales' },
  { canonical: 'Talent Acquisition', aliases: ['recruiting', 'sourcing', 'boolean search', 'ats', 'greenhouse', 'lever', 'workday', 'zoho recruit'], domain: 'HR' },
  { canonical: 'Communication', aliases: ['communication', 'cross-functional', 'stakeholder', 'presentation'], domain: 'Soft Skill' },
  { canonical: 'Mobile (React Native/iOS/Android)', aliases: ['react native', 'flutter', 'ios', 'swift', 'android', 'kotlin'], domain: 'Mobile' },
];

const BIAS_DICTIONARY: Omit<BiasFlag, 'term'>[] & { patterns: string[] }[] = [
  { patterns: ['rockstar', 'rock star'], category: 'Jargon', severity: 'medium', suggestion: 'high-performing engineer / specialist', reason: 'Aggressive startup cliché that studies show discourages diverse applicants.' },
  { patterns: ['ninja', 'guru', 'wizard', 'superhero', 'hacker'], category: 'Jargon', severity: 'medium', suggestion: 'experienced specialist / skilled practitioner', reason: 'Informal masculine-coded jargon that lowers qualified female applicant rates.' },
  { patterns: ['young', 'youthful', 'recent grad only', 'digital native', 'energetic'], category: 'Age', severity: 'high', suggestion: 'adaptable / early-career or outcomes-focused phrasing', reason: 'Potential age discrimination risk under EEOC and global hiring laws.' },
  { patterns: ['dominant', 'aggressive', 'fearless', 'crush it', 'killer instinct', 'work hard play hard'], category: 'Gender', severity: 'high', suggestion: 'driven, collaborative, results-oriented', reason: 'Strongly masculine-coded language reduces inclusive applicant pool balance.' },
  { patterns: ['he/she', 'his/her', 'chairman', 'manpower', 'salesman', 'guys'], category: 'Gender', severity: 'medium', suggestion: 'they/their, chairperson, workforce, salesperson, team', reason: 'Non-gender-neutral pronouns/titles; use inclusive gender-neutral wording.' },
  { patterns: ['native english', 'native speaker'], category: 'Exclusionary', severity: 'high', suggestion: 'fluent written and verbal English communication', reason: 'Excludes highly proficient bilingual/multilingual candidates unnecessarily.' },
  { patterns: ['culture fit'], category: 'Exclusionary', severity: 'medium', suggestion: 'culture add / aligned with team values', reason: '"Culture fit" can unconsciously reinforce homogeneity; "culture add" promotes diversity.' },
  { patterns: ['able-bodied', 'stand for long periods', 'perfect vision', 'sanity check'], category: 'Ableist', severity: 'high', suggestion: 'specify actual essential duties or "confidence check"', reason: 'Can inadvertently exclude qualified candidates with disabilities.' },
  { patterns: ['wear many hats', 'fast-paced environment', 'self-starter'], category: 'Jargon', severity: 'low', suggestion: 'describe specific cross-functional responsibilities and autonomy', reason: 'Vague cliché; concrete expectations attract stronger, better-matched talent.' },
  { patterns: ['must have cs degree', 'top-tier university', 'ivy league'], category: 'Exclusionary', severity: 'medium', suggestion: 'degree in CS/related field or equivalent practical experience', reason: 'Over-indexing on pedigree narrows talent pools without predicting job performance.' },
];

export const LOCAL_META = (latencyMs: number, note?: string): AIResultMeta => ({
  engine: 'local-engine',
  providerLabel: 'Local AI Engine',
  model: 'HireIQ-NLP-v2',
  latencyMs,
  note,
});

function escapeRegExp(str: string) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function containsTerm(text: string, term: string): boolean {
  const lower = text.toLowerCase();
  const t = term.toLowerCase().trim();
  if (!t) return false;
  if (t.length <= 4 || t.includes('+') || t.includes('#') || t.includes('.') || t.includes('/')) {
    const re = new RegExp(`(^|[^a-z0-9])${escapeRegExp(t)}([^a-z0-9]|$)`, 'i');
    return re.test(lower);
  }
  return lower.includes(t);
}

export function extractSkillsFromText(text: string): { canonical: string; domain: string; matchedAlias: string }[] {
  const found: { canonical: string; domain: string; matchedAlias: string }[] = [];
  for (const item of SKILL_TAXONOMY) {
    const matchedAlias = item.aliases.find((a) => containsTerm(text, a));
    if (matchedAlias) {
      found.push({ canonical: item.canonical, domain: item.domain, matchedAlias });
    }
  }
  return found;
}

export function detectBiasFlags(text: string): BiasFlag[] {
  const flags: BiasFlag[] = [];
  const lower = text.toLowerCase();
  for (const entry of BIAS_DICTIONARY) {
    for (const p of entry.patterns) {
      if (lower.includes(p)) {
        flags.push({
          term: p,
          category: entry.category,
          severity: entry.severity,
          suggestion: entry.suggestion,
          reason: entry.reason,
        });
        break;
      }
    }
  }
  return flags;
}

export function parseExperienceRange(text: string): { min: number; max: number } {
  const rangeMatch = text.match(/(\d{1,2})\s*(?:-|to|–)\s*(\d{1,2})\s*\+?\s*(?:years|yrs)/i);
  if (rangeMatch) {
    const min = parseInt(rangeMatch[1], 10);
    const max = parseInt(rangeMatch[2], 10);
    return { min: Math.min(min, 20), max: Math.min(Math.max(max, min), 25) };
  }
  const plusMatch = text.match(/(\d{1,2})\s*\+\s*(?:years|yrs)/i);
  if (plusMatch) {
    const min = parseInt(plusMatch[1], 10);
    return { min: Math.min(min, 20), max: Math.min(min + 4, 25) };
  }
  const minMatch = text.match(/(?:minimum|at least|min)\s*(\d{1,2})\s*(?:years|yrs)/i);
  if (minMatch) {
    const min = parseInt(minMatch[1], 10);
    return { min, max: min + 3 };
  }
  return { min: 3, max: 6 };
}

function guessTitle(text: string): string {
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
  for (const line of lines.slice(0, 6)) {
    const clean = line.replace(/^(job title|position|role|title)\s*:\s*/i, '').trim();
    if (clean.length >= 4 && clean.length <= 70 && !clean.toLowerCase().includes('about us')) {
      return clean;
    }
  }
  return 'Senior Software Engineer';
}

function guessSeniority(title: string, expMin: number): string {
  const t = title.toLowerCase();
  if (/vp|vice president|chief|cto|ceo|head of/.test(t)) return 'Executive';
  if (/director/.test(t)) return 'Director';
  if (/principal|staff|architect/.test(t)) return 'Staff / Principal';
  if (/lead|manager/.test(t)) return 'Lead / Manager';
  if (/senior|sr\.?/.test(t) || expMin >= 5) return 'Senior';
  if (/junior|jr\.?|intern|entry|associate/.test(t) || expMin <= 1) return 'Entry / Junior';
  return 'Mid-Level';
}

function guessDepartment(title: string, text: string): string {
  const combined = `${title} ${text.slice(0, 500)}`.toLowerCase();
  if (/engineer|developer|software|devops|sre|backend|frontend|full.?stack|architect/.test(combined)) return 'Engineering';
  if (/data|ml|ai|analytics|scientist/.test(combined)) return 'Data & AI';
  if (/product manager|product lead/.test(combined)) return 'Product';
  if (/design|ux|ui|figma/.test(combined)) return 'Design';
  if (/sales|account executive|bdr|sdr/.test(combined)) return 'Sales';
  if (/marketing|growth|seo|content/.test(combined)) return 'Marketing';
  if (/recruit|talent|people|hr/.test(combined)) return 'People & Talent';
  return 'Operations';
}

function extractBullets(text: string, sectionKeywords: string[]): string[] {
  const lines = text.split('\n').map((l) => l.trim());
  const results: string[] = [];
  let inSection = false;
  for (const line of lines) {
    const lower = line.toLowerCase();
    const isHeader =
      line.length < 55 &&
      (sectionKeywords.some((k) => lower.includes(k)) ||
        /^(responsibilities|requirements|qualifications|what you|who you|must have|nice to have|preferred|benefits|perks|about|compensation|salary)/i.test(
          lower
        ));

    if (isHeader && sectionKeywords.some((k) => lower.includes(k))) {
      inSection = true;
      continue;
    }
    if (isHeader && inSection) {
      break;
    }
    if (inSection && line.length > 15) {
      results.push(line.replace(/^[-•*▪◦\d.)]+\s*/, '').trim());
    }
  }
  return results.slice(0, 8);
}

export function analyzeJDLocally(rawJD: string, startedAt = Date.now()): JDAnalysis {
  const title = guessTitle(rawJD);
  const exp = parseExperienceRange(rawJD);
  const seniority = guessSeniority(title, exp.min);
  const department = guessDepartment(title, rawJD);
  const lower = rawJD.toLowerCase();

  let workMode: JDAnalysis['workMode'] = 'Hybrid';
  if (/\bremote\b/.test(lower) && !/\bhybrid\b/.test(lower)) workMode = 'Remote';
  else if (/\bon-?site\b|\bin-?office\b/.test(lower) && !/\bhybrid\b|\bremote\b/.test(lower)) workMode = 'On-site';

  const locMatch = rawJD.match(/(?:location|based in|office)\s*:\s*([^\n|]+)/i);
  const location = locMatch ? locMatch[1].trim() : workMode === 'Remote' ? 'Remote (Global)' : 'San Francisco, CA / Hybrid';

  const salaryMatch = rawJD.match(/(\$|€|£|₹)\s*[\d,.]+\s*[kKlL]?\s*(?:-|to|–)\s*(\$|€|£|₹)?\s*[\d,.]+\s*[kKlL]?/);
  const salaryRange = salaryMatch
    ? salaryMatch[0].trim()
    : seniority === 'Staff / Principal'
      ? '$185,000 – $235,000 + Equity (Est.)'
      : seniority === 'Senior'
        ? '$145,000 – $185,000 + Equity (Est.)'
        : '$100,000 – $135,000 (Est.)';

  const detected = extractSkillsFromText(rawJD);
  const niceSectionText = extractBullets(rawJD, ['nice to have', 'preferred', 'bonus', 'plus']).join(' ').toLowerCase();

  const mustHaveSkills: string[] = [];
  const niceToHaveSkills: string[] = [];
  for (const s of detected) {
    if (niceSectionText && containsTerm(niceSectionText, s.matchedAlias)) {
      niceToHaveSkills.push(s.canonical);
    } else if (mustHaveSkills.length < 10) {
      mustHaveSkills.push(s.canonical);
    } else {
      niceToHaveSkills.push(s.canonical);
    }
  }

  const responsibilities = extractBullets(rawJD, ['responsibilities', 'what you will do', "what you'll do", 'key duties', 'your impact']);
  const qualifications = extractBullets(rawJD, ['requirements', 'qualifications', 'what we are looking for', 'must have', 'who you are']);
  const benefits = extractBullets(rawJD, ['benefits', 'perks', 'what we offer', 'compensation']);

  const biasFlags = detectBiasFlags(rawJD);
  const hasSalary = Boolean(salaryMatch);
  const hasBenefits = benefits.length > 0 || /health|401k|equity|pto|vacation/.test(lower);
  const wordCount = rawJD.split(/\s+/).filter(Boolean).length;

  const inclusivityScore = Math.max(45, 100 - biasFlags.reduce((acc, f) => acc + (f.severity === 'high' ? 14 : f.severity === 'medium' ? 8 : 4), 0));
  const clarityScore = Math.min(96, Math.max(52, (wordCount > 180 ? 78 : 62) + (responsibilities.length >= 3 ? 10 : 0) + (qualifications.length >= 3 ? 8 : 0)));
  const completenessScore = Math.min(98, 45 + (hasSalary ? 18 : 0) + (hasBenefits ? 12 : 0) + (mustHaveSkills.length >= 4 ? 13 : 5) + (responsibilities.length > 0 ? 10 : 0));
  const qualityScore = Math.round(inclusivityScore * 0.3 + clarityScore * 0.35 + completenessScore * 0.35);

  const redFlags: string[] = [];
  if (!hasSalary) redFlags.push('No salary range listed — pay transparency increases qualified applications by ~35%.');
  if (mustHaveSkills.length > 9) redFlags.push('High number of must-have skills may deter strong candidates who meet 70–80% of requirements.');
  if (wordCount < 150) redFlags.push('JD is unusually brief and may lack enough role context for candidates and scoring accuracy.');
  if (biasFlags.some((f) => f.severity === 'high')) redFlags.push('Contains high-severity exclusionary or biased phrasing that creates compliance & brand risk.');
  if (!/remote|hybrid|on-?site|in-?office/i.test(rawJD)) redFlags.push('Work arrangement (Remote / Hybrid / On-site) is not explicitly defined.');

  const recommendations: string[] = [];
  if (!hasSalary) recommendations.push('Add a transparent compensation band and equity/bonus structure.');
  if (biasFlags.length > 0) recommendations.push(`Replace ${biasFlags.length} flagged term(s) with inclusive, outcomes-based language.`);
  recommendations.push('Separate strictly required Day-1 skills from learnable "nice-to-have" skills.');
  recommendations.push('Highlight first 90-day outcomes so top performers can visualize impact.');

  const domainKeywords = Array.from(new Set(detected.map((d) => d.domain))).slice(0, 6);

  const cleanPrefix = title.toLowerCase().includes(seniority.toLowerCase().split('/')[0].trim())
    ? title
    : `${seniority} ${title}`;
  return {
    title,
    department,
    seniority,
    employmentType: /contract|freelance/.test(lower) ? 'Contract' : /part-time/.test(lower) ? 'Part-Time' : 'Full-Time',
    location,
    workMode,
    experienceMin: exp.min,
    experienceMax: exp.max,
    salaryRange,
    summary: `${cleanPrefix} role in ${department} (${workMode}, ${exp.min}–${exp.max} yrs experience). Core focus centers on ${(mustHaveSkills.slice(0, 4).join(', ') || 'cross-functional execution')}. JD scores ${qualityScore}/100 overall with ${biasFlags.length} inclusivity alert(s).`,
    qualityScore,
    inclusivityScore,
    clarityScore,
    completenessScore,
    mustHaveSkills: mustHaveSkills.length ? mustHaveSkills : ['Communication', 'Problem Solving', 'Stakeholder Management'],
    niceToHaveSkills,
    domainKeywords: domainKeywords.length ? domainKeywords : ['Enterprise Software'],
    responsibilities: responsibilities.length
      ? responsibilities
      : ['Own end-to-end delivery of core product and technical milestones.', 'Collaborate closely with cross-functional partners across Product, Design, and Engineering.', 'Mentor teammates and contribute to engineering/operational excellence.'],
    qualifications: qualifications.length
      ? qualifications
      : [`${exp.min}+ years of progressive experience in ${title.toLowerCase()} or equivalent roles.`, `Strong hands-on proficiency in ${mustHaveSkills.slice(0, 3).join(', ') || 'relevant tools'}.`, 'Demonstrated track record shipping measurable business outcomes.'],
    benefits: benefits.length ? benefits : ['Competitive compensation', 'Comprehensive health benefits', 'Flexible working model'],
    redFlags,
    biasFlags,
    recommendations,
    suggestedTitles: [
      title,
      title.replace(/Senior/i, 'Staff').replace(/Engineer/i, 'Developer'),
      `${seniority} ${department === 'Engineering' ? 'Software Engineer' : department + ' Specialist'}`,
    ].filter((v, i, a) => v && a.indexOf(v) === i),
    interviewQuestions: [
      {
        question: `Walk us through a complex project where you leveraged ${mustHaveSkills[0] || 'your core expertise'} to drive measurable impact.`,
        category: 'Technical',
        signal: 'Depth of ownership, architectural tradeoffs, and quantified outcomes.',
      },
      {
        question: `How would you diagnose and resolve a sudden performance or reliability bottleneck involving ${mustHaveSkills[1] || 'a critical system'}?`,
        category: 'System Design',
        signal: 'Structured debugging, observability instincts, and pragmatic prioritization.',
      },
      {
        question: 'Tell me about a time you disagreed with a product or technical decision. How did you align the team?',
        category: 'Behavioral',
        signal: 'Constructive conflict resolution, data-driven influence, and humility.',
      },
      {
        question: 'In your first 90 days here, what signals would you look for to decide where to make the biggest impact?',
        category: 'Culture Fit',
        signal: 'Autonomous ramp-up mindset and alignment with team goals.',
      },
    ],
    analyzedAt: new Date().toISOString(),
    meta: LOCAL_META(Date.now() - startedAt, 'Analyzed instantly with HireIQ Local NLP'),
  };
}

export function generateBooleanString(config: BooleanConfig, platform: BooleanPlatform): string {
  const quote = (s: string) => {
    const clean = s.trim().replace(/^["']|["']$/g, '');
    if (!clean) return '';
    return clean.includes(' ') || clean.includes('/') || clean.includes('.') || clean.includes('+') ? `"${clean}"` : clean;
  };

  const expandTerm = (term: string): string => {
    if (!config.includeSynonyms) return quote(term);
    const entry = SKILL_TAXONOMY.find(
      (t) => t.canonical.toLowerCase() === term.toLowerCase() || t.aliases.includes(term.toLowerCase())
    );
    if (!entry) return quote(term);
    const terms = Array.from(new Set([entry.canonical, ...entry.aliases.slice(0, 2)])).map(quote).filter(Boolean);
    return terms.length > 1 ? `(${terms.join(' OR ')})` : terms[0];
  };

  const titleGroup = config.titles.length
    ? `(${config.titles.map(quote).filter(Boolean).join(' OR ')})`
    : '';

  const mustList =
    config.strictness === 'strict'
      ? config.mustHave
      : config.strictness === 'balanced'
        ? config.mustHave.slice(0, Math.max(3, Math.ceil(config.mustHave.length * 0.7)))
        : config.mustHave.slice(0, Math.max(2, Math.ceil(config.mustHave.length * 0.4)));

  const mustGroup = mustList.map(expandTerm).filter(Boolean).join(' AND ');

  const optionalPool = config.strictness === 'broad'
    ? [...config.mustHave.slice(2), ...config.optionalSkills]
    : config.optionalSkills;
  const optGroup = optionalPool.length && config.strictness !== 'strict'
    ? `(${Array.from(new Set(optionalPool)).slice(0, 6).map(quote).filter(Boolean).join(' OR ')})`
    : '';

  const locGroup = config.locations.length
    ? `(${config.locations.map(quote).filter(Boolean).join(' OR ')})`
    : '';

  const eduGroup = config.education.length
    ? `(${config.education.map(quote).filter(Boolean).join(' OR ')})`
    : '';

  const excludeTerms = config.exclude.map(quote).filter(Boolean);

  if (platform === 'xray-linkedin') {
    const parts = ['site:linkedin.com/in/', titleGroup, mustGroup, optGroup, locGroup, eduGroup].filter(Boolean);
    if (config.openToWorkBoost) parts.push('("open to work" OR "open to opportunities" OR "seeking")');
    const negs = excludeTerms.map((e) => `-${e}`).join(' ');
    return `${parts.join(' ')} ${negs}`.trim();
  }

  if (platform === 'xray-github') {
    const parts = ['site:github.com', titleGroup || '', mustGroup, locGroup, '-inurl:tab', '-inurl:issues', '-inurl:pull'].filter(Boolean);
    if (excludeTerms.length) parts.push(...excludeTerms.slice(0, 4).map((e) => `-${e}`));
    return parts.join(' ').trim();
  }

  if (platform === 'indeed') {
    const parts = [titleGroup ? `title:${titleGroup}` : '', mustGroup, optGroup, locGroup].filter(Boolean);
    const negs = excludeTerms.map((e) => `-${e}`).join(' ');
    return `${parts.join(' ')} ${negs}`.trim();
  }

  if (platform === 'dice-naukri') {
    const parts = [titleGroup, mustGroup, optGroup, locGroup].filter(Boolean);
    const negs = excludeTerms.length ? `NOT (${excludeTerms.join(' OR ')})` : '';
    return `${parts.join(' AND ')} ${negs}`.trim();
  }

  // LinkedIn Recruiter default
  const parts = [titleGroup, mustGroup, optGroup, locGroup, eduGroup].filter(Boolean);
  if (config.openToWorkBoost) parts.push('("open to work" OR "actively looking")');
  const negs = excludeTerms.length ? `NOT (${excludeTerms.join(' OR ')})` : '';
  return `${parts.join(' AND ')} ${negs}`.trim();
}

export function buildDefaultBooleanFromJD(jd: JDAnalysis | null): BooleanConfig {
  if (!jd) {
    return {
      titles: ['Senior Full-Stack Engineer', 'Full Stack Developer', 'Staff Software Engineer'],
      mustHave: ['React', 'TypeScript', 'Node.js', 'PostgreSQL', 'AWS'],
      optionalSkills: ['Next.js', 'GraphQL', 'Docker', 'Kubernetes'],
      locations: ['United States', 'Remote'],
      exclude: ['intern', 'recruiter', 'freelance'],
      education: [],
      strictness: 'balanced',
      includeSynonyms: true,
      openToWorkBoost: false,
    };
  }
  return {
    titles: jd.suggestedTitles.length ? jd.suggestedTitles : [jd.title],
    mustHave: jd.mustHaveSkills.slice(0, 7),
    optionalSkills: jd.niceToHaveSkills.slice(0, 6),
    locations: jd.workMode === 'Remote' ? ['Remote'] : [jd.location.split('/')[0].trim()],
    exclude: ['intern', 'bootcamp', 'recruiter', 'tutor'],
    education: [],
    strictness: 'balanced',
    includeSynonyms: true,
    openToWorkBoost: false,
  };
}

function extractEvidenceLine(resumeText: string, terms: string[]): string | undefined {
  const sentences = resumeText
    .split(/\n+|(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 18 && s.length < 240);

  for (const s of sentences) {
    if (terms.some((t) => containsTerm(s, t))) {
      return s.replace(/^[-•*▪◦]\s*/, '');
    }
  }
  return undefined;
}

function parseResumeYears(text: string): number {
  const explicit = text.match(/(\d{1,2})\s*\+?\s*(?:years|yrs)\s*(?:of)?\s*(?:experience|exp)/i);
  if (explicit) return Math.min(30, Math.max(0, parseInt(explicit[1], 10)));

  const yearRanges = [...text.matchAll(/(20\d{2}|19\d{2})\s*(?:-|–|to)\s*(20\d{2}|present|current|now)/gi)];
  if (yearRanges.length > 0) {
    const currentYear = new Date().getFullYear();
    const starts = yearRanges.map((m) => parseInt(m[1], 10));
    const earliest = Math.min(...starts);
    if (earliest >= 1985 && earliest <= currentYear) {
      return Math.min(30, Math.max(1, currentYear - earliest));
    }
  }
  return 4;
}

function parseCandidateHeader(text: string, fallbackName = 'Candidate') {
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
  const emailMatch = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  const phoneMatch = text.match(/(?:\+?\d{1,3}[\s.-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}/);
  const linkedinMatch = text.match(/(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/[a-zA-Z0-9_-]+/i);

  const firstLine = lines[0]?.replace(/^(name|candidate)\s*:\s*/i, '').trim() || fallbackName;
  const name =
    firstLine.length > 2 && firstLine.length < 48 && !firstLine.includes('@')
      ? firstLine.split(/[|•,–-]/)[0].trim()
      : fallbackName;

  const secondLine = lines[1] || '';
  let currentTitle = 'Software Professional';
  let currentCompany = 'Undisclosed';
  if (secondLine && secondLine.length < 90 && !secondLine.includes('@')) {
    const parts = secondLine.split(/\s+at\s+|\s+@\s+|\s*\|\s*/i);
    currentTitle = parts[0].trim();
    if (parts[1] && !/\b(?:\d{4}|remote|ca|ny|tx|uk|india)\b/i.test(parts[1])) {
      currentCompany = parts[1].trim();
    }
  } else {
    const roleMatch = text.match(/(?:Senior|Staff|Lead|Principal|Junior)?\s*(?:Software|Full-?Stack|Frontend|Backend|Data|ML|AI|Product|DevOps|Cloud)\s*(?:Engineer|Developer|Manager|Architect|Designer|Scientist)/i);
    if (roleMatch) currentTitle = roleMatch[0].trim();
  }

  const companyMatch = text.match(/(?:^|\n)\s*(?:Company|Employer|Current Company)\s*:\s*([^\n]+)/i);
  if (companyMatch) currentCompany = companyMatch[1].trim();

  const locMatch = text.match(/\b([A-Z][a-z]+(?:\s[A-Z][a-z]+)?,\s*(?:CA|NY|TX|WA|MA|IL|CO|FL|GA|UK|India|Canada|Remote|[A-Z]{2}))\b/);
  const location = locMatch ? locMatch[1] : /remote/i.test(text.slice(0, 300)) ? 'Remote' : 'Location Not Specified';

  const eduMatch = text.match(/(?:^|[\n•|,\s])((?:B\.S\.|B\.Tech|B\.E\.|M\.S\.|M\.Tech|M\.E\.|MBA|Ph\.D\.|BS\s+in|MS\s+in|Bachelor(?:'s)?\s+(?:of|in)|Master(?:'s)?\s+(?:of|in))[^\n]{0,80})/);
  const education = eduMatch ? eduMatch[1].trim().replace(/[.,;]+$/, '') : 'Not specified';

  return {
    name,
    email: emailMatch ? emailMatch[0] : '',
    phone: phoneMatch ? phoneMatch[0] : '',
    linkedinUrl: linkedinMatch ? (linkedinMatch[0].startsWith('http') ? linkedinMatch[0] : `https://${linkedinMatch[0]}`) : undefined,
    currentTitle,
    currentCompany,
    location,
    education,
  };
}

export function getVerdictFromScore(score: number): FitVerdict {
  if (score >= 82) return 'Strong Match';
  if (score >= 68) return 'Good Fit';
  if (score >= 50) return 'Maybe / Review';
  return 'Low Match';
}

export function screenResumeLocally(params: {
  jobId: string;
  rawResumeText: string;
  jdAnalysis: JDAnalysis;
  weights: RubricWeights;
  fileName?: string;
  startedAt?: number;
}): Candidate {
  const { jobId, rawResumeText, jdAnalysis, weights, fileName, startedAt = Date.now() } = params;
  const fallbackName = fileName ? fileName.replace(/\.(pdf|docx|txt|md)$/i, '').replace(/[_-]+/g, ' ') : 'Candidate';
  const header = parseCandidateHeader(rawResumeText, fallbackName);
  const yearsExperience = parseResumeYears(rawResumeText);

  const lower = rawResumeText.toLowerCase();
  const skillEvidence: SkillEvidence[] = [];
  const matchedSkills: string[] = [];
  const partialSkills: string[] = [];
  const missingSkills: string[] = [];

  const checkSkill = (skill: string, importance: 'must-have' | 'nice-to-have') => {
    const entry = SKILL_TAXONOMY.find((t) => t.canonical.toLowerCase() === skill.toLowerCase());
    const aliases = entry ? Array.from(new Set([skill, ...entry.aliases])) : [skill];
    const directHit = aliases.some((a) => containsTerm(rawResumeText, a));

    if (directHit) {
      matchedSkills.push(skill);
      skillEvidence.push({
        skill,
        status: 'met',
        importance,
        evidence: extractEvidenceLine(rawResumeText, aliases) || `Explicitly mentions ${skill} in resume.`,
      });
      return;
    }

    // Check same-domain transferable skill as partial match
    if (entry) {
      const sibling = SKILL_TAXONOMY.find(
        (t) => t.domain === entry.domain && t.canonical !== entry.canonical && t.aliases.some((a) => containsTerm(rawResumeText, a))
      );
      if (sibling) {
        partialSkills.push(skill);
        skillEvidence.push({
          skill,
          status: 'partial',
          importance,
          evidence: `No direct ${skill} mention, but shows adjacent ${entry.domain} experience with ${sibling.canonical}.`,
        });
        return;
      }
    }

    missingSkills.push(skill);
    skillEvidence.push({
      skill,
      status: 'missing',
      importance,
      evidence: undefined,
    });
  };

  jdAnalysis.mustHaveSkills.forEach((s) => checkSkill(s, 'must-have'));
  jdAnalysis.niceToHaveSkills.forEach((s) => checkSkill(s, 'nice-to-have'));

  // 1. Skills score
  const mustTotal = Math.max(1, jdAnalysis.mustHaveSkills.length);
  const mustMet = skillEvidence.filter((s) => s.importance === 'must-have' && s.status === 'met').length;
  const mustPartial = skillEvidence.filter((s) => s.importance === 'must-have' && s.status === 'partial').length;
  const niceTotal = jdAnalysis.niceToHaveSkills.length;
  const niceMet = skillEvidence.filter((s) => s.importance === 'nice-to-have' && s.status === 'met').length;
  const mustRatio = (mustMet + mustPartial * 0.45) / mustTotal;
  const niceRatio = niceTotal > 0 ? niceMet / niceTotal : 0.7;
  const skillsScore = Math.round(weights.skills * Math.min(1, mustRatio * 0.8 + niceRatio * 0.2));

  // 2. Experience score
  let expRatio = 0.5;
  if (yearsExperience >= jdAnalysis.experienceMin && yearsExperience <= jdAnalysis.experienceMax + 3) {
    expRatio = 0.96;
  } else if (yearsExperience > jdAnalysis.experienceMax + 3) {
    expRatio = 0.85;
  } else if (yearsExperience >= Math.max(1, jdAnalysis.experienceMin - 1)) {
    expRatio = 0.78;
  } else {
    expRatio = Math.max(0.28, yearsExperience / Math.max(1, jdAnalysis.experienceMin));
  }
  const experienceScore = Math.round(weights.experience * expRatio);

  // 3. Domain & Role Alignment
  const titleWords = jdAnalysis.title.toLowerCase().split(/\s+/).filter((w) => w.length > 3);
  const titleHit = titleWords.filter((w) => header.currentTitle.toLowerCase().includes(w) || lower.includes(w)).length;
  const domainHits = jdAnalysis.domainKeywords.filter((d) => lower.includes(d.toLowerCase())).length;
  const domainRatio = Math.min(1, 0.42 + (titleHit / Math.max(1, titleWords.length)) * 0.42 + domainHits * 0.08);
  const domainScore = Math.round(weights.domain * domainRatio);

  // 4. Education & Certs
  const hasDegree = /b\.?s\.?|b\.?tech|b\.?e\.?|m\.?s\.?|m\.?tech|mba|ph\.?d|bachelor|master|computer science/i.test(rawResumeText);
  const hasCert = /aws certified|cka|ckad|pmp|scrum master|gcp|azure certified|certification/i.test(rawResumeText);
  const eduRatio = hasDegree && hasCert ? 1 : hasDegree ? 0.82 : hasCert ? 0.72 : 0.52;
  const educationScore = Math.round(weights.education * eduRatio);

  // 5. Quantified Impact & Achievements
  const metricMatches = rawResumeText.match(/\b\d+(?:\.\d+)?%|\$\d+[kKmMbB]?|\b\d+x\b|\b\d+\s*(?:million|users|ms|requests|engineers|team)/gi) || [];
  const actionVerbs = rawResumeText.match(/\b(led|built|architected|scaled|reduced|increased|launched|owned|shipped|mentored|delivered|optimized|migrated)\b/gi) || [];
  const impactRatio = Math.min(1, 0.35 + Math.min(metricMatches.length, 6) * 0.08 + Math.min(actionVerbs.length, 6) * 0.03);
  const impactScore = Math.round(weights.impact * impactRatio);

  // 6. Presentation & Clarity
  const wordCount = rawResumeText.split(/\s+/).filter(Boolean).length;
  const hasEmail = Boolean(header.email);
  const hasStructure = /experience|education|skills|summary|projects/i.test(rawResumeText);
  const presRatio = Math.min(1, 0.45 + (hasEmail ? 0.2 : 0) + (hasStructure ? 0.2 : 0) + (wordCount >= 180 ? 0.15 : 0));
  const presentationScore = Math.round(weights.presentation * presRatio);

  const breakdown: ScoreBreakdownItem[] = [
    {
      key: 'skills',
      label: 'Core & Required Skills',
      score: skillsScore,
      maxScore: weights.skills,
      rationale: `${mustMet}/${jdAnalysis.mustHaveSkills.length} must-have skills verified${mustPartial ? `, ${mustPartial} transferable` : ''}; ${niceMet}/${jdAnalysis.niceToHaveSkills.length} nice-to-have matched.`,
    },
    {
      key: 'experience',
      label: 'Relevant Experience',
      score: experienceScore,
      maxScore: weights.experience,
      rationale: `${yearsExperience} yrs parsed vs ${jdAnalysis.experienceMin}–${jdAnalysis.experienceMax} yrs target range.`,
    },
    {
      key: 'domain',
      label: 'Role & Domain Fit',
      score: domainScore,
      maxScore: weights.domain,
      rationale: `Current title "${header.currentTitle}" aligns with ${jdAnalysis.department} / ${jdAnalysis.title} scope.`,
    },
    {
      key: 'education',
      label: 'Education & Certifications',
      score: educationScore,
      maxScore: weights.education,
      rationale: `${hasDegree ? 'Relevant degree detected' : 'Degree not clearly specified'}${hasCert ? ' + industry certification(s)' : ''}.`,
    },
    {
      key: 'impact',
      label: 'Quantified Impact',
      score: impactScore,
      maxScore: weights.impact,
      rationale: `Detected ${metricMatches.length} quantified metric(s) and ${actionVerbs.length} ownership/action verb(s).`,
    },
    {
      key: 'presentation',
      label: 'Resume Clarity & Signals',
      score: presentationScore,
      maxScore: weights.presentation,
      rationale: `${wordCount} words parsed, ${hasStructure ? 'clear structured sections' : 'limited section headers'}.`,
    },
  ];

  const totalScore = Math.min(100, Math.max(0, breakdown.reduce((sum, b) => sum + b.score, 0)));
  const verdict = getVerdictFromScore(totalScore);

  const keyAchievements = rawResumeText
    .split('\n')
    .map((l) => l.replace(/^[-•*▪◦]\s*/, '').trim())
    .filter((l) => l.length > 28 && l.length < 220 && /(\d+%|\$\d|\d+x|\d+\s*(?:users|million|engineers|k\b|ms))/i.test(l))
    .slice(0, 4);

  const strengths: string[] = [];
  if (mustMet > 0) strengths.push(`Verified hands-on match across ${mustMet} must-have skills (${matchedSkills.slice(0, 4).join(', ')}).`);
  if (yearsExperience >= jdAnalysis.experienceMin) strengths.push(`Meets experience bar with ~${yearsExperience} years in industry.`);
  if (keyAchievements.length >= 2) strengths.push(`Strong results orientation with ${keyAchievements.length}+ quantified achievements.`);
  if (/led|mentor|architect|tech lead/i.test(rawResumeText)) strengths.push('Demonstrates technical leadership, architecture, or mentoring signals.');
  if (!strengths.length) strengths.push('Shows foundational background relevant to the role.');

  const gapsAndFlags: string[] = [];
  const missingMust = skillEvidence.filter((s) => s.importance === 'must-have' && s.status === 'missing').map((s) => s.skill);
  if (missingMust.length) gapsAndFlags.push(`Missing must-have JD skills: ${missingMust.slice(0, 4).join(', ')}.`);
  if (yearsExperience < jdAnalysis.experienceMin) gapsAndFlags.push(`Slightly below target experience (${yearsExperience} yrs vs ${jdAnalysis.experienceMin}+ yrs required).`);
  if (!header.email) gapsAndFlags.push('Contact email not detected in resume header.');
  if (metricMatches.length === 0) gapsAndFlags.push('No quantified business/engineering impact metrics found — probe for outcomes during screen.');

  const interviewFocus = [
    missingMust.length
      ? `Validate ramp-up speed or hands-on exposure to ${missingMust.slice(0, 2).join(' and ')}.`
      : `Deep-dive into architecture decisions involving ${matchedSkills.slice(0, 2).join(' and ') || 'core stack'}.`,
    keyAchievements[0]
      ? `Ask candidate to unpack their specific contribution behind: "${keyAchievements[0].slice(0, 90)}..."`
      : 'Probe for measurable metrics and production ownership in most recent role.',
    'Confirm compensation expectations, notice period, and remote/hybrid alignment.',
  ];

  const aiSummary = `${header.name} (${header.currentTitle}, ${yearsExperience} yrs) scores ${totalScore}/100 (${verdict}) against ${jdAnalysis.title}. Strongest signal is ${matchedSkills.slice(0, 3).join(', ') || 'domain alignment'}${missingMust.length ? `, with primary gap in ${missingMust.slice(0, 2).join(', ')}` : ' with broad coverage of required skills'}.`;

  return {
    id: `cand_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    jobId,
    name: header.name,
    email: header.email,
    phone: header.phone,
    location: header.location,
    currentTitle: header.currentTitle,
    currentCompany: header.currentCompany,
    yearsExperience,
    education: header.education,
    linkedinUrl: header.linkedinUrl,
    sourceFileName: fileName,
    rawResumeText,
    stage: totalScore >= 78 ? 'shortlisted' : 'screened',
    totalScore,
    verdict,
    breakdown,
    skillEvidence,
    matchedSkills,
    partialSkills,
    missingSkills,
    strengths,
    gapsAndFlags,
    keyAchievements,
    aiSummary,
    interviewFocus,
    salaryAlignment: yearsExperience > jdAnalysis.experienceMax + 2 ? 'May sit near top/above band' : 'Aligned with target band',
    noticePeriodEstimate: /immediate|available now/i.test(rawResumeText) ? 'Immediate' : '2–4 weeks (est.)',
    recruiterNotes: '',
    tags: [verdict, ...(yearsExperience >= 7 ? ['Senior Talent'] : [])],
    screenedAt: new Date().toISOString(),
    meta: LOCAL_META(Date.now() - startedAt, 'Explainable local rubric scoring'),
  };
}

export function answerAgentLocally(prompt: string, job: JobRequisition, startedAt = Date.now()): string {
  const q = prompt.toLowerCase();
  const sorted = [...job.candidates].sort((a, b) => b.totalScore - a.totalScore);
  const top = sorted[0];
  const second = sorted[1];
  const jd = job.jdAnalysis;

  if (q.includes('outreach') || q.includes('email') && !q.includes('reject')) {
    const target = sorted.find((c) => q.includes(c.name.toLowerCase().split(' ')[0])) || top;
    if (!target) return 'Screen at least one candidate first so I can personalize an outreach email with their verified achievements.';
    return [
      `### Personalized Outreach Email — ${target.name}`,
      `**Subject:** Quick note regarding our ${job.title} role (${jd?.workMode || 'Flexible'})`,
      '',
      `Hi ${target.name.split(' ')[0]},`,
      '',
      `I came across your profile as **${target.currentTitle}** at **${target.currentCompany}** — your hands-on experience with **${target.matchedSkills.slice(0, 3).join(', ') || 'this space'}** really stood out${target.keyAchievements[0] ? ` (especially: "${target.keyAchievements[0].slice(0, 95)}")` : ''}.`,
      '',
      `We're hiring a **${job.title}** in our ${job.department} team (${jd?.salaryRange || 'competitive package + equity'}). Given your ${target.yearsExperience}+ years of background, I think the scope would align strongly with what you've been building.`,
      '',
      `Would you be open to a quick 15-minute intro chat this week? Happy to send over the full charter beforehand.`,
      '',
      `Best,  \nHiring Team`,
    ].join('\n');
  }

  if (q.includes('reject')) {
    const target = sorted.find((c) => q.includes(c.name.toLowerCase().split(' ')[0])) || sorted[sorted.length - 1];
    const name = target ? target.name.split(' ')[0] : '[Candidate Name]';
    return [
      `### Empathetic Rejection Email — ${target ? target.name : 'Candidate'}`,
      `**Subject:** Update on your application for ${job.title}`,
      '',
      `Hi ${name},`,
      '',
      `Thank you sincerely for taking the time to share your background for our **${job.title}** role. We appreciated learning more about your work${target?.matchedSkills[0] ? ` with ${target.matchedSkills.slice(0, 2).join(' and ')}` : ''}.`,
      '',
      `After reviewing all applications carefully against our current rubric, we've decided to move forward with candidates whose recent experience aligns more closely with our immediate ${target?.missingSkills[0] ? `needs around ${target.missingSkills.slice(0, 2).join(' & ')}` : 'technical priorities'}.`,
      '',
      `With your permission, we'd love to keep your profile on file for upcoming ${job.department} openings. Wishing you the very best in your next chapter!`,
      '',
      `Warm regards,  \nTalent Acquisition Team`,
    ].join('\n');
  }

  if (q.includes('compare') || q.includes('top 2') || q.includes('leaderboard') || q.includes('rank')) {
    if (sorted.length === 0) return 'No candidates have been screened yet for this role. Head to **Resume Screener** to upload or paste resumes!';
    const rows = sorted.slice(0, 5).map(
      (c, i) => `| #${i + 1} | **${c.name}** | **${c.totalScore}/100** | ${c.verdict} | ${c.yearsExperience} yrs | ${c.missingSkills.slice(0, 2).join(', ') || 'None'} |`
    );
    return [
      `### Candidate Ranking Summary — ${job.title}`,
      '',
      `| Rank | Candidate | Score | Verdict | Exp | Key Gaps |`,
      `| --- | --- | --- | --- | --- | --- |`,
      ...rows,
      '',
      top && second
        ? `**Recommendation:** **${top.name}** leads **${second.name}** by **${top.totalScore - second.totalScore} points**, primarily driven by stronger match in **${top.matchedSkills.slice(0, 3).join(', ')}**. Consider advancing the top ${Math.min(3, sorted.filter((c) => c.totalScore >= 68).length || 1)} to hiring manager review.`
        : `**Recommendation:** Advance **${top.name}** (${top.totalScore}/100) for first-round technical screen.`,
    ].join('\n');
  }

  if (q.includes('interview') || q.includes('scorecard') || q.includes('question')) {
    const target = sorted.find((c) => q.includes(c.name.toLowerCase().split(' ')[0])) || top;
    return [
      `### 45-Min Structured Interview Guide ${target ? `— ${target.name}` : `— ${job.title}`}`,
      '',
      `1. **Warm-up & Motivation (5 min):** Align on role scope, team stage, and career trajectory.`,
      `2. **Technical Deep Dive (15 min):** Probe **${(target?.matchedSkills || jd?.mustHaveSkills || ['core technical skills']).slice(0, 2).join(' & ')}** architecture and real production tradeoffs.`,
      `3. **Gap Validation (10 min):** ${target?.missingSkills?.length ? `Explore hands-on familiarity and learning speed for **${target.missingSkills.slice(0, 2).join(', ')}**.` : 'Validate scalability, testing discipline, and mentoring impact.'}`,
      `4. **Behavioral & Ownership (10 min):** Unpack conflict resolution, cross-functional influence, and ambiguity handling.`,
      `5. **Candidate Q&A (5 min):** Leave room for honest questions about culture and growth.`,
      '',
      `**Scorecard Criteria:** Rate 1–4 across Technical Depth, Problem Solving, Communication, and Ownership.`,
    ].join('\n');
  }

  if (q.includes('boolean') || q.includes('sourc')) {
    const li = generateBooleanString(job.booleanConfig, 'linkedin');
    const xray = generateBooleanString(job.booleanConfig, 'xray-linkedin');
    return [
      `### Sourcing & Boolean Strategy — ${job.title}`,
      '',
      `**LinkedIn Recruiter String (${job.booleanConfig.strictness}):**`,
      `\`${li}\``,
      '',
      `**Google X-Ray String:**`,
      `\`${xray}\``,
      '',
      `**3 Quick Refinements:**`,
      `- Switch to **Strict** mode if volume exceeds 250 profiles; **Broad** if under 40.`,
      `- Add competitor or adjacent high-signal company filters in LinkedIn Recruiter.`,
      `- Toggle **Open to Work Boost** in the Boolean Builder to prioritize high-response talent.`,
    ].join('\n');
  }

  if (q.includes('bias') || q.includes('jd') || q.includes('inclusiv')) {
    if (!jd) return 'Paste a Job Description in **JD Analyzer** first and run analysis to audit bias and inclusivity.';
    return [
      `### JD Quality & Bias Audit — ${jd.title}`,
      `- **Overall Score:** ${jd.qualityScore}/100 | **Inclusivity:** ${jd.inclusivityScore}/100 | **Clarity:** ${jd.clarityScore}/100`,
      `- **Flagged Terms (${jd.biasFlags.length}):** ${jd.biasFlags.length ? jd.biasFlags.map((b) => `\`${b.term}\` → *${b.suggestion}*`).join('; ') : 'No biased phrasing detected!'}`,
      `- **Top Fix:** ${jd.recommendations[0] || 'Keep requirements concise and outcomes-focused.'}`,
    ].join('\n');
  }

  return [
    `### HireIQ Agent Brief — ${job.title}`,
    `I have live context across your **${jd ? `JD (${jd.qualityScore}/100 quality)` : 'draft JD'}**, Boolean sourcing rules, and **${sorted.length} screened candidate(s)**.`,
    '',
    sorted.length
      ? `- **Top Candidate:** **${top.name}** (${top.totalScore}/100 — ${top.verdict})\n- **Average Score:** ${Math.round(sorted.reduce((a, b) => a + b.totalScore, 0) / sorted.length)}/100\n- **Shortlisted:** ${sorted.filter((c) => c.stage === 'shortlisted').length}`
      : '- Upload or paste resumes in **Resume Screener** to unlock live rankings and comparison insights.',
    '',
    `Try asking me to: *"Compare my top 2 candidates"*, *"Draft outreach to ${top?.name?.split(' ')[0] || 'the top candidate'}"*, *"Generate a 45-min interview guide"*, or *"Audit my JD for bias"*.`,
  ].join('\n');
}
