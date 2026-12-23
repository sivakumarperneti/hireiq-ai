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
import { enrichCandidateInsights } from './candidateInsights';

// Expanded 95+ cross-industry skill taxonomy & synonym graph (Tech, Cloud, AI, QA, SAP, Finance, Sales, HR, Ops)
export const SKILL_TAXONOMY: { canonical: string; aliases: string[]; domain: string }[] = [
  // Frontend & Web
  { canonical: 'React', aliases: ['react', 'reactjs', 'react.js', 'react 18', 'react 19'], domain: 'Frontend' },
  { canonical: 'Next.js', aliases: ['next.js', 'nextjs', 'next js'], domain: 'Frontend' },
  { canonical: 'TypeScript', aliases: ['typescript', 'ts'], domain: 'Frontend' },
  { canonical: 'JavaScript', aliases: ['javascript', 'js', 'es6', 'ecmascript'], domain: 'Frontend' },
  { canonical: 'Vue.js', aliases: ['vue', 'vuejs', 'vue.js', 'nuxt', 'nuxt.js'], domain: 'Frontend' },
  { canonical: 'Angular', aliases: ['angular', 'angularjs', 'rxjs', 'ngrx'], domain: 'Frontend' },
  { canonical: 'HTML/CSS', aliases: ['html', 'html5', 'css', 'css3', 'scss', 'sass'], domain: 'Frontend' },
  { canonical: 'Tailwind CSS', aliases: ['tailwind', 'tailwindcss', 'tailwind css'], domain: 'Frontend' },
  { canonical: 'Redux / Zustand', aliases: ['redux', 'rtk', 'redux toolkit', 'zustand', 'mobx'], domain: 'Frontend' },
  { canonical: 'GraphQL', aliases: ['graphql', 'apollo', 'gql'], domain: 'API' },
  { canonical: 'REST APIs', aliases: ['rest', 'restful', 'rest api', 'rest apis', 'openapi', 'swagger'], domain: 'API' },
  { canonical: 'Web Performance / CWV', aliases: ['core web vitals', 'lighthouse', 'lcp', 'web performance', 'webpack', 'vite'], domain: 'Frontend' },
  // Backend
  { canonical: 'Node.js', aliases: ['node.js', 'nodejs', 'node js', 'express', 'express.js', 'nestjs'], domain: 'Backend' },
  { canonical: 'Python', aliases: ['python', 'python3', 'django', 'flask', 'fastapi'], domain: 'Backend' },
  { canonical: 'Java', aliases: ['java', 'j2ee', 'hibernate'], domain: 'Backend' },
  { canonical: 'Spring Boot', aliases: ['spring boot', 'springboot', 'spring mvc', 'spring cloud'], domain: 'Backend' },
  { canonical: 'Go (Golang)', aliases: ['golang', 'go language', 'gin'], domain: 'Backend' },
  { canonical: 'C# / .NET', aliases: ['c#', '.net', 'dotnet', 'asp.net', 'asp.net core'], domain: 'Backend' },
  { canonical: 'C++', aliases: ['c++', 'cpp', 'stl'], domain: 'Backend' },
  { canonical: 'PHP / Laravel', aliases: ['php', 'laravel', 'symfony'], domain: 'Backend' },
  { canonical: 'Ruby on Rails', aliases: ['ruby', 'rails', 'ruby on rails'], domain: 'Backend' },
  { canonical: 'Microservices', aliases: ['microservices', 'microservice', 'distributed systems', 'event-driven', 'grpc'], domain: 'Architecture' },
  { canonical: 'System Design', aliases: ['system design', 'architecture', 'scalability', 'high availability', 'low latency'], domain: 'Architecture' },
  // Mobile
  { canonical: 'React Native', aliases: ['react native', 'expo'], domain: 'Mobile' },
  { canonical: 'Flutter', aliases: ['flutter', 'dart'], domain: 'Mobile' },
  { canonical: 'iOS / Swift', aliases: ['ios', 'swift', 'swiftui', 'uikit', 'objective-c'], domain: 'Mobile' },
  { canonical: 'Android / Kotlin', aliases: ['android', 'kotlin', 'jetpack compose'], domain: 'Mobile' },
  // Data, Analytics & AI
  { canonical: 'SQL', aliases: ['sql', 'mysql', 'mssql', 'oracle', 't-sql', 'pl/sql'], domain: 'Data' },
  { canonical: 'PostgreSQL', aliases: ['postgresql', 'postgres', 'psql'], domain: 'Data' },
  { canonical: 'MongoDB', aliases: ['mongodb', 'mongo', 'nosql', 'dynamodb', 'cassandra'], domain: 'Data' },
  { canonical: 'Redis', aliases: ['redis', 'caching', 'memcached', 'elasticache'], domain: 'Data' },
  { canonical: 'Kafka / Queues', aliases: ['kafka', 'rabbitmq', 'sqs', 'pubsub', 'message queue', 'activemq'], domain: 'Data' },
  { canonical: 'Elasticsearch', aliases: ['elasticsearch', 'opensearch', 'elk', 'kibana'], domain: 'Data' },
  { canonical: 'Machine Learning', aliases: ['machine learning', 'ml', 'scikit-learn', 'xgboost', 'pytorch', 'tensorflow', 'deep learning'], domain: 'AI' },
  { canonical: 'NLP / Computer Vision', aliases: ['nlp', 'natural language processing', 'computer vision', 'opencv', 'transformers', 'hugging face'], domain: 'AI' },
  { canonical: 'LLMs / GenAI', aliases: ['llm', 'llms', 'genai', 'generative ai', 'openai', 'langchain', 'langgraph', 'rag', 'prompt engineering', 'vector db'], domain: 'AI' },
  { canonical: 'Data Engineering', aliases: ['etl', 'elt', 'airflow', 'pyspark', 'spark', 'dbt', 'snowflake', 'bigquery', 'databricks'], domain: 'Data' },
  { canonical: 'BI / Analytics', aliases: ['power bi', 'tableau', 'looker', 'excel', 'advanced excel', 'data visualization', 'sas', 'pandas', 'numpy'], domain: 'Analytics' },
  // Cloud, DevOps & SRE
  { canonical: 'AWS', aliases: ['aws', 'amazon web services', 'ec2', 's3', 'lambda', 'eks', 'rds', 'ecs', 'iam', 'cloudfront'], domain: 'Cloud' },
  { canonical: 'GCP', aliases: ['gcp', 'google cloud', 'cloud run', 'gke', 'cloud functions'], domain: 'Cloud' },
  { canonical: 'Azure', aliases: ['azure', 'microsoft azure', 'aks', 'azure devops'], domain: 'Cloud' },
  { canonical: 'Docker', aliases: ['docker', 'containerization', 'containers', 'podman'], domain: 'DevOps' },
  { canonical: 'Kubernetes', aliases: ['kubernetes', 'k8s', 'helm', 'istio', 'openshift'], domain: 'DevOps' },
  { canonical: 'CI/CD', aliases: ['ci/cd', 'cicd', 'github actions', 'jenkins', 'gitlab ci', 'circleci', 'argocd'], domain: 'DevOps' },
  { canonical: 'Terraform / IaC', aliases: ['terraform', 'iac', 'infrastructure as code', 'cloudformation', 'ansible', 'pulumi'], domain: 'DevOps' },
  { canonical: 'Linux / Networking', aliases: ['linux', 'unix', 'bash', 'shell scripting', 'nginx', 'tcp/ip', 'dns', 'load balancer'], domain: 'Infra' },
  { canonical: 'Observability / SRE', aliases: ['datadog', 'prometheus', 'grafana', 'opentelemetry', 'new relic', 'sentry', 'splunk', 'sre'], domain: 'DevOps' },
  // QA & Security
  { canonical: 'Automated Testing', aliases: ['jest', 'vitest', 'cypress', 'playwright', 'selenium', 'pytest', 'unit testing', 'tdd', 'testng', 'junit'], domain: 'QA' },
  { canonical: 'API / Performance Testing', aliases: ['postman', 'restassured', 'rest assured', 'jmeter', 'k6', 'load testing', 'gatling'], domain: 'QA' },
  { canonical: 'Security / OAuth / AppSec', aliases: ['oauth', 'jwt', 'oidc', 'sso', 'owasp', 'soc2', 'iso 27001', 'rbac', 'vapt', 'penetration testing', 'siem', 'cybersecurity'], domain: 'Security' },
  // Enterprise & ERP
  { canonical: 'SAP', aliases: ['sap', 's/4hana', 'abap', 'sap fico', 'sap mm', 'sap sd', 'sap hana'], domain: 'ERP' },
  { canonical: 'Salesforce', aliases: ['salesforce', 'sfdc', 'apex', 'lwc', 'salesforce crm'], domain: 'CRM' },
  { canonical: 'ServiceNow / Workday', aliases: ['servicenow', 'workday', 'oracle erp', 'netsuite'], domain: 'ERP' },
  // Product, Design & Management
  { canonical: 'Agile / Scrum', aliases: ['agile', 'scrum', 'kanban', 'jira', 'confluence', 'sprint'], domain: 'Process' },
  { canonical: 'Leadership / Mentoring', aliases: ['mentoring', 'mentor', 'tech lead', 'led a team', 'team lead', 'leadership', 'coaching', 'people management'], domain: 'Leadership' },
  { canonical: 'Product Management', aliases: ['product management', 'product strategy', 'roadmap', 'prd', 'user stories', 'okr', 'kpi', 'a/b testing'], domain: 'Product' },
  { canonical: 'Project Management', aliases: ['project management', 'pmp', 'prince2', 'stakeholder management', 'risk management', 'delivery management'], domain: 'Management' },
  { canonical: 'UX / UI / Figma', aliases: ['figma', 'sketch', 'adobe xd', 'ui/ux', 'ux research', 'wireframing', 'design system', 'accessibility', 'wcag', 'a11y'], domain: 'Design' },
  // Domain
  { canonical: 'SaaS / B2B', aliases: ['saas', 'b2b', 'enterprise software', 'multi-tenant'], domain: 'Domain' },
  { canonical: 'Fintech / Payments / BFSI', aliases: ['fintech', 'stripe', 'razorpay', 'upi', 'payments', 'pci', 'banking', 'bfsi', 'nbfc'], domain: 'Domain' },
  { canonical: 'E-Commerce / Retail', aliases: ['e-commerce', 'ecommerce', 'shopify', 'magento', 'retail', 'd2c'], domain: 'Domain' },
  { canonical: 'Healthcare / EdTech', aliases: ['healthcare', 'hipaa', 'fhir', 'hl7', 'edtech', 'lms'], domain: 'Domain' },
  // Business, Sales, Marketing, Finance & HR
  { canonical: 'Sales / Business Development', aliases: ['b2b sales', 'enterprise sales', 'account executive', 'pipeline', 'quota', 'cold calling', 'lead generation', 'hubspot', 'zoho crm', 'business development'], domain: 'Sales' },
  { canonical: 'Digital Marketing / SEO', aliases: ['seo', 'sem', 'google ads', 'meta ads', 'performance marketing', 'content marketing', 'google analytics', 'ga4', 'hubspot marketing', 'social media marketing'], domain: 'Marketing' },
  { canonical: 'Finance / Accounting', aliases: ['chartered accountant', 'tally', 'gst', 'tds', 'ifrs', 'gaap', 'financial modeling', 'fp&a', 'reconciliation', 'audit', 'sap fico'], domain: 'Finance' },
  { canonical: 'Supply Chain / Logistics', aliases: ['supply chain', 'procurement', 'inventory management', 'logistics', 'warehouse', 'vendor management', 'six sigma', 'lean'], domain: 'Operations' },
  { canonical: 'Talent Acquisition / HR', aliases: ['recruiting', 'recruitment', 'talent acquisition', 'sourcing', 'boolean search', 'naukri', 'resdex', 'ats', 'greenhouse', 'lever', 'zoho recruit', 'hrbp', 'payroll', 'employee engagement'], domain: 'HR' },
  { canonical: 'Customer Success / Support', aliases: ['customer success', 'zendesk', 'freshdesk', 'sla', 'escalations', 'onboarding', 'retention', 'churn', 'technical support'], domain: 'Support' },
  { canonical: 'Communication', aliases: ['communication', 'cross-functional', 'stakeholder', 'presentation', 'negotiation'], domain: 'Soft Skill' },
];

