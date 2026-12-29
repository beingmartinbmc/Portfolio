import {PACKAGE_LINKS} from '../../config/profile-links';
import {VOICE_METRICS} from '../experience/experience.data';

export interface OpenSourceProject {
  id: string;
  title: string;
  tagline: string;
  description: string;
  category: 'NPM' | 'Maven Central' | 'GitHub' | 'PyPI';
  link: string;
  linkText: string;
}

export const OPEN_SOURCE_PROJECTS: OpenSourceProject[] = [
  {
    id: 'jambavan',
    title: 'jambavan',
    tagline: 'Local-first code context and memory for AI coding agents',
    description: 'MCP server that gives AI coding agents a live AST-based code index, ranked context retrieval, and durable cross-session memory. Local-first: it never calls an LLM or uploads code.',
    category: 'GitHub',
    link: PACKAGE_LINKS.jambavan,
    linkText: 'View on GitHub'
  },
  {
    id: 'node-actuator-lite',
    title: 'node-actuator-lite',
    tagline: 'Spring Boot-style health checks for Node.js — zero deps',
    description: 'A lightweight Node.js actuator similar to Spring Boot actuator with Prometheus integration, built with minimal external dependencies for maximum performance. Perfect for serverless platforms like Vercel, AWS Lambda, and microservices.',
    category: 'NPM',
    link: PACKAGE_LINKS.nodeActuatorLite,
    linkText: 'View on NPM'
  },
  {
    id: 'node-request-trace',
    title: 'node-request-trace',
    tagline: 'See exactly where your API request spends time',
    description: 'Request tracing and performance visualization library for Node.js. Inspect the full execution lifecycle of API requests, detect performance bottlenecks, identify slow middleware or async operations, and debug production issues quickly.',
    category: 'NPM',
    link: PACKAGE_LINKS.nodeRequestTrace,
    linkText: 'View on NPM'
  },
  {
    id: 'node-eventloop-watchdog',
    title: 'node-eventloop-watchdog',
    tagline: 'Find exactly which line is blocking your event loop',
    description: 'Lightweight Node.js event loop blocking detector with automatic code identification, blocking heatmaps, and production-safe diagnostics. Detects lag, captures blocking stack traces, identifies hotspots, and correlates with HTTP requests.',
    category: 'NPM',
    link: PACKAGE_LINKS.nodeEventloopWatchdog,
    linkText: 'View on NPM'
  },
  {
    id: 'meme-as-a-service',
    title: 'meme-as-a-service',
    tagline: 'Generate memes via API — templates, text overlays, done',
    description: 'A fun and lightweight service for generating and serving memes programmatically. Provides easy-to-use APIs for creating custom memes with text overlays and various templates.',
    category: 'NPM',
    link: PACKAGE_LINKS.memeAsAService,
    linkText: 'View on NPM'
  },
  {
    id: 'roastcode',
    title: 'roastcode',
    tagline: 'AI code review, but it roasts you',
    description: '🔥 A CLI tool that humorously roasts your code files, commit messages, and diffs with AI-powered savagery. Features multiple roast modes (Gentle, Savage, Toxic), AI engines (OpenAI, Ollama), git integration, meme generation, and smart code analysis. Perfect for code reviews, team bonding, and keeping your codebase honest.',
    category: 'NPM',
    link: PACKAGE_LINKS.roastcode,
    linkText: 'View on NPM'
  },
  {
    id: 'readme-cinema',
    title: 'readme-cinema',
    tagline: 'Turn READMEs into cinematic terminal experiences',
    description: '🎬 Transform your README files into cinematic terminal experiences with ASCII art, typewriter effects, and dramatic transitions. Features 8 color themes, progress bars, syntax highlighting, and movie-like scene transitions for creating engaging documentation.',
    category: 'NPM',
    link: PACKAGE_LINKS.readmeCinema,
    linkText: 'View on NPM'
  },
  {
    id: 'eli5',
    title: 'eli5',
    tagline: 'AI-powered "Explain Like I\'m 5" annotations for Java',
    description: 'Explain Like I\'m 5 annotations for Java code documentation with AI-powered explanations. A Maven plugin that helps developers create simple, understandable documentation for complex code by generating child-friendly explanations.',
    category: 'Maven Central',
    link: PACKAGE_LINKS.eli5,
    linkText: 'View on Maven Central'
  },
  {
    id: 'git-history-ui',
    title: 'git-history-ui',
    tagline: 'Beautiful web UI for exploring git history',
    description: 'A beautiful, modern web UI for visualizing git history with interactive commit graphs, search, filtering, and diff visualization. Built with Angular and Node.js. Features D3.js-powered visualizations, advanced search & filtering, dual view modes, color palette system, and responsive design.',
    category: 'GitHub',
    link: PACKAGE_LINKS.gitHistoryUi,
    linkText: 'View on GitHub'
  }
];

