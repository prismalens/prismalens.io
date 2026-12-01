import type { BreadcrumbList, FAQPage, HowTo, Thing, WebPage } from 'schema-dts'

// Text mirrors design/COPY.md ("Use cases"); every line must hold true per the linked docs page.
// These pages may name the product's real nouns (design/GUIDELINES.md rule 4, use-case exception).
// Word limits are enforced by scripts/use-cases.test.ts, which is why this file imports nothing from Astro.
export type UseCase = {
  slug: string
  /** Short name for links and breadcrumbs, 5 words or fewer. */
  label: string
  /** The whole <title>, keyword first. */
  title: string
  description: string
  h1: string
  line: string
  docsPath: string
  docsLabel: string
  /** The query, asked as the first H2 and answered right below it in 60 words or fewer. */
  question: string
  answer: string
  stepsHeading: string
  steps: { title: string; line: string }[]
  /** Answers of 40 words or fewer. */
  faq: { q: string; a: string }[]
  /** Compares approaches, never products. */
  compare?: { heading: string; columns: [string, string]; rows: { label: string; cells: [string, string] }[] }
}

const origin = 'https://prismalens.io'
const docs = 'https://docs.prismalens.io'

export const useCases: UseCase[] = [
  {
    slug: 'claude-code',
    label: 'Agents in threads',
    title: 'Run Claude Code tasks in parallel git worktrees | PrismaLens',
    description:
      'Run Claude Code, Codex and ten more coding agents in threads on your machine, each new thread in its own git worktree, with its pull request followed.',
    h1: 'Claude Code, one thread per task',
    line: 'Each new thread works in its own git worktree.',
    docsPath: '/quickstart/',
    docsLabel: 'Quick start',
    question: 'Can Claude Code run several tasks at once?',
    answer:
      'Yes. In PrismaLens each task is a thread, and a new thread on a project works in its own git worktree, so threads never share a working copy. PrismaLens drives Claude Code over the Agent Client Protocol with its own sign-in. Codex, OpenCode, Gemini CLI and eight more agents work the same way.',
    stepsHeading: 'From install to threads',
    steps: [
      { title: 'Install PrismaLens', line: 'One command, then run pl up.' },
      { title: 'Sign in Claude Code', line: 'Run claude auth login, as in your terminal.' },
      { title: 'Add a project', line: 'A folder on this machine or a repository URL.' },
      { title: 'Start threads', line: 'Each new thread works in its own worktree.' },
    ],
    compare: {
      heading: 'A terminal, or PrismaLens?',
      columns: ['Your agent in a terminal', 'Your agent in PrismaLens'],
      rows: [
        { label: 'Works in', cells: ['The folder you start it in', 'A new git worktree per thread, or your checkout'] },
        { label: 'Many tasks', cells: ['One terminal each', 'One thread each, in one app'] },
        { label: 'Pull requests', cells: ['You go and look', "Their events reach the thread's agent"] },
        { label: 'Model and login', cells: ["The agent's own", "The agent's own; PrismaLens never calls a model"] },
      ],
    },
    faq: [
      {
        q: 'Does PrismaLens use my Claude Code login?',
        a: 'Claude Code keeps its own sign-in, from claude auth login or ANTHROPIC_API_KEY, as in your terminal. PrismaLens never calls a model itself.',
      },
      {
        q: 'Can a thread work in my own checkout?',
        a: 'Yes, for a project on a local git repository. A new thread works in its own worktree unless you choose your checkout.',
      },
      {
        q: 'What may Claude Code do in a thread?',
        a: 'By default, reads and searches run and every other request waits for you to allow or deny it. PrismaLens adds no sandbox of its own.',
      },
      {
        q: 'Can a thread follow its pull request?',
        a: "Yes. Comments, reviews, checks, pushes and the merge or close of a pull request the thread follows reach the thread's agent.",
      },
    ],
  },
  {
    slug: 'incident-investigation',
    label: 'Incident investigation',
    title: 'AI incident investigation with your own coding agent | PrismaLens',
    description:
      'Open-source AI incident investigation on your machine: an Alertmanager alert goes to your coding agent, which ranks hypotheses with evidence for and against.',
    h1: 'AI incident investigation on your machine',
    line: 'Your coding agent reads the code. You check the evidence.',
    docsPath: '/incidents/',
    docsLabel: 'Incidents docs',
    question: 'What is AI incident investigation?',
    answer:
      "AI incident investigation hands something that broke to an AI agent that reads the service's code and works out what went wrong. With PrismaLens, the coding agent you already use does that on your machine, in its own worktree. Its report ranks the hypotheses, each with the evidence for and against it.",
    stepsHeading: 'How an investigation goes',
    steps: [
      { title: 'An alert arrives', line: 'From Alertmanager, or an incident you write yourself.' },
      { title: 'Your agent digs in', line: "It works in a worktree of the service's code." },
      { title: 'Follow the run', line: 'Watch each command it runs, as it runs.' },
      { title: 'Read ranked findings', line: 'Hypotheses in order, with evidence for and against.' },
    ],
    faq: [
      {
        q: 'How do Alertmanager alerts reach my agent?',
        a: "A webhook receiver posts to /api/webhooks/prometheus with the token the first pl up writes. The alert's service label picks the service. By default, critical and high alerts start an investigation.",
      },
      {
        q: 'Which coding agents can investigate?',
        a: 'Antigravity, Claude Code, Codex, Cursor, deepagents, Gemini CLI, GitHub Copilot, goose, Grok Build, Kiro, OpenCode and Qwen Code. Another ACP agent can be added as a local command.',
      },
      {
        q: 'Why is there no confidence score?',
        a: 'A model has no calibrated way to produce one. The report ranks hypotheses instead, each confirmed, supported, speculative or refuted, with the evidence for and against it.',
      },
      {
        q: 'What does it cost?',
        a: 'PrismaLens is free and Apache-2.0 licensed, with no account. Your agent uses its own plan or API key.',
      },
    ],
  },
]

export const useCaseUrl = (slug: string) => `/use-cases/${slug}/`

/** JSON-LD for a use-case page: the page, its breadcrumb, its steps and its questions. */
export function useCaseSchema(u: UseCase): Thing[] {
  const url = `${origin}${useCaseUrl(u.slug)}`
  const docsUrl = `${docs}${u.docsPath}`
  const page: WebPage = {
    '@type': 'WebPage',
    '@id': `${url}#webpage`,
    url,
    name: u.title,
    description: u.description,
    isPartOf: { '@id': `${origin}/#website` },
    about: { '@id': `${origin}/#software` },
    significantLink: docsUrl,
  }
  const breadcrumbs: BreadcrumbList = {
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'PrismaLens', item: `${origin}/` },
      { '@type': 'ListItem', position: 2, name: 'Use cases', item: `${origin}/use-cases/` },
      { '@type': 'ListItem', position: 3, name: u.label, item: url },
    ],
  }
  const howTo: HowTo = {
    '@type': 'HowTo',
    name: u.stepsHeading,
    description: u.description,
    url: docsUrl,
    step: u.steps.map((s, i) => ({ '@type': 'HowToStep' as const, position: i + 1, name: s.title, text: s.line, url: docsUrl })),
  }
  const faq: FAQPage = {
    '@type': 'FAQPage',
    '@id': `${url}#faq`,
    mainEntity: [{ q: u.question, a: u.answer }, ...u.faq].map((f) => ({
      '@type': 'Question' as const,
      name: f.q,
      acceptedAnswer: { '@type': 'Answer' as const, text: f.a, url: docsUrl },
    })),
  }
  return [page, breadcrumbs, howTo, faq]
}