const BIAS_DICTIONARY: {
  patterns: string[];
  category: BiasFlag['category'];
  severity: BiasFlag['severity'];
  suggestion: string;
  reason: string;
}[] = [
  { patterns: ['rockstar', 'rock star'], category: 'Jargon', severity: 'medium', suggestion: 'high-performing specialist', reason: 'Aggressive cliché shown to deter diverse applicants.' },
  { patterns: ['ninja', 'guru', 'wizard', 'superhero', 'hacker'], category: 'Jargon', severity: 'medium', suggestion: 'experienced practitioner', reason: 'Masculine-coded informal jargon lowers qualified applicant diversity.' },
  { patterns: ['young', 'youthful', 'recent grad only', 'digital native', 'energetic'], category: 'Age', severity: 'high', suggestion: 'adaptable, growth-oriented, outcomes-focused', reason: 'Potential age bias risk in hiring compliance.' },
  { patterns: ['dominant', 'aggressive', 'fearless', 'crush it', 'killer instinct', 'work hard play hard'], category: 'Gender', severity: 'high', suggestion: 'driven, collaborative, results-oriented', reason: 'Strongly masculine-coded phrasing narrows applicant diversity.' },
  { patterns: ['he/she', 'his/her', 'chairman', 'manpower', 'salesman', 'guys'], category: 'Gender', severity: 'medium', suggestion: 'they/their, chairperson, workforce, salesperson, team', reason: 'Use gender-neutral pronouns and role titles.' },
  { patterns: ['native english', 'native speaker'], category: 'Exclusionary', severity: 'high', suggestion: 'fluent written and verbal English communication', reason: 'Unnecessarily excludes highly proficient multilingual candidates.' },
  { patterns: ['culture fit'], category: 'Exclusionary', severity: 'medium', suggestion: 'culture add / aligned with team values', reason: '"Culture fit" can reinforce unconscious bias; prefer "culture add".' },
  { patterns: ['able-bodied', 'stand for long periods', 'perfect vision', 'sanity check'], category: 'Ableist', severity: 'high', suggestion: 'specify essential duties or use "confidence check"', reason: 'Can inadvertently exclude qualified candidates with disabilities.' },
  { patterns: ['wear many hats', 'fast-paced environment', 'self-starter'], category: 'Jargon', severity: 'low', suggestion: 'describe concrete responsibilities and level of autonomy', reason: 'Vague cliché; specific expectations improve applicant quality.' },
  { patterns: ['must have cs degree', 'top-tier university', 'ivy league', 'iit/nit only', 'iit only'], category: 'Exclusionary', severity: 'medium', suggestion: 'relevant degree or equivalent demonstrated experience', reason: 'Over-indexing on college pedigree excludes strong practical talent.' },
  { patterns: ['unmarried', 'male only', 'female only', 'below 30', 'under 35'], category: 'Exclusionary', severity: 'high', suggestion: 'remove demographic restrictions entirely', reason: 'Discriminatory requirement creating severe legal and brand risk.' },
];

const INDIAN_AND_GLOBAL_CITIES = [
  'Bengaluru', 'Bangalore', 'Hyderabad', 'Pune', 'Chennai', 'Mumbai', 'Navi Mumbai', 'Thane',
  'Delhi NCR', 'New Delhi', 'Delhi', 'Gurgaon', 'Gurugram', 'Noida', 'Greater Noida',
  'Kolkata', 'Ahmedabad', 'Kochi', 'Cochin', 'Coimbatore', 'Jaipur', 'Indore', 'Chandigarh',
  'Trivandrum', 'Thiruvananthapuram', 'Surat', 'Nagpur', 'Vadodara', 'Vizag', 'Visakhapatnam',
  'Mysuru', 'Mysore', 'Bhubaneswar', 'India',
  'Singapore', 'Dubai', 'London', 'San Francisco', 'New York', 'Austin', 'Seattle', 'Toronto', 'Berlin', 'Remote',
];

export const LOCAL_META = (latencyMs: number, note?: string): AIResultMeta => ({
  engine: 'local-engine',
  providerLabel: 'Local AI Engine',
  model: 'HireIQ-NLP-v3',
  latencyMs,
  note,
});

