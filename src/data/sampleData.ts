import { DEFAULT_RUBRIC_WEIGHTS, JobRequisition } from '../types/hiring';
import {
  analyzeJDLocally,
  buildDefaultBooleanFromJD,
  screenResumeLocally,
} from '../utils/localAI';

export const SAMPLE_JD = `Senior Full-Stack Engineer (AI Platform)
Location: Austin, TX / Hybrid
Employment Type: Full-Time
Compensation: $155,000 - $190,000 + Equity + Full Benefits

About Us
We are building next-generation enterprise AI workflow tools used by 1,200+ fast-growing teams. We are looking for a rockstar Senior Full-Stack Engineer to architect reliable web interfaces and scalable APIs in a fast-paced environment.

Responsibilities
- Design, build, and scale full-stack product features using React, TypeScript, and Node.js.
- Architect resilient PostgreSQL schemas, REST APIs, and GraphQL endpoints serving millions of daily requests.
- Integrate LLMs / GenAI pipelines with streaming UX, evaluation harnesses, and low-latency caching using Redis.
- Deploy containerized services on AWS with Docker, Kubernetes, and automated CI/CD workflows.
- Mentor mid-level engineers through code reviews, design specs, and pairing sessions.
- Partner closely with Product and Design to deliver accessible, high-craft user experiences.

Requirements
- 5+ years of full-stack software engineering experience shipping production SaaS / B2B applications.
- Deep hands-on proficiency in React, TypeScript, Node.js, and PostgreSQL / SQL.
- Proven experience deploying cloud infrastructure on AWS with Docker and CI/CD pipelines.
- Strong grounding in automated testing (Playwright, Jest, or Vitest) and system design fundamentals.
- Excellent communication and cross-functional collaboration skills.

Nice to Have
- Experience with Next.js, Kubernetes, Redis, or Terraform.
- Prior work integrating LLMs / GenAI (OpenAI, RAG pipelines, prompt evaluation).
- Familiarity with Observability tools (Datadog, OpenTelemetry, Sentry).

Benefits
- Comprehensive medical, dental, and vision coverage for you and your family.
- Generous equity package, 401(k) matching, and unlimited flexible PTO.
- Annual $2,500 learning & development stipend and home office budget.`;

export const SAMPLE_RESUMES: { fileName: string; text: string }[] = [
  {
    fileName: 'Ananya_Rao_Resume.txt',
    text: `Ananya Rao
Staff Full-Stack Engineer at CloudScale AI | Austin, TX
ananya.rao@example.com | +1 (512) 555-0194 | linkedin.com/in/ananyarao

Summary
Product-minded full-stack engineer with 7 years of experience building high-traffic B2B SaaS and AI workflow platforms using React, TypeScript, Node.js, PostgreSQL, and AWS.

Experience
Staff Full-Stack Engineer — CloudScale AI (2022 - Present)
- Architected an LLM / GenAI agent workbench in React, TypeScript, and Next.js serving 180,000 active enterprise users with sub-120ms UI latency.
- Designed Node.js microservices, GraphQL federation, and PostgreSQL schemas handling 4.2 million API requests/day; introduced Redis caching that cut p95 latency by 48%.
- Built RAG evaluation pipelines and automated regression suites using Playwright and Vitest, increasing deployment confidence and reducing production rollbacks by 62%.
- Led a squad of 6 engineers, running architecture reviews and mentoring 3 mid-level developers into senior promotions.

Senior Software Engineer — FinFlow Systems (2019 - 2022)
- Migrated legacy monolith into containerized Docker and Kubernetes services on AWS (ECS/EKS) with GitHub Actions CI/CD, cutting deploy times from 45m to 6m.
- Implemented OAuth2/RBAC security and Datadog/OpenTelemetry observability dashboards across 14 core services.

Education & Certifications
M.S. in Computer Science, University of Texas at Austin
AWS Certified Solutions Architect – Associate`,
  },
  {
    fileName: 'Marcus_Vance_Resume.txt',
    text: `Marcus Vance
Senior Software Engineer at BrightLedger | Remote (Denver, CO)
marcus.vance@example.com | +1 (303) 555-0148 | linkedin.com/in/marcusvance

Summary
Full-stack developer with 6 years of experience delivering scalable SaaS web applications and REST APIs. Passionate about clean TypeScript, resilient backend systems, and developer experience.

Experience
Senior Software Engineer — BrightLedger (2021 - Present)
- Owned customer billing and analytics modules built with React, TypeScript, Node.js, and PostgreSQL for 900+ SMB and mid-market SaaS customers.
- Reduced SQL query latency by 37% through indexing, query profiling, and Redis read-through caching.
- Containerized backend services using Docker on AWS EC2/RDS and established Jest unit and integration testing across core APIs, lifting test coverage from 41% to 84%.
- Collaborated with Product and Design to rebuild the onboarding flow, improving trial-to-paid conversion by 19%.

Software Engineer — NovaCommerce (2019 - 2021)
- Built checkout APIs with Express, Node.js, and REST APIs integrated with Stripe payments.
- Participated in Agile/Scrum sprints and GitHub Actions CI/CD deployments.

Education
B.S. in Software Engineering, Colorado State University`,
  },
  {
    fileName: 'Elena_Kowalski_Resume.txt',
    text: `Elena Kowalski
Frontend Lead at PixelCraft Studio | Seattle, WA
elena.k@example.com | +1 (206) 555-0172 | linkedin.com/in/elenakowalski

Summary
Design-oriented frontend engineer with 5 years of experience crafting accessible React & TypeScript interfaces, component libraries, and Next.js web applications.

Experience
Frontend Lead — PixelCraft Studio (2022 - Present)
- Built and maintained a multi-brand React, TypeScript, Tailwind CSS, and Figma design system used by 40+ engineers, cutting UI build time by 35%.
- Delivered WCAG 2.1 AA accessibility compliance and Playwright visual regression tests across 50+ customer-facing flows.
- Worked closely with GraphQL backend teams to optimize data fetching and Core Web Vitals (LCP improved from 3.8s to 1.4s).

UI Engineer — StreamDeck Media (2020 - 2022)
- Developed interactive video analytics dashboards using React, Redux Toolkit, and Jest.
- Partnered with UX designers in weekly critiques and cross-functional sprint planning.

Education
B.S. in Human-Computer Interaction, University of Washington`,
  },
  {
    fileName: 'David_Park_Resume.txt',
    text: `David Park
Backend Engineer at DataHarbor | Chicago, IL
david.park@example.com | +1 (312) 555-0129

Summary
Backend-focused engineer with 3 years of experience building Python and Java microservices, ETL pipelines, and SQL reporting APIs.

Experience
Backend Engineer — DataHarbor (2023 - Present)
- Developed REST APIs in Python (FastAPI) and PostgreSQL processing 500k daily analytics events.
- Containerized services with Docker and deployed pipelines on GCP Cloud Run.
- Automated pytest regression checks in GitLab CI.

Junior Developer — Midwest Logistics (2022 - 2023)
- Maintained internal Java Spring Boot services and SQL stored procedures.
- Supported bug fixes and sprint documentation in Jira.

Education
B.S. in Computer Science, University of Illinois Urbana-Champaign`,
  },
];

