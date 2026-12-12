# Site copy: every page uses exactly this text

Facts come from prismalens/prismalens main; the PR that changes a line cites its source.

## Nouns
Say: agents, threads, worktrees, pull requests, your checkout, alerts, incidents, evidence,
your machine. Never: settings, flags, permission level names, report internals (hypotheses),
version numbers, "self-hosted", numeric confidence. Use-case pages may name settings and flags.
Prefer claims that hold for many releases: no counts of agents or features.

## Text budget (except Home, see GUIDELINES.md §6)
- Hero: a headline of 6 words or fewer, one line of 10 words or fewer, two buttons.
- Every other section: a heading of 5 words or fewer and at most one line of 10.
- Demos and diagrams live in a <figure>; their labels stay short (2-4 words) and their
  transcript text is a real run's, verbatim.

## Header
PrismaLens · Use cases · Docs · GitHub · [Install] (→ /#install)

## Home
<title>: PrismaLens: your coding agents, in threads and worktrees

Header: PrismaLens · Open source · Workflows · Docs ↗ · GitHub ↗
Hero
  Desktop app / Preview
  H1: Run agents in parallel. Keep the context.
  Your coding agents, working side by side. Give each one a task and its own Git worktree. You decide what ships.
  Get PrismaLens ↓ · macOS / Windows / Linux
  Illustration: Agent office · Pause / Play · Next task → · Next up
  Tasks: Trace the timeout. Fix checkout. Review the patch. Check the build. Test the filters. Update the docs. Check the logs.
  Dialog: Desktop downloads · Close · Quick start · Release notes
  Mobile: Install on a computer. · Copy desktop link · Copied · Copy failed
  Install (#install), in the download dialog, and on each use case page:
    Switch   macOS & Linux · Windows · npm, preselected by OS, each with [Copy];
             commands copied exactly from docs/src/content/docs/install.mdx:
               macOS & Linux   curl -fsSL https://prismalens.io/install.sh | sh
               Windows       > irm https://prismalens.io/install.ps1 | iex
               npm             npm install -g prismalens
    Download Where the latest release's release-artifacts.json marks a primary installer
             (prismalens/prismalens#1239), its panel leads with it, then "Or with a command:":
               Windows         [Download for Windows] <version · size · architecture>
               macOS & Linux   [Download for Mac] or [Download for Linux],
                               the one matching the visitor's OS when known
             Each label includes the live version, size and architecture. The Linux label names its package format.
             Under an installer the manifest gives an unsigned note, the site's own line
             (the warning the visitor will see; macOS 15+ has no right-click → Open):
               Windows         Unsigned for now. “Windows protected your PC”: More info → Run anyway.
               macOS           Unsigned for now. Blocked on first open? System Settings → Privacy & Security → Open Anyway.
             After the Windows line, a link to docs /install/#smart-app-control-on-windows: Smart App Control on? It blocks PrismaLens until it’s signed.
             (No claim either way about the CLI under Smart App Control: unverified, #697.)
             The command follows "Or with a command:" when an installer is shown.
             All downloads links to the latest release, including when the manifest is unavailable.
    Line     Then run `pl up` · Other ways to install (→ docs /install/)

Workflows, trust, FAQ and closing (each diagram has a Replay button)

Bring the coding agents you already use
Which terminal had that fix? The patch is in one session. The review is in a browser tab. The reasoning is somewhere in yesterday’s scrollback. PrismaLens keeps the work in a thread you can reopen.
01 / Worktrees One repo. Room to branch out. Fix checkout with Codex while OpenCode works on search. Give each thread its own Git worktree and keep your checkout free.
02 / Pull requests Bring the review back to the agent. When a reviewer asks for a change or a check fails, the update reaches the thread that opened the pull request.
03 / Schedules Make it a morning routine. Schedule a weekday check for flaky tests. Open the run over coffee to see which failures keep coming back.
04 / Incidents Follow an alert to the evidence. When checkout slows down, have an agent investigate. See what supports each possible cause and what rules it out.
Your agents. Your accounts. Your machine. Sign in with the accounts you already use. PrismaLens runs locally on your machine. You can turn off usage telemetry.
Before you install
What does it cost? PrismaLens is free and open source under Apache 2.0. Your agent or model provider may charge for usage.
What do I need? Bring Git and a supported coding agent. Sign in with your existing account for that agent.
Does my code leave my machine? PrismaLens runs locally. An agent can send prompts, code and tool output to its provider. Check its settings before opening a private project.
Can I use two accounts for one agent? It depends on the agent. Some share an external sign-in. Check the account before you start.
What happens if a run stops? Reopen the thread to read its saved history. Check the changes before asking the agent to continue.
Can a scheduled run start while I’m away? Keep your computer awake and the PrismaLens service running. A step that needs approval may wait for you.
Why might my computer warn me? Unsigned installers can trigger a warning. Windows or macOS may warn you or block installation. Review the release notes before you proceed.
Start with one thread. Open a project and ask your agent: “Where does this app retry a failed request?” ↓ Get PrismaLens Windows / macOS / Linux PrismaLens · Apache 2.0 Privacy and permissions ↗
  Footer links also include Use cases, About and Release notes.

## Footer
logo · Docs · Quick start · Use cases · About · Privacy (→ docs/trust) · Release notes · GitHub · Apache-2.0

## About
  H1:   About PrismaLens
  Line: One app for the coding agents you already run.
  Rows:
    Your agent, your login   It never calls a model. No account, nothing to pay.
    Limits, said plainly     It adds no sandbox of its own. The docs say so.
    Evidence over scores     Findings are ranked with their evidence, never a percentage.
    Yours to run             Open source under Apache-2.0, on your machine.
  Button: Feedback on GitHub

## 404
  H1:   No page at this address.
  Buttons: Home · Docs · Report a broken link

## Use cases
Strings live in site/src/lib/use-cases.ts, the single source; scripts/use-cases.test.ts holds
their budgets. Hub: H1 "Use cases", line "What people run PrismaLens for."
- /use-cases/claude-code/ (Agents in threads; docs /quickstart/)
- /use-cases/incident-investigation/ (docs /incidents/)
/use-cases/alertmanager/ redirects to /use-cases/incident-investigation/.

OG image (1200×630): mark + wordmark, the hero H1, the hero line.