export const SALESFORCE_PROJECTS = [
  {
    company: 'Salesforce', key: 'salesforce', title: 'Agentforce Synthetic Calling',
    impact: `${VOICE_METRICS.detectionTimeReduction} less time to detect production issues`,
    description: `I built a test framework with Diago that simulates customer calls to Agentforce every ${VOICE_METRICS.testInterval} at customer sites worldwide. It flags failed calls and checks transcripts to see whether the agent responded as expected.`,
    stack: ['Go', 'Diago', 'SIP', 'Agentforce', 'Synthetic monitoring']
  },
  {
    company: 'Salesforce', key: 'salesforce', title: 'Neon · Incident Investigation',
    impact: `${VOICE_METRICS.investigationTimeReduction} less time to investigate alerts`,
    description: 'I built Neon with Spring AI to investigate PagerDuty alerts around the clock. It checks logs and telemetry, posts the likely root cause in Slack, and routes the incident to the right engineering team.',
    stack: ['Java', 'Spring AI', 'Slack', 'PagerDuty', 'Observability']
  },
  {
    company: 'Salesforce', key: 'salesforce', title: 'Salesforce Voice Billing & Metering',
    impact: 'Usage-based charges for human and AI agents',
    description: 'I built a Kafka pipeline that turns call events into usage charges. It accounts for call duration, destination country, regional taxes, and separate rates for people, Agentforce Self-Service agents, and Expert agents. The same records feed billing and reconciliation dashboards.',
    stack: ['Kafka', 'Event processing', 'Metering', 'Reconciliation']
  },
  {
    company: 'Salesforce', key: 'salesforce', title: 'Thunderbird · Outbound Campaigns',
    impact: 'Calling hours and opt-outs checked before dialing',
    description: 'I helped build outbound campaigns that let Agentforce schedule calls, book appointments, and leave tailored callback messages when it detects voicemail. Before placing a call, the system checks Do Not Contact lists and the customer’s permitted calling hours.',
    stack: ['Agentforce', 'Call scheduling', 'Voicemail detection', 'Do Not Contact']
  }
] as const;

export const WORK_PROJECTS = [
  ...SALESFORCE_PROJECTS,
  {
    company: 'Games24x7', key: 'games24x7', title: 'Automated KYC Platform',
    impact: '40% higher conversion',
    description: 'I replaced manual document checks with an asynchronous OCR and validation pipeline, then scaled partial KYC to over 100K daily users.',
    stack: ['Java', 'Spring WebFlux', 'Kafka', 'Redis', 'AWS Textract', 'OCR']
  },
  {
    company: 'Games24x7', key: 'games24x7', title: 'Risk Rule Engine',
    impact: '12% to 2% false negatives',
    description: 'The fraud team can now adjust detection rules without a code release. Event streams, machine learning and graph analysis flag risk across more than two million daily transactions.',
    stack: ['Java 21', 'Kafka', 'Redis', 'SageMaker', 'Neptune DB', 'Gremlin']
  },
  {
    company: 'Games24x7', key: 'games24x7', title: 'Fantasy Autoscaler',
    impact: 'Ahead of IPL traffic spikes',
    description: 'I combined load forecasts with Kubernetes and AWS autoscaling so My11Circle could add capacity before major cricket matches.',
    stack: ['Kubernetes', 'AWS ASG', 'ML', 'Grafana', 'Prometheus', 'Java']
  },
  {
    company: 'Games24x7', key: 'games24x7', title: 'Mobile Single Sign-On',
    impact: 'Two gaming platforms',
    description: 'I replaced email and password registration with a mobile OTP flow and shared sessions across RummyCircle and My11Circle.',
    stack: ['Java', 'Spring Security', 'Redis', 'OTP', 'JWT', 'Microservices']
  },
  {
    company: 'Walmart', key: 'walmart', title: 'Annual Enrollment',
    impact: '65% higher completion',
    description: 'I built a self-service benefits enrollment workflow with eligibility checks for Walmart associates across the US.',
    stack: ['React', 'Node.js', 'CI/CD', 'Jenkins']
  },
  {
    company: 'Extramarks', key: 'extramarks', title: 'Personalized K-12 Courses',
    impact: '43% growth in adoption',
    description: 'Students can buy individual subjects instead of a full curriculum. The new purchasing flow also cut support tickets by 20%.',
    stack: ['Node.js', 'MongoDB', 'Redis']
  }
] as const;