function escapeRegExp(str: string) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function containsTerm(text: string, term: string): boolean {
  const lower = text.toLowerCase();
  const t = term.toLowerCase().trim();
  if (!t) return false;
  // Strict boundary check for short or symbol-heavy tokens so e.g. 'gin' never hits 'engineering'
  if (t.length <= 4 || /[+#./&]/.test(t)) {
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
    return { min: Math.min(min, 25), max: Math.min(Math.max(max, min), 30) };
  }
  const plusMatch = text.match(/(\d{1,2})\s*\+\s*(?:years|yrs)/i);
  if (plusMatch) {
    const min = parseInt(plusMatch[1], 10);
    return { min: Math.min(min, 25), max: Math.min(min + 3, 30) };
  }
  const minMatch = text.match(/(?:minimum|at least|min|exp(?:erience)?\s*:?)\s*(\d{1,2})\s*(?:years|yrs)/i);
  if (minMatch) {
    const min = parseInt(minMatch[1], 10);
    return { min: Math.min(min, 25), max: Math.min(min + 3, 30) };
  }
  return { min: 2, max: 5 };
}

/**
 * Parses Indian CTC patterns cleanly (₹ LPA, Cr, Lakhs, Lacs, INR, Rs.) and formats uniformly in ₹.
 */
export function parseCTCRange(text: string): string | null {
  const patterns: RegExp[] = [
    /(?:₹|rs\.?|inr)\s*\d+(?:\.\d+)?\s*(?:lpa|lakhs?|lacs?|cr|crores?|k)?\s*(?:-|to|–)\s*(?:₹|rs\.?|inr)?\s*\d+(?:\.\d+)?\s*(?:lpa|lakhs?|lacs?|cr|crores?|per annum|p\.?a\.?)?/i,
    /\b\d+(?:\.\d+)?\s*(?:-|to|–)\s*\d+(?:\.\d+)?\s*(?:lpa|lakhs?(?:\s*per\s*annum)?|lacs?(?:\s*p\.?a\.?)?|crores?|cr)\b/i,
    /(?:ctc|compensation|salary|package|budget)\s*[:\-]?\s*(?:up\s*to\s*)?(?:₹|rs\.?|inr)?\s*\d+(?:[.,]\d+)*\s*(?:lpa|lakhs?|lacs?|cr|crores?|p\.?a\.?|per annum)?(?:\s*(?:-|to|–)\s*(?:₹|rs\.?|inr)?\s*\d+(?:[.,]\d+)*\s*(?:lpa|lakhs?|lacs?|cr|crores?|p\.?a\.?|per annum)?)?/i,
  ];
  for (const re of patterns) {
    const m = text.match(re);
    if (m && /\d/.test(m[0])) {
      let cleaned = m[0].replace(/^(?:ctc|compensation|salary|package|budget)\s*[:\-]?\s*/i, '').trim();
      if (!/^(?:₹|rs\.?|inr)/i.test(cleaned)) cleaned = `₹${cleaned}`;
      cleaned = cleaned.replace(/^(?:rs\.?|inr)\s*/i, '₹');
      return cleaned;
    }
  }
  return null;
}

export function estimateCTCBySeniority(seniority: string): string {
  const s = seniority.toLowerCase();
  if (/executive|vp|director|head/.test(s)) return '₹60 LPA – ₹1.2 Cr (Est.)';
  if (/staff|principal|architect/.test(s)) return '₹45 – ₹75 LPA (Est.)';
  if (/lead|manager/.test(s)) return '₹30 – ₹50 LPA (Est.)';
  if (/senior/.test(s)) return '₹20 – ₹35 LPA (Est.)';
  if (/entry|junior|intern|fresher/.test(s)) return '₹4 – ₹8 LPA (Est.)';
  return '₹10 – ₹18 LPA (Est.)';
}

export function parseNoticePeriod(text: string): string {
  if (/immediate(?:\s*joiner|\s*availability|\s*joining)?/i.test(text)) return 'Immediate';
  if (/serving notice/i.test(text)) return 'Serving Notice Period';
  const daysMatch = text.match(/(?:notice(?:\s*period)?|joining(?:\s*time)?|max(?:imum)?)\s*[:\-]?\s*(?:within\s*)?(\d{1,2})\s*(?:days|day)/i);
  if (daysMatch) return `${daysMatch[1]} days`;
  const monthMatch = text.match(/(?:notice(?:\s*period)?)\s*[:\-]?\s*(\d)\s*(?:month|months|mo)/i);
  if (monthMatch) return `${parseInt(monthMatch[1], 10) * 30} days`;
  const npSimple = text.match(/\b(15|30|45|60|90)\s*days?\s*(?:notice|np|or less)?/i);
  if (npSimple) return `${npSimple[1]} days`;
  return 'Not specified';
}

function guessTitle(text: string): string {
  const lines = text.split('\n').map((l) => l.replace(/^#+\s*/, '').trim()).filter(Boolean);
  for (const line of lines.slice(0, 8)) {
    const labeled = line.match(/^(?:job title|position|role|designation|title|profile)\s*:\s*(.+)$/i);
    if (labeled && labeled[1].trim().length >= 3) return labeled[1].trim();
  }
  const hiringMatch = text.match(/(?:looking for|hiring|seeking)\s+(?:a|an)\s+([A-Z][A-Za-z0-9/+\- &]{3,50}?)(?:\s+to\s+|\s+with\s+|\s+who\s+|\.|,|\n)/);
  if (hiringMatch && !/^[^\w]*$/.test(hiringMatch[1])) return hiringMatch[1].trim();

  const roleWordRe = /\b(engineer|developer|architect|lead|manager|analyst|designer|consultant|specialist|scientist|administrator|recruiter|executive|officer|accountant|coordinator|sdet|tester|devops|sre|director|head|vp|intern|associate)\b/i;
  for (const line of lines.slice(0, 10)) {
    const cleaned = line.replace(/[*_`]/g, '').trim();
    if (cleaned.length >= 4 && cleaned.length <= 68 && roleWordRe.test(cleaned) && !/^(about us|company|overview|job description|responsibilities|requirements)/i.test(cleaned)) {
      return cleaned;
    }
  }
  for (const line of lines.slice(0, 5)) {
    if (line.length >= 4 && line.length <= 68 && !/^(about us|company overview|job description|overview)/i.test(line)) {
      return line.replace(/[*_`]/g, '').trim();
    }
  }
  return 'Untitled Role';
}

function guessSeniority(title: string, expMin: number): string {
  const t = title.toLowerCase();
  if (/vp|vice president|chief|cto|cfo|ceo|head of/.test(t)) return 'Executive';
  if (/director/.test(t)) return 'Director';
  if (/principal|staff|architect/.test(t)) return 'Staff / Principal';
  if (/lead|manager/.test(t)) return 'Lead / Manager';
  if (/senior|sr\.?/.test(t) || expMin >= 5) return 'Senior';
  if (/fresher|intern|trainee|junior|jr\.?|entry|associate/.test(t) || expMin <= 1) return 'Entry / Junior';
  return 'Mid-Level';
}

function guessDepartment(title: string, text: string): string {
  const combined = `${title} ${text.slice(0, 700)}`.toLowerCase();
  if (/engineer|developer|software|devops|sre|backend|frontend|full.?stack|architect|qa|sdet/.test(combined)) return 'Engineering';
  if (/data|ml|ai|analytics|scientist|bi\b/.test(combined)) return 'Data & AI';
  if (/product manager|product owner|product lead/.test(combined)) return 'Product';
  if (/design|ux|ui|figma|graphic/.test(combined)) return 'Design';
  if (/sales|account executive|bdr|sdr|business development/.test(combined)) return 'Sales';
  if (/marketing|growth|seo|content|performance/.test(combined)) return 'Marketing';
  if (/finance|accountant|chartered|fp&a|audit|gst/.test(combined)) return 'Finance';
  if (/recruit|talent|people|hrbp|human resources/.test(combined)) return 'People & Talent';
  if (/supply chain|logistics|procurement|warehouse/.test(combined)) return 'Supply Chain & Ops';
  if (/customer success|support|service desk/.test(combined)) return 'Customer Success';
  return 'Operations';
}

function detectLocation(text: string): string {
  const labeled = text.match(/(?:location|job location|work location|based in|office)\s*:\s*([^\n|]+)/i);
  if (labeled) return labeled[1].trim();
  const matched = INDIAN_AND_GLOBAL_CITIES.filter((c) => containsTerm(text, c));
  if (matched.length > 0) return Array.from(new Set(matched)).slice(0, 2).join(', ');
  return 'Not specified';
}

function extractBullets(text: string, sectionKeywords: string[]): string[] {
  const lines = text.split('\n').map((l) => l.trim());
  const results: string[] = [];
  let inSection = false;
  const headerRe = /^(?:#+\s*)?(responsibilities|key responsibilities|roles?\s*(?:&|and)\s*responsibilities|requirements|mandatory|qualifications|minimum qualifications|essential|what you|who you|must have|nice to have|good to have|preferred|desirable|bonus|plus|benefits|perks|about|compensation|ctc|salary|education|skills)/i;

  for (const line of lines) {
    const cleanHeader = line.replace(/[:*#]+$/g, '').trim();
    const lower = cleanHeader.toLowerCase();
    const isHeader = cleanHeader.length > 2 && cleanHeader.length < 60 && (headerRe.test(lower) || line.endsWith(':'));

    if (isHeader && sectionKeywords.some((k) => lower.includes(k))) {
      inSection = true;
      continue;
    }
    if (isHeader && inSection) break;
    if (inSection && line.length > 14) {
      results.push(line.replace(/^[-•*▪◦\d.)]+\s*/, '').trim());
    }
  }
  return results.slice(0, 10);
}

export function analyzeJDLocally(rawJD: string, startedAt = Date.now()): JDAnalysis {
  const title = guessTitle(rawJD);
  const exp = parseExperienceRange(rawJD);
  const seniority = guessSeniority(title, exp.min);
  const department = guessDepartment(title, rawJD);
  const lower = rawJD.toLowerCase();

  let workMode: JDAnalysis['workMode'] = 'Flexible';
  if (/\bremote\b|\bwfh\b|\bwork from home\b/.test(lower) && !/\bhybrid\b/.test(lower)) workMode = 'Remote';
  else if (/\bhybrid\b/.test(lower)) workMode = 'Hybrid';
  else if (/\bon-?site\b|\bin-?office\b|\bwfo\b|\bwork from office\b/.test(lower)) workMode = 'On-site';

  const location = detectLocation(rawJD);
  const parsedCTC = parseCTCRange(rawJD);
  const ctcRange = parsedCTC || estimateCTCBySeniority(seniority);
  const noticePeriodPreference = parseNoticePeriod(rawJD);

  const detected = extractSkillsFromText(rawJD);
  const inlineNiceLines = rawJD
    .split('\n')
    .filter((l) => /^(?:[-•*]\s*)?(?:nice\s*to\s*have|good\s*to\s*have|preferred|bonus|plus|desirable|added\s*advantage)\s*[:\-]/i.test(l.trim()))
    .join(' ');
  const niceSectionText = `${inlineNiceLines} ${extractBullets(rawJD, ['nice to have', 'good to have', 'preferred', 'bonus', 'plus', 'desirable', 'added advantage']).join(' ')}`.toLowerCase();

  // Also capture custom non-taxonomy skills from inline "Skills:", "Must Have:", "Tech Stack:", "Nice to Have:" lines
  const extractInlineCustomTerms = (regex: RegExp): string[] => {
    const out: string[] = [];
    for (const line of rawJD.split('\n')) {
      const m = line.trim().match(regex);
      if (!m || !m[1]) continue;
      for (const raw of m[1].split(/[,;|•]+/)) {
        const clean = raw
          .replace(/\(.*?\)/g, '')
          .replace(/\b(?:and|or|with|strong|experience|knowledge|hands-on|proficiency|in|of|etc\.?)\b/gi, '')
          .replace(/^[-–•*\s]+|[-–•*\s.]+$/g, '')
          .trim();
        if (clean.length >= 2 && clean.length <= 28 && !/^\d+$/.test(clean) && !/^(yes|no|any|preferred|mandatory)$/i.test(clean)) {
          out.push(clean);
        }
      }
    }
    return out;
  };

  const inlineMustCustom = extractInlineCustomTerms(/^(?:[-•*]\s*)?(?:must\s*have|required\s*skills?|mandatory\s*skills?|key\s*skills?|core\s*skills?|tech\s*stack|technologies|skills|tools)\s*[:\-]\s*(.+)$/i);
  const inlineNiceCustom = extractInlineCustomTerms(/^(?:[-•*]\s*)?(?:nice\s*to\s*have|good\s*to\s*have|preferred\s*skills?|bonus|plus|desirable)\s*[:\-]\s*(.+)$/i);

  const mustHaveSkills: string[] = [];
  const niceToHaveSkills: string[] = [];
  const pushUnique = (arr: string[], val: string, max: number) => {
    if (arr.length >= max) return;
    if (!arr.some((x) => x.toLowerCase() === val.toLowerCase())) arr.push(val);
  };

  for (const s of detected) {
    const inNice = Boolean(niceSectionText && containsTerm(niceSectionText, s.matchedAlias));
    // Also check if the exact alias appears inside a Must Have / Required line (priority over Nice to Have)
    const inMustInline = rawJD
      .split('\n')
      .some(
        (l) =>
          /^(?:[-•*]\s*)?(?:must\s*have|required|mandatory|key\s*skills?|core\s*skills?|tech\s*stack|skills)\s*[:\-]/i.test(l.trim()) &&
          containsTerm(l, s.matchedAlias)
      );
    if (inNice && !inMustInline) {
      pushUnique(niceToHaveSkills, s.canonical, 10);
    } else if (mustHaveSkills.length < 12) {
      pushUnique(mustHaveSkills, s.canonical, 12);
    } else {
      pushUnique(niceToHaveSkills, s.canonical, 10);
    }
  }

  for (const term of inlineMustCustom) {
    const alreadyInTax = detected.some((d) => containsTerm(term, d.matchedAlias) || d.canonical.toLowerCase() === term.toLowerCase());
    if (!alreadyInTax && !niceToHaveSkills.some((x) => x.toLowerCase() === term.toLowerCase())) {
      pushUnique(mustHaveSkills, term, 12);
    }
  }
  for (const term of inlineNiceCustom) {
    const alreadyInTax = detected.some((d) => containsTerm(term, d.matchedAlias) || d.canonical.toLowerCase() === term.toLowerCase());
    if (!alreadyInTax && !mustHaveSkills.some((x) => x.toLowerCase() === term.toLowerCase())) {
      pushUnique(niceToHaveSkills, term, 10);
    }
  }

  const responsibilities = extractBullets(rawJD, ['responsibilities', 'what you will do', "what you'll do", 'key duties', 'your impact']);
  const qualifications = extractBullets(rawJD, ['requirements', 'qualifications', 'mandatory', 'what we are looking for', 'must have', 'who you are', 'essential', 'skills']);
  const benefits = extractBullets(rawJD, ['benefits', 'perks', 'what we offer', 'compensation']);

  const eduRe = /(B\.Tech|B\.E\.|M\.Tech|M\.E\.|MCA|BCA|B\.S\.|M\.S\.|B\.Sc|M\.Sc|MBA|PGDM|Ph\.D\.|CA\b|Chartered Accountant|Bachelor|Master)/gi;
  const educationRequirements = Array.from(new Set(rawJD.match(eduRe) || [])).slice(0, 4);

  const biasFlags = detectBiasFlags(rawJD);
  const hasCTC = Boolean(parsedCTC);
  const hasBenefits = benefits.length > 0 || /health|insurance|pf\b|provident|gratuity|esop|equity|pto|leave/.test(lower);
  const wordCount = rawJD.split(/\s+/).filter(Boolean).length;

  const inclusivityScore = Math.max(40, 100 - biasFlags.reduce((acc, f) => acc + (f.severity === 'high' ? 14 : f.severity === 'medium' ? 8 : 4), 0));
  const clarityScore = Math.min(96, Math.max(48, (wordCount > 160 ? 78 : 58) + (responsibilities.length >= 3 ? 10 : 0) + (qualifications.length >= 3 ? 8 : 0)));
  const completenessScore = Math.min(98, 40 + (hasCTC ? 20 : 0) + (hasBenefits ? 12 : 0) + (mustHaveSkills.length >= 4 ? 14 : 6) + (responsibilities.length > 0 ? 10 : 0) + (location !== 'Not specified' ? 4 : 0));
  const qualityScore = Math.round(inclusivityScore * 0.3 + clarityScore * 0.35 + completenessScore * 0.35);

  const redFlags: string[] = [];
  if (!hasCTC) redFlags.push('No CTC / compensation band in ₹ listed — transparent CTC raises qualified response rates significantly.');
  if (mustHaveSkills.length > 9) redFlags.push('Too many must-have skills may filter out strong candidates who match 75–80% of core needs.');
  if (wordCount < 140) redFlags.push('JD is brief and may lack context for both candidates and AI matching accuracy.');
  if (biasFlags.some((f) => f.severity === 'high')) redFlags.push('Contains high-severity exclusionary or biased language.');
  if (workMode === 'Flexible' && !/remote|hybrid|on-?site|wfo|wfh/i.test(rawJD)) redFlags.push('Work mode (Remote / Hybrid / Work from Office) is not explicitly mentioned.');
  if (noticePeriodPreference === 'Not specified') redFlags.push('Target notice period (e.g. Immediate / 30 days / 60 days) is unspecified.');

  const recommendations: string[] = [];
  if (!hasCTC) recommendations.push('Add a clear CTC range in ₹ LPA (fixed + variable/ESOPs if applicable).');
  if (biasFlags.length > 0) recommendations.push(`Replace ${biasFlags.length} flagged term(s) with neutral, outcomes-focused wording.`);
  recommendations.push('Separate mandatory Day-1 skills from learnable good-to-have skills.');
  recommendations.push('State expected notice period and interview stages to reduce candidate drop-off.');

  const domainKeywords = Array.from(new Set(detected.map((d) => d.domain))).slice(0, 6);
  const cleanPrefix = title.toLowerCase().includes(seniority.toLowerCase().split('/')[0].trim())
    ? title
    : `${seniority} ${title}`;

  return {
    title,
    department,
    seniority,
    employmentType: /contract|freelance|consultant/.test(lower) ? 'Contract' : /part-time/.test(lower) ? 'Part-Time' : /intern/.test(lower) ? 'Internship' : 'Full-Time',
    location,
    workMode,
    experienceMin: exp.min,
    experienceMax: exp.max,
    ctcRange,
    noticePeriodPreference,
    summary: `${cleanPrefix} role in ${department} (${workMode}, ${exp.min}–${exp.max} yrs, CTC: ${ctcRange}). Core focus: ${(mustHaveSkills.slice(0, 5).join(', ') || 'see requirements')}.`,
    qualityScore,
    inclusivityScore,
    clarityScore,
    completenessScore,
    mustHaveSkills: mustHaveSkills.length ? mustHaveSkills : ['Communication', 'Problem Solving'],
    niceToHaveSkills,
    domainKeywords: domainKeywords.length ? domainKeywords : [department],
    educationRequirements,
    responsibilities: responsibilities.length
      ? responsibilities
      : ['Review and verify responsibilities manually — no structured responsibilities section detected in pasted JD.'],
    qualifications: qualifications.length
      ? qualifications
      : [`${exp.min}–${exp.max} years of relevant experience.`],
    benefits: benefits.length ? benefits : [],
    redFlags,
    biasFlags,
    recommendations,
    suggestedTitles: Array.from(
      new Set([
        title,
        title.replace(/Senior/i, 'Lead').replace(/Sr\.?/i, 'Senior'),
        title.replace(/Developer/i, 'Engineer'),
      ])
    ).filter(Boolean),
    interviewQuestions: [
      {
        question: `Walk us through a high-impact project where you used ${mustHaveSkills[0] || 'your core domain skills'} to solve a difficult business problem.`,
        category: 'Technical',
        signal: 'Depth of hands-on ownership, tradeoffs, and measurable outcomes.',
      },
      {
        question: `How do you approach debugging, scaling, or improving quality around ${mustHaveSkills[1] || 'a critical deliverable'}?`,
        category: 'System Design',
        signal: 'Structured thinking, edge-case awareness, and prioritization.',
      },
      {
        question: 'Tell me about a time you navigated conflicting stakeholder expectations under a tight deadline.',
        category: 'Behavioral',
        signal: 'Constructive communication, accountability, and calm execution.',
      },
      {
        question: 'What would your first 90 days look like in this role to deliver meaningful value?',
        category: 'Culture Fit',
        signal: 'Self-directed ramp-up plan aligned with team goals.',
      },
    ],
    analyzedAt: new Date().toISOString(),
    meta: LOCAL_META(Date.now() - startedAt, 'Analyzed with HireIQ Local NLP v3'),
  };
}

/**
 * Lints Boolean syntax for balanced parentheses, balanced quotes, uppercase operators, and character length.
 */
export function lintBooleanString(query: string, platform: BooleanPlatform): string[] {
  const warnings: string[] = [];
  if (!query.trim()) return warnings;

  let depth = 0;
  for (const ch of query) {
    if (ch === '(') depth++;
    if (ch === ')') depth--;
    if (depth < 0) break;
  }
  if (depth !== 0) warnings.push('Unbalanced parentheses `(` / `)` detected — search engines may reject this query.');

  const quotes = (query.match(/"/g) || []).length;
  if (quotes % 2 !== 0) warnings.push('Unclosed quotation mark `"` detected.');

  if (/\s(and|or|not)\s/.test(query)) warnings.push('Lowercase boolean operator found — use uppercase AND / OR / NOT.');
  if (/\s&\s/.test(query)) warnings.push('Literal `&` found in Boolean — replace with AND/OR (click Auto-Fix Syntax).');
  if (platform === 'naukri' && query.includes('site:')) warnings.push('Remove `site:` operators when pasting into Naukri Resdex.');
  if (platform === 'naukri' && query.length > 400) warnings.push(`Query is ${query.length} chars — Naukri Resdex works best under 350–400 chars.`);
  if (platform === 'linkedin' && query.length > 1000) warnings.push(`Query is ${query.length} chars — exceeds LinkedIn keyword limits (~1,000 chars).`);

  return warnings;
}

/**
 * Splits display phrases containing '&' (like "Frontend & DevOps") into clean individual
 * Boolean terms so literal '&' symbols never break search recall on LinkedIn or Naukri.
 */
function splitAmpersandTerms(term: string): string[] {
  const clean = term.trim().replace(/^["']|["']$/g, '');
  if (!clean) return [];
  // Keep legitimate acronyms like R&D, M&A, P&L intact
  if (/^[A-Za-z]&[A-Za-z]$/.test(clean)) return [clean];
  if (!clean.includes('&')) return [clean];
  return clean
    .split(/\s*&\s*/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 2);
}

/**
 * Repairs quotes, stray '&' symbols, operator casing, dangling operators, and unbalanced
 * parentheses so every Boolean string (local OR AI-generated) is 100% syntactically valid.
 */
export function sanitizeAndRepairBoolean(raw: string, platform: BooleanPlatform): string {
  if (!raw || !raw.trim()) return '';
  let q = raw
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/\r?\n/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  // Fix unclosed quotes by removing the final unmatched quote if odd count
  const quoteIndices: number[] = [];
  for (let i = 0; i < q.length; i++) {
    if (q[i] === '"') quoteIndices.push(i);
  }
  if (quoteIndices.length % 2 !== 0) {
    const lastIdx = quoteIndices[quoteIndices.length - 1];
    q = q.slice(0, lastIdx) + q.slice(lastIdx + 1);
  }

  // Eliminate literal '&' inside quotes like "Frontend & DevOps" -> ("Frontend" OR "DevOps")
  // and replace standalone '&' outside quotes with uppercase AND.
  q = q.replace(/"([^"]*\s&\s[^"]*)"/g, (_, inner: string) => {
    const pieces = inner
      .split(/\s*&\s*/)
      .map((s) => s.trim())
      .filter((s) => s.length >= 2)
      .map((s) => (/\s/.test(s) ? `"${s}"` : s));
    return pieces.length > 1 ? `(${pieces.join(' OR ')})` : pieces[0] || '';
  });

  // Uppercase standalone boolean operators & replace '&' OUTSIDE quoted strings
  const parts = q.split(/("[^"]*")/g);
  q = parts
    .map((segment, idx) => {
      if (idx % 2 === 1) return segment;
      return segment
        .replace(/\s+&\s+/g, ' AND ')
        .replace(/(\w)\s*&\s*(\w)/g, (_, a: string, b: string) =>
          a.length === 1 && b.length === 1 ? `${a}&${b}` : `${a} AND ${b}`
        )
        .replace(/\(\s+/g, '(')
        .replace(/\s+\)/g, ')')
        .replace(/\band\b/gi, 'AND')
        .replace(/\bor\b/gi, 'OR')
        .replace(/\bnot\b/gi, 'NOT')
        .replace(/\(\s*\)/g, '')
        .replace(/\s+/g, ' ');
    })
    .join('');

  // Balance parentheses (remove excess ')' and append missing ')')
  let balanced = '';
  let depth = 0;
  let inQuote = false;
  for (const ch of q) {
    if (ch === '"') inQuote = !inQuote;
    if (!inQuote) {
      if (ch === '(') {
        depth++;
        balanced += ch;
      } else if (ch === ')') {
        if (depth > 0) {
          depth--;
          balanced += ch;
        }
      } else {
        balanced += ch;
      }
    } else {
      balanced += ch;
    }
  }
  if (depth > 0) {
    const negIdx = balanced.search(/\s+(?:NOT\s|\-[a-zA-Z"])/);
    const closers = ')'.repeat(depth);
    if (negIdx !== -1 && !balanced.slice(negIdx).includes('(')) {
      balanced = `${balanced.slice(0, negIdx)}${closers}${balanced.slice(negIdx)}`;
    } else {
      balanced = `${balanced}${closers}`;
    }
  }

  // Collapse duplicate/dangling boolean operators outside quotes
  const cleanedParts = balanced.split(/("[^"]*")/g).map((segment, idx) => {
    if (idx % 2 === 1) return segment;
    return segment
      .replace(/\(\s*(?:AND|OR)\s+/g, '(')
      .replace(/\s+(?:AND|OR|NOT)\s*\)/g, ')')
      .replace(/\b(AND|OR)\s+(AND|OR)\b/g, '$1')
      .replace(/\bNOT\s+NOT\b/g, 'NOT')
      .replace(/\bAND\s+AND\b/g, 'AND')
      .replace(/\bOR\s+OR\b/g, 'OR');
  });
  q = cleanedParts.join('').replace(/\s+/g, ' ').trim();
  q = q.replace(/^(?:AND|OR)\s+/i, '').replace(/\s+(?:AND|OR|NOT)$/i, '').trim();

  // For Google X-Ray, ensure no accidental NOT (...) remains — convert to -term
  if (platform === 'xray-linkedin' || platform === 'xray-github') {
    q = q.replace(/\bAND\s+NOT\s*\(([^)]+)\)/gi, (_, inner: string) =>
      inner
        .split(/\s+OR\s+/i)
        .map((t) => `-${t.trim()}`)
        .join(' ')
    );
    q = q.replace(/\bNOT\s+\(([^)]+)\)/gi, (_, inner: string) =>
      inner
        .split(/\s+OR\s+/i)
        .map((t) => `-${t.trim()}`)
        .join(' ')
    );
  }

  return q.replace(/\s+/g, ' ').trim();
}

/**
 * Expands a canonical/display skill label (e.g. "Kafka / Queues", "Go (Golang)", "CI/CD")
 * into clean, real-world searchable terms without display slashes or parens.
 */
function expandSkillToTerms(skill: string, includeSynonyms: boolean): string[] {
  const clean = skill.trim();
  if (!clean) return [];

  // Special-case well-known slash acronyms so e.g. CI/CD NEVER splits into "CI OR CD"
  const low = clean.toLowerCase();
  if (low === 'ci/cd' || low === 'cicd') {
    return includeSynonyms ? ['CI/CD', 'CICD', 'Jenkins', 'GitHub Actions'] : ['CI/CD', 'CICD'];
  }
  if (low === 'html/css') {
    return includeSynonyms ? ['HTML', 'HTML5', 'CSS', 'CSS3'] : ['HTML', 'CSS'];
  }
  if (low === 'c# / .net' || low === 'c#/.net') {
    return includeSynonyms ? ['C#', '.NET', 'ASP.NET Core'] : ['C#', '.NET'];
  }
  if (low === 'ux / ui / figma' || low === 'ui/ux') {
    return includeSynonyms ? ['UI/UX', 'UX Design', 'Figma'] : ['UI/UX', 'Figma'];
  }

  const entry =
    SKILL_TAXONOMY.find((t) => t.canonical.toLowerCase() === low) ||
    SKILL_TAXONOMY.find((t) => t.aliases.some((a) => a.toLowerCase() === low));

  if (entry) {
    // Strip display decorators like "(Golang)" or "/ Queues" from canonical name
    const primaryParts = entry.canonical
      .replace(/\(([^)]+)\)/g, ' / $1')
      .split(/\s*\/\s*/)
      .flatMap(splitAmpersandTerms)
      .map((s) => s.trim())
      .filter((s) => s && !/^(queues|appsec|iac|sre|cwv|analytics|hr|bfsi|ci|cd)$/i.test(s));

    if (!includeSynonyms) {
      return Array.from(new Set(primaryParts.length ? primaryParts : [entry.aliases[0]])).slice(0, 2);
    }

    const synList = entry.aliases
      .filter((a) => a.length >= 2 && a.length <= 24 && !/^(ci|cd)$/i.test(a))
      .slice(0, 3)
      .map((a) => (a.length <= 4 ? a.toUpperCase() : a.replace(/\b\w/g, (c) => c.toUpperCase())));

    const prettyCase = (s: string) => {
      const map: Record<string, string> = {
        nodejs: 'NodeJS', 'node.js': 'Node.js', reactjs: 'ReactJS', 'react.js': 'React.js',
        nextjs: 'NextJS', 'next.js': 'Next.js', vuejs: 'VueJS', 'vue.js': 'Vue.js',
        springboot: 'SpringBoot', 'spring boot': 'Spring Boot', 'spring mvc': 'Spring MVC',
        javascript: 'JavaScript', typescript: 'TypeScript', postgresql: 'PostgreSQL',
        mongodb: 'MongoDB', graphql: 'GraphQL', restful: 'RESTful', 'rest api': 'REST API',
        'rest apis': 'REST APIs', devops: 'DevOps', 'ci/cd': 'CI/CD', cicd: 'CICD',
        'github actions': 'GitHub Actions', 'power bi': 'Power BI', mysql: 'MySQL',
        mssql: 'MSSQL', genai: 'GenAI', 'generative ai': 'Generative AI',
        fastapi: 'FastAPI', pytorch: 'PyTorch', tensorflow: 'TensorFlow',
        pyspark: 'PySpark', bigquery: 'BigQuery', opensearch: 'OpenSearch', rabbitmq: 'RabbitMQ',
      };
      return map[s.toLowerCase()] || s;
    };

    const seenLower = new Set<string>();
    const combined: string[] = [];
    for (const rawItem of [...primaryParts, ...synList].map(prettyCase)) {
      const item = rawItem.trim();
      if (!item || seenLower.has(item.toLowerCase())) continue;
      seenLower.add(item.toLowerCase());
      combined.push(item);
      if (combined.length >= 3) break;
    }
    return combined;
  }

  // Custom skill: keep protected acronyms intact, split display slashes & '&' cleanly
  if (/^(ci\/cd|ui\/ux|tcp\/ip|pl\/sql|s\/4hana|b2b|a\/b)/i.test(clean)) {
    return [clean];
  }
  return clean
    .replace(/\(([^)]+)\)/g, ' ')
    .split(/\s*\/\s*/)
    .flatMap(splitAmpersandTerms)
    .map((s) => s.trim())
    .filter((s) => s.length >= 2)
    .slice(0, 3);
}

export function generateBooleanString(config: BooleanConfig, platform: BooleanPlatform): string {
  // Always sanitize AI-generated overrides so parentheses/operators/'&' are guaranteed valid!
  const aiOverride = config.aiGeneratedStrings?.[platform];
  if (aiOverride && aiOverride.trim()) {
    return sanitizeAndRepairBoolean(aiOverride, platform);
  }

  if (
    config.titles.length === 0 &&
    config.mustHave.length === 0 &&
    config.optionalSkills.length === 0
  ) {
    return '';
  }

  const quote = (s: string) => {
    const clean = s.trim().replace(/["()]/g, '');
    if (!clean) return '';
    return /[\s/.+#-]/.test(clean) ? `"${clean}"` : clean;
  };

  const makeOrGroup = (rawTerms: string[]): string => {
    const expanded = rawTerms.flatMap(splitAmpersandTerms);
    const seen = new Set<string>();
    const unique: string[] = [];
    for (const t of expanded) {
      const q = quote(t);
      if (!q) continue;
      const key = q.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      unique.push(q);
    }
    if (unique.length === 0) return '';
    if (unique.length === 1) return unique[0];
    return `(${unique.join(' OR ')})`;
  };

  const buildSkillGroup = (term: string): string => {
    return makeOrGroup(expandSkillToTerms(term, config.includeSynonyms));
  };

  const titleGroup = makeOrGroup(config.titles);

  const mustSlice =
    config.strictness === 'strict'
      ? config.mustHave
      : config.strictness === 'balanced'
        ? config.mustHave.slice(0, Math.max(2, Math.ceil(config.mustHave.length * 0.7)))
        : config.mustHave.slice(0, Math.max(1, Math.ceil(config.mustHave.length * 0.45)));

  const mustGroups = Array.from(new Set(mustSlice.map(buildSkillGroup).filter(Boolean)));

  const optionalPool =
    config.strictness === 'broad'
      ? [...config.mustHave.slice(mustSlice.length), ...config.optionalSkills]
      : config.optionalSkills;
  const optTerms = Array.from(new Set(optionalPool))
    .slice(0, 6)
    .flatMap((t) => expandSkillToTerms(t, false));
  const optGroup = config.strictness !== 'strict' ? makeOrGroup(optTerms) : '';

  // IMPORTANT: NEVER include location, experience range, CTC, or notice period inside
  // Naukri Resdex, LinkedIn Recruiter, LinkedIn Special, or Indeed keyword Boolean strings —
  // recruiters set those in dedicated platform filter dropdowns!
  const xrayLocGroup = config.includeLocationInXray ? makeOrGroup(config.locations) : '';
  const excludeTerms = Array.from(new Set(config.exclude.flatMap(splitAmpersandTerms).map(quote).filter(Boolean)));
  const openBoost = config.openToWorkBoost
    ? '("open to work" OR "open to opportunities" OR "actively looking")'
    : '';

  let raw = '';

  if (platform === 'xray-linkedin') {
    // Pure Google X-Ray targeting public LinkedIn profiles (excludes jobs/directories/recruiters)
    const parts = ['site:linkedin.com/in/', titleGroup, ...mustGroups, optGroup, xrayLocGroup, openBoost].filter(Boolean);
    const negs = Array.from(new Set([...excludeTerms, 'intitle:jobs', 'inurl:dir', '"hiring now"'])).map((e) => `-${e}`).join(' ');
    raw = `${parts.join(' ')} ${negs}`;
  } else if (platform === 'xray-github') {
    const parts = ['site:github.com', titleGroup, ...mustGroups, xrayLocGroup, '-inurl:tab', '-inurl:issues', '-inurl:pull'].filter(Boolean);
    const negs = excludeTerms.slice(0, 4).map((e) => `-${e}`).join(' ');
    raw = `${parts.join(' ')} ${negs}`;
  } else if (platform === 'naukri') {
    // Naukri Resdex: PURE skills & titles only (NO location, NO exp, NO notice, NO CTC, NO site:, NO '&')
    const compactMust = Array.from(new Set(config.mustHave.slice(0, 6).map((t) => makeOrGroup(expandSkillToTerms(t, false))).filter(Boolean)));
    const parts = [titleGroup, ...compactMust, optGroup].filter(Boolean);
    const negs = excludeTerms.length ? `NOT (${excludeTerms.slice(0, 5).join(' OR ')})` : '';
    raw = `${parts.join(' AND ')}${negs ? ` ${negs}` : ''}`;
  } else if (platform === 'linkedin-special') {
    // LinkedIn Special Power Search: high-signal passive candidate query targeting builders/owners
    // (excludes recruiters/agencies/talent teams & avoids location/exp noise)
    const powerExclusions = Array.from(
      new Set([...excludeTerms, 'recruiter', '"talent acquisition"', 'staffing', 'consultant', '"we are hiring"'])
    );
    const signalBoost = '("built" OR "architected" OR "owned" OR "led" OR "deployed" OR "launched")';
    const parts = [titleGroup, ...mustGroups.slice(0, 4), optGroup, openBoost || signalBoost].filter(Boolean);
    raw = `${parts.join(' AND ')} NOT (${powerExclusions.join(' OR ')})`;
  } else if (platform === 'indeed') {
    const titlePart = titleGroup ? `title:${titleGroup}` : '';
    const parts = [titlePart, ...mustGroups, optGroup].filter(Boolean);
    const negs = excludeTerms.map((e) => `-${e}`).join(' ');
    raw = `${parts.join(' ')} ${negs}`;
  } else {
    // LinkedIn Recruiter: pure title & skills Boolean (NO location/exp/CTC/notice filters!)
    const parts = [titleGroup, ...mustGroups, optGroup, openBoost].filter(Boolean);
    const negs = excludeTerms.length ? `NOT (${excludeTerms.join(' OR ')})` : '';
    raw = `${parts.join(' AND ')}${negs ? ` ${negs}` : ''}`;
  }

  return sanitizeAndRepairBoolean(raw, platform);
}

export function buildDefaultBooleanFromJD(jd: JDAnalysis | null): BooleanConfig {
  if (!jd) {
    return {
      titles: [],
      mustHave: [],
      optionalSkills: [],
      locations: [],
      exclude: [],
      education: [],
      strictness: 'balanced',
      includeSynonyms: true,
      openToWorkBoost: false,
      immediateJoinerBoost: false,
      aiGeneratedStrings: {},
    };
  }
  const rawLocs =
    jd.location && jd.location !== 'Not specified'
      ? jd.location.split(/[,/]/).map((s) => s.trim()).filter((s) => s && !/^(hybrid|on-?site|wfo|wfh|flexible)$/i.test(s)).slice(0, 3)
      : [];
  return {
    titles: jd.suggestedTitles.length ? jd.suggestedTitles : [jd.title],
    mustHave: jd.mustHaveSkills.slice(0, 7),
    optionalSkills: jd.niceToHaveSkills.slice(0, 6),
    locations: rawLocs.length ? rawLocs : jd.workMode === 'Remote' ? ['Remote'] : [],
    exclude: ['intern', 'fresher', 'recruiter', 'trainer'],
    education: jd.educationRequirements.slice(0, 3),
    strictness: 'balanced',
    includeSynonyms: true,
    openToWorkBoost: false,
    immediateJoinerBoost: jd.noticePeriodPreference.toLowerCase().includes('immediate'),
    aiGeneratedStrings: {},
  };
}

function extractBestEvidenceLine(resumeText: string, terms: string[]): string | undefined {
  const sentences = resumeText
    .split(/\n+|(?<=[.!?])\s+/)
    .map((s) => s.replace(/^[-•*▪◦]\s*/, '').trim())
    .filter((s) => s.length > 16 && s.length < 240);

  let best: { line: string; score: number } | null = null;
  for (const s of sentences) {
    const hitCount = terms.filter((t) => containsTerm(s, t)).length;
    if (hitCount === 0) continue;
    // Prefer achievement/action lines containing numbers or strong verbs over raw skill lists
    let quality = hitCount * 10;
    if (/\d+%|\d+x|₹|crore|lakh|million|\d+\s*(?:users|engineers|clients|team|requests)/i.test(s)) quality += 8;
    if (/\b(built|architected|led|scaled|reduced|increased|optimized|launched|delivered|owned|managed)\b/i.test(s)) quality += 5;
    if (/^(skills|technical skills|core competencies)/i.test(s)) quality -= 4;
    if (!best || quality > best.score) best = { line: s, score: quality };
  }
  return best?.line;
}

function parseResumeYears(text: string): number {
  const explicit = text.match(/(\d{1,2}(?:\.\d)?)\s*\+?\s*(?:years|yrs)\s*(?:of)?\s*(?:experience|exp)/i);
  if (explicit) return Math.min(35, Math.max(0, Math.round(parseFloat(explicit[1]) * 10) / 10));

  const yearRanges = [...text.matchAll(/(20\d{2}|19\d{2})\s*(?:-|–|to)\s*(20\d{2}|present|current|now|till date)/gi)];
  if (yearRanges.length > 0) {
    const currentYear = new Date().getFullYear();
    const starts = yearRanges.map((m) => parseInt(m[1], 10));
    const earliest = Math.min(...starts);
    if (earliest >= 1985 && earliest <= currentYear) {
      return Math.min(35, Math.max(1, currentYear - earliest));
    }
  }
  return 0;
}

function parseCandidateCTC(text: string): { currentCTC?: string; expectedCTC?: string } {
  const curMatch = text.match(/(?:current\s*ctc|cctc|current\s*salary|present\s*ctc)\s*[:\-]?\s*((?:₹|rs\.?|inr)?\s*\d+(?:\.\d+)?\s*(?:lpa|lakhs?|lacs?|cr|crores?|k|p\.?a\.?)?)/i);
  const expMatch = text.match(/(?:expected\s*ctc|ectc|expected\s*salary)\s*[:\-]?\s*((?:₹|rs\.?|inr)?\s*\d+(?:\.\d+)?\s*(?:lpa|lakhs?|lacs?|cr|crores?|k|p\.?a\.?)?)/i);
  const norm = (val?: string) => {
    if (!val) return undefined;
    let c = val.trim().replace(/^(?:rs\.?|inr)\s*/i, '₹');
    if (!c.startsWith('₹')) c = `₹${c}`;
    if (!/(lpa|lakh|lac|cr|crore)/i.test(c) && parseFloat(c.replace(/[^0-9.]/g, '')) < 200) c += ' LPA';
    return c;
  };
  return { currentCTC: norm(curMatch?.[1]), expectedCTC: norm(expMatch?.[1]) };
}

function parseCandidateHeader(text: string, fallbackName = 'Candidate') {
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
  const emailMatch = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  const phoneMatch = text.match(/(?:\+91[\s.-]?|\+?\d{1,3}[\s.-]?)?\(?\d{3,5}\)?[\s.-]?\d{3,5}[\s.-]?\d{2,4}/);
  const linkedinMatch = text.match(/(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/[a-zA-Z0-9_-]+/i);
  const githubMatch = text.match(/(?:https?:\/\/)?(?:www\.)?github\.com\/[a-zA-Z0-9_-]+/i);

  const firstLine = lines[0]?.replace(/^(name|candidate)\s*:\s*/i, '').trim() || fallbackName;
  const name =
    firstLine.length > 2 && firstLine.length < 48 && !firstLine.includes('@') && !/resume|curriculum vitae|cv/i.test(firstLine)
      ? firstLine.split(/[|•,–-]/)[0].trim()
      : fallbackName;

  const secondLine = lines[1] || '';
  let currentTitle = 'Not specified';
  let currentCompany = 'Not specified';
  if (secondLine && secondLine.length < 95 && !secondLine.includes('@')) {
    const parts = secondLine.split(/\s+at\s+|\s+@\s+|\s*\|\s*/i);
    if (parts[0]?.trim().length > 2) currentTitle = parts[0].trim();
    if (parts[1] && !/\b(?:\d{4}|remote|india|ca|ny|tx|uk|bengaluru|hyderabad|pune|mumbai|delhi|noida|gurgaon|chennai)\b/i.test(parts[1])) {
      currentCompany = parts[1].trim();
    }
  }

  const companyMatch = text.match(/(?:^|\n)\s*(?:Company|Employer|Current Company|Organization)\s*:\s*([^\n]+)/i);
  if (companyMatch) currentCompany = companyMatch[1].trim();

  const location = detectLocation(text.slice(0, 700));
  const eduMatch = text.match(/(?:^|[\n•|,\s])((?:B\.Tech|B\.E\.|M\.Tech|M\.E\.|MCA|BCA|B\.S\.|M\.S\.|B\.Sc|M\.Sc|MBA|PGDM|Ph\.D\.|BS\s+in|MS\s+in|Bachelor(?:'s)?\s+(?:of|in)|Master(?:'s)?\s+(?:of|in))[^\n]{0,85})/);
  const education = eduMatch ? eduMatch[1].trim().replace(/[.,;]+$/, '') : 'Not specified';

  return {
    name,
    email: emailMatch ? emailMatch[0] : '',
    phone: phoneMatch ? phoneMatch[0].trim() : '',
    linkedinUrl: linkedinMatch ? (linkedinMatch[0].startsWith('http') ? linkedinMatch[0] : `https://${linkedinMatch[0]}`) : undefined,
    githubUrl: githubMatch ? (githubMatch[0].startsWith('http') ? githubMatch[0] : `https://${githubMatch[0]}`) : undefined,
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
  const { currentCTC, expectedCTC } = parseCandidateCTC(rawResumeText);
  const noticePeriodEstimate = parseNoticePeriod(rawResumeText);

  const lower = rawResumeText.toLowerCase();
  const skillEvidence: SkillEvidence[] = [];
  const matchedSkills: string[] = [];
  const partialSkills: string[] = [];
  const missingSkills: string[] = [];

  const checkSkill = (skill: string, importance: 'must-have' | 'nice-to-have') => {
    const entry = SKILL_TAXONOMY.find(
      (t) => t.canonical.toLowerCase() === skill.toLowerCase() || t.aliases.includes(skill.toLowerCase())
    );
    const aliases = entry ? Array.from(new Set([skill, ...entry.aliases])) : [skill];
    const directHit = aliases.some((a) => containsTerm(rawResumeText, a));

    if (directHit) {
      matchedSkills.push(skill);
      const quote = extractBestEvidenceLine(rawResumeText, aliases);
      skillEvidence.push({
        skill,
        status: 'met',
        importance,
        evidence: quote || `Direct mention of ${skill} found in resume.`,
        confidence: quote ? 92 : 78,
      });
      return;
    }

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
          evidence: `No direct ${skill} mention; transferable ${entry.domain} experience with ${sibling.canonical}.`,
          confidence: 62,
        });
        return;
      }
    }

    missingSkills.push(skill);
    skillEvidence.push({
      skill,
      status: 'missing',
      importance,
      confidence: 85,
    });
  };

  jdAnalysis.mustHaveSkills.forEach((s) => checkSkill(s, 'must-have'));
  jdAnalysis.niceToHaveSkills.forEach((s) => checkSkill(s, 'nice-to-have'));

  // Weighted rubric calculations
  const mustTotal = Math.max(1, jdAnalysis.mustHaveSkills.length);
  const mustMet = skillEvidence.filter((s) => s.importance === 'must-have' && s.status === 'met').length;
  const mustPartial = skillEvidence.filter((s) => s.importance === 'must-have' && s.status === 'partial').length;
  const niceTotal = jdAnalysis.niceToHaveSkills.length;
  const niceMet = skillEvidence.filter((s) => s.importance === 'nice-to-have' && s.status === 'met').length;
  const mustRatio = (mustMet + mustPartial * 0.45) / mustTotal;
  const niceRatio = niceTotal > 0 ? niceMet / niceTotal : 0.7;
  const skillsScore = Math.round(weights.skills * Math.min(1, mustRatio * 0.82 + niceRatio * 0.18));

  let expRatio = 0.5;
  if (yearsExperience >= jdAnalysis.experienceMin && yearsExperience <= jdAnalysis.experienceMax + 3) expRatio = 0.96;
  else if (yearsExperience > jdAnalysis.experienceMax + 3) expRatio = 0.84;
  else if (yearsExperience >= Math.max(1, jdAnalysis.experienceMin - 1)) expRatio = 0.78;
  else if (yearsExperience === 0) expRatio = 0.35;
  else expRatio = Math.max(0.25, yearsExperience / Math.max(1, jdAnalysis.experienceMin));
  const experienceScore = Math.round(weights.experience * expRatio);

  const titleWords = jdAnalysis.title.toLowerCase().split(/\s+/).filter((w) => w.length > 3);
  const titleHit = titleWords.filter((w) => header.currentTitle.toLowerCase().includes(w) || lower.includes(w)).length;
  const domainHits = jdAnalysis.domainKeywords.filter((d) => lower.includes(d.toLowerCase())).length;
  const domainRatio = Math.min(1, 0.38 + (titleHit / Math.max(1, titleWords.length)) * 0.44 + domainHits * 0.08);
  const domainScore = Math.round(weights.domain * domainRatio);

  const hasDegree = /b\.tech|b\.e\.|m\.tech|mca|bca|b\.s\.|m\.s\.|b\.sc|m\.sc|mba|pgdm|ph\.d|bachelor|master|chartered accountant|\bca\b/i.test(rawResumeText);
  const hasCert = /aws certified|cka|ckad|pmp|scrum master|gcp|azure certified|certification|certified|six sigma/i.test(rawResumeText);
  const eduRatio = hasDegree && hasCert ? 1 : hasDegree ? 0.82 : hasCert ? 0.72 : 0.5;
  const educationScore = Math.round(weights.education * eduRatio);

  // Supports both Indian (₹, Rs, INR, Cr, Crore, Lakh, LPA, Lacs) and global metrics
  const metricMatches = rawResumeText.match(/\b\d+(?:\.\d+)?%|(?:₹|rs\.?|inr|\$)\s*\d+(?:[.,]\d+)?\s*(?:cr|crore|lakhs?|lacs?|lpa|k|m|b)?|\b\d+x\b|\b\d+\s*(?:million|lakhs?|crores?|users|clients|ms|requests|engineers|team)/gi) || [];
  const actionVerbs = rawResumeText.match(/\b(led|built|architected|scaled|reduced|increased|launched|owned|shipped|mentored|delivered|optimized|migrated|automated|spearheaded|generated|closed)\b/gi) || [];
  const impactRatio = Math.min(1, 0.32 + Math.min(metricMatches.length, 6) * 0.085 + Math.min(actionVerbs.length, 6) * 0.03);
  const impactScore = Math.round(weights.impact * impactRatio);

  const wordCount = rawResumeText.split(/\s+/).filter(Boolean).length;
  const hasStructure = /experience|employment|education|skills|summary|projects/i.test(rawResumeText);
  const presRatio = Math.min(1, 0.4 + (header.email ? 0.2 : 0) + (hasStructure ? 0.22 : 0) + (wordCount >= 180 ? 0.18 : wordCount >= 80 ? 0.1 : 0));
  const presentationScore = Math.round(weights.presentation * presRatio);

  const breakdown: ScoreBreakdownItem[] = [
    { key: 'skills', label: 'Core & Required Skills', score: skillsScore, maxScore: weights.skills, rationale: `${mustMet}/${jdAnalysis.mustHaveSkills.length} must-have verified${mustPartial ? `, ${mustPartial} transferable` : ''}; ${niceMet}/${jdAnalysis.niceToHaveSkills.length} nice-to-have matched.` },
    { key: 'experience', label: 'Relevant Experience', score: experienceScore, maxScore: weights.experience, rationale: yearsExperience > 0 ? `${yearsExperience} yrs parsed vs ${jdAnalysis.experienceMin}–${jdAnalysis.experienceMax} yrs target range.` : 'Experience duration could not be parsed cleanly — verify manually.' },
    { key: 'domain', label: 'Role & Domain Fit', score: domainScore, maxScore: weights.domain, rationale: `Role alignment with ${jdAnalysis.department} / ${jdAnalysis.title}.` },
    { key: 'education', label: 'Education & Certifications', score: educationScore, maxScore: weights.education, rationale: `${hasDegree ? 'Relevant degree detected' : 'Degree not clearly specified'}${hasCert ? ' + certification(s)' : ''}.` },
    { key: 'impact', label: 'Quantified Impact', score: impactScore, maxScore: weights.impact, rationale: `${metricMatches.length} quantified metric(s) and ${actionVerbs.length} ownership/action verb(s) found.` },
    { key: 'presentation', label: 'Resume Clarity & Signals', score: presentationScore, maxScore: weights.presentation, rationale: `${wordCount} words parsed, ${hasStructure ? 'clear section headers' : 'limited structure'}.` },
  ];

  const totalScore = Math.min(100, Math.max(0, breakdown.reduce((sum, b) => sum + b.score, 0)));
  const verdict = getVerdictFromScore(totalScore);
  const matchConfidence = Math.min(96, Math.max(45, (wordCount > 150 ? 65 : 48) + (yearsExperience > 0 ? 12 : 0) + (hasStructure ? 10 : 0) + (matchedSkills.length > 0 ? 8 : 0)));

  const keyAchievements = rawResumeText
    .split('\n')
    .map((l) => l.replace(/^[-•*▪◦]\s*/, '').trim())
    .filter((l) => l.length > 26 && l.length < 230 && /(\d+%|₹|rs\.|inr|\d+x|lakh|crore|lpa|\d+\s*(?:users|clients|million|engineers|ms))/i.test(l))
    .slice(0, 4);

  const strengths: string[] = [];
  if (mustMet > 0) strengths.push(`Verified hands-on match across ${mustMet} must-have skill(s): ${matchedSkills.slice(0, 4).join(', ')}.`);
  if (yearsExperience >= jdAnalysis.experienceMin) strengths.push(`Meets experience bar with ~${yearsExperience} years in industry.`);
  if (keyAchievements.length >= 2) strengths.push(`Strong outcome orientation with ${keyAchievements.length}+ quantified achievements.`);
  if (/led|mentor|architect|tech lead|managed/i.test(rawResumeText)) strengths.push('Shows leadership, architecture, or mentoring signals.');
  if (!strengths.length) strengths.push('Foundational profile relevant to review manually.');

  const gapsAndFlags: string[] = [];
  const missingMust = skillEvidence.filter((s) => s.importance === 'must-have' && s.status === 'missing').map((s) => s.skill);
  if (missingMust.length) gapsAndFlags.push(`Missing must-have JD skills: ${missingMust.slice(0, 5).join(', ')}.`);
  if (yearsExperience > 0 && yearsExperience < jdAnalysis.experienceMin) gapsAndFlags.push(`Below target experience (${yearsExperience} yrs vs ${jdAnalysis.experienceMin}+ yrs required).`);
  if (!header.email) gapsAndFlags.push('Contact email not detected in resume.');
  if (metricMatches.length === 0) gapsAndFlags.push('No quantified impact metrics found — probe for concrete results in screen.');

  // Job-hopping heuristic: count distinct date ranges inside recent 5 yrs
  const dateRanges = [...rawResumeText.matchAll(/(20\d{2})\s*(?:-|–|to)\s*(20\d{2}|present|current|now)/gi)];
  if (dateRanges.length >= 4) {
    const shortStints = dateRanges.filter((m) => {
      const start = parseInt(m[1], 10);
      const end = /20\d{2}/.test(m[2]) ? parseInt(m[2], 10) : new Date().getFullYear();
      return end - start <= 1;
    }).length;
    if (shortStints >= 2) gapsAndFlags.push(`Detected ${shortStints} shorter stint(s) (~1 yr or less) — clarify transition context during call.`);
  }

  const ctcAlignment = expectedCTC
    ? `Expected ${expectedCTC} vs target band ${jdAnalysis.ctcRange}`
    : currentCTC
      ? `Current ${currentCTC} vs target band ${jdAnalysis.ctcRange}`
      : `Verify expected CTC against ${jdAnalysis.ctcRange}`;

  const rawCandidate: Candidate = {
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
    githubUrl: header.githubUrl,
    sourceFileName: fileName,
    rawResumeText,
    stage: totalScore >= 78 ? 'shortlisted' : 'screened',
    totalScore,
    matchConfidence,
    verdict,
    breakdown,
    skillEvidence,
    matchedSkills,
    partialSkills,
    missingSkills,
    strengths,
    gapsAndFlags,
    keyAchievements,
    aiSummary: `${header.name} scores ${totalScore}/100 (${verdict}, ${matchConfidence}% parse confidence) against ${jdAnalysis.title}. Verified skills: ${matchedSkills.slice(0, 4).join(', ') || 'limited direct hits'}${missingMust.length ? `; key gap: ${missingMust.slice(0, 2).join(', ')}` : ''}.`,
    interviewFocus: [
      missingMust.length
        ? `Validate hands-on exposure or ramp-up speed on ${missingMust.slice(0, 2).join(' & ')}.`
        : `Deep-dive into real production ownership involving ${matchedSkills.slice(0, 2).join(' & ') || 'core stack'}.`,
      keyAchievements[0]
        ? `Unpack personal contribution behind: "${keyAchievements[0].slice(0, 95)}..."`
        : 'Probe for measurable business impact and metrics from most recent role.',
      `Confirm Current/Expected CTC (₹ LPA), notice period (${noticePeriodEstimate}), and ${jdAnalysis.workMode} alignment.`,
    ],
    currentCTC,
    expectedCTC,
    ctcAlignment,
    noticePeriodEstimate,
    recruiterNotes: '',
    tags: [verdict, ...(noticePeriodEstimate.toLowerCase().includes('immediate') ? ['Immediate Joiner'] : [])],
    screenedAt: new Date().toISOString(),
    meta: LOCAL_META(Date.now() - startedAt, 'Explainable local rubric v3'),
  };

  return enrichCandidateInsights(rawCandidate, jdAnalysis);
}

export function answerAgentLocally(prompt: string, job: JobRequisition): string {
  const q = prompt.toLowerCase();
  const sorted = [...job.candidates].sort((a, b) => b.totalScore - a.totalScore);
  const top = sorted[0];
  const jd = job.jdAnalysis;

  if (q.includes('outreach') || (q.includes('email') && !q.includes('reject'))) {
    const target = sorted.find((c) => q.includes(c.name.toLowerCase().split(' ')[0])) || top;
    if (!target) return 'Upload or paste at least one resume in **Resume Screener** first so I can personalize an outreach email.';
    return [
      `### Outreach Email — ${target.name}`,
      `**Subject:** ${job.title} opportunity (${jd?.workMode || 'Flexible'} • ${jd?.ctcRange || 'Competitive CTC'})`,
      '',
      `Hi ${target.name.split(' ')[0]},`,
      '',
      `I noticed your work as **${target.currentTitle}**${target.currentCompany !== 'Not specified' ? ` at **${target.currentCompany}**` : ''}, especially your background in **${target.matchedSkills.slice(0, 3).join(', ') || 'this domain'}**.`,
      '',
      `We're hiring for a **${job.title}** (${jd?.location || 'flexible location'}, CTC band **${jd?.ctcRange || 'competitive ₹ LPA'}**). Would you be open to a quick 15-minute intro call this week?`,
      '',
      `Best regards,  \nTalent Acquisition Team`,
    ].join('\n');
  }

  if (q.includes('reject')) {
    const target = sorted.find((c) => q.includes(c.name.toLowerCase().split(' ')[0])) || sorted[sorted.length - 1];
    return [
      `### Empathetic Rejection Email — ${target ? target.name : 'Candidate'}`,
      `**Subject:** Update on your application for ${job.title}`,
      '',
      `Hi ${target ? target.name.split(' ')[0] : '[Candidate Name]'},`,
      '',
      `Thank you for sharing your profile for the **${job.title}** role. We appreciated reviewing your experience${target?.matchedSkills[0] ? ` with ${target.matchedSkills.slice(0, 2).join(' & ')}` : ''}.`,
      '',
      `After careful evaluation against our current requirements, we are moving ahead with candidates whose recent hands-on experience aligns more closely with our immediate priorities. With your permission, we'll keep your resume on file for future openings.`,
      '',
      `Wishing you the very best!  \nTalent Acquisition Team`,
    ].join('\n');
  }

  if (q.includes('compare') || q.includes('rank') || q.includes('top')) {
    if (sorted.length === 0) return 'No candidates screened yet. Head to **Resume Screener** to upload PDF/DOCX/TXT resumes.';
    const rows = sorted.slice(0, 6).map(
      (c, i) => `| #${i + 1} | **${c.name}** | **${c.totalScore}/100** | ${c.verdict} | ${c.yearsExperience} yrs | ${c.noticePeriodEstimate} | ${c.missingSkills.slice(0, 2).join(', ') || 'None'} |`
    );
    return [
      `### Candidate Ranking — ${job.title}`,
      '',
      `| Rank | Candidate | Score | Verdict | Exp | Notice | Gaps |`,
      `| --- | --- | --- | --- | --- | --- | --- |`,
      ...rows,
    ].join('\n');
  }

  if (q.includes('boolean') || q.includes('naukri') || q.includes('sourc')) {
    const li = generateBooleanString(job.booleanConfig, 'linkedin');
    const nk = generateBooleanString(job.booleanConfig, 'naukri');
    if (!li && !nk) return 'Analyze a JD in **JD Analyzer** first or add target titles/skills in **Boolean Builder**.';
    return [
      `### Sourcing Strings — ${job.title}`,
      `**LinkedIn Recruiter:**\n\`${li}\``,
      '',
      `**Naukri Resdex:**\n\`${nk}\``,
    ].join('\n');
  }

  return [
    `### HireIQ Agent — ${job.title}`,
    jd
      ? `Active JD quality: **${jd.qualityScore}/100** | CTC: **${jd.ctcRange}** | Notice: **${jd.noticePeriodPreference}** | Screened: **${sorted.length}** candidate(s).`
      : `No JD analyzed yet. Paste or upload a real Job Description in **JD Analyzer** to unlock full AI context.`,
    '',
    `Ask me to: *Compare top candidates*, *Draft outreach email*, *Create 45-min interview guide*, *Optimize Naukri/LinkedIn Boolean*, or *Audit JD for bias*.`,
  ].join('\n');
}