export function createSeededJob(): JobRequisition {
  const jdAnalysis = analyzeJDLocally(SAMPLE_JD);
  const booleanConfig = buildDefaultBooleanFromJD(jdAnalysis);
  const jobId = 'job_seed_fullstack_ai';

  const candidates = SAMPLE_RESUMES.map((r) =>
    screenResumeLocally({
      jobId,
      rawResumeText: r.text,
      jdAnalysis,
      weights: DEFAULT_RUBRIC_WEIGHTS,
      fileName: r.fileName,
    })
  );

  // Give realistic initial pipeline variety for a rich ATS dashboard demo
  const sorted = [...candidates].sort((a, b) => b.totalScore - a.totalScore);
  if (sorted[0]) {
    sorted[0].stage = 'interview';
    sorted[0].recruiterNotes = 'Standout LLM + React/Node architecture depth. Hiring manager fast-track approved.';
  }
  if (sorted[1]) {
    sorted[1].stage = 'shortlisted';
    sorted[1].recruiterNotes = 'Strong core SaaS stack & quantified outcomes; validate Kubernetes/GenAI exposure on intro call.';
  }
  if (sorted[2]) {
    sorted[2].stage = 'screened';
    sorted[2].recruiterNotes = 'Superb frontend/a11y craft, lighter backend/AWS depth than ideal for this full-stack scope.';
  }
  if (sorted[3]) {
    sorted[3].stage = 'new';
    sorted[3].recruiterNotes = 'Strong Python/data fundamentals; better fit for a future mid-level Backend/Data role.';
  }

  return {
    id: jobId,
    title: jdAnalysis.title,
    department: jdAnalysis.department,
    status: 'active',
    createdAt: new Date(Date.now() - 86400000 * 3).toISOString(),
    rawJD: SAMPLE_JD,
    jdAnalysis,
    booleanConfig,
    rubricWeights: { ...DEFAULT_RUBRIC_WEIGHTS },
    candidates: sorted,
    agentMessages: [
      {
        id: 'msg_welcome',
        role: 'assistant',
        createdAt: new Date().toISOString(),
        content: [
          `Welcome to **HireIQ AI**! I'm your Hiring Copilot with live context over **${jdAnalysis.title}** and **${sorted.length} screened candidates**.`,
          '',
          `- **Top Match:** **${sorted[0]?.name}** (${sorted[0]?.totalScore}/100 — ${sorted[0]?.verdict})`,
          `- **JD Inclusivity Alert:** Detected **${jdAnalysis.biasFlags.length} phrasing item(s)** (e.g. \`rockstar\`, \`fast-paced environment\`) — check **JD Analyzer** to auto-rewrite!`,
          '',
          `Click a quick playbook below or ask me anything — *"Compare my top 2 candidates"*, *"Draft outreach to Ananya"*, or *"Build a 45-min interview guide"*.`,
        ].join('\n'),
      },
    ],
  };
}
