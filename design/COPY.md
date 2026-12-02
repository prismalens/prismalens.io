# Site copy: every page uses exactly this text

Facts come from prismalens/prismalens main; the PR that changes a line cites its source.

## Nouns
Say: agents, threads, worktrees, pull requests, your checkout, alerts, incidents, evidence,
your machine. Never: settings, flags, permission level names, report internals (hypotheses),
version numbers, "self-hosted", numeric confidence. Use-case pages may name settings and flags.
Prefer claims that hold for many releases: no counts of agents or features.

## Text budget
- Hero: a headline of 6 words or fewer, one line of 10 words or fewer, two buttons.
- Every other section: a heading of 5 words or fewer and at most one line of 10.
- Demos and diagrams live in a <figure>; their labels stay short (2-4 words) and their
  transcript text is a real run's, verbatim.

## Header
PrismaLens · Use cases · Docs · GitHub · [Install] (→ /#install)

## Home
<title>: PrismaLens: your coding agents, in threads and worktrees

Hero
  H1:   One home for your coding agents.
  Line: Threads, worktrees and pull requests, on your machine.
  Install (#install), under the line, and on each use case page:
    Switch   macOS & Linux · Windows · npm, preselected by OS, each with [Copy];
             commands copied exactly from docs/src/content/docs/install.mdx:
               macOS & Linux   curl -fsSL https://prismalens.io/install.sh | sh
               Windows       > irm https://prismalens.io/install.ps1 | iex
               npm             npm install -g prismalens
    Download Where the latest release's release-artifacts.json marks a primary installer
             (prismalens/prismalens#1239), its panel leads with it, then "Or with a command:":
               Windows         [Download for Windows] <size>
               macOS & Linux   [Download for Mac (Apple silicon)] or [Download .deb (Debian, Ubuntu x64)],
                               the one matching the visitor's OS when known
             Under an installer the manifest gives an unsigned note, the site's own line
             (the warning the visitor will see; macOS 15+ has no right-click → Open):
               Windows         Unsigned for now. “Windows protected your PC”: More info → Run anyway.
               macOS           Unsigned for now. Blocked on first open? System Settings → Privacy & Security → Open Anyway.
             After the Windows line, a link to docs /install/#smart-app-control-on-windows: Smart App Control on? It blocks PrismaLens until it’s signed.
             (No claim the CLI gets past it: its unsigned native modules are blocked too, #697.)
             The lead-in to the command, with All downloads (→ the release page) at its right,
             for a visitor the box guessed wrong; when the visitor's OS is known:
               Windows         Or use PowerShell:   (Smart App Control blocks the app either way, #697)
               macOS           Intel Mac? Get the CLI with this command:   (install.sh has no Intel desktop app)
               Linux           Other Linux? Use the command; arm64 gets the CLI.
               unknown OS      Or with a command:
             No manifest: the commands alone, as above.
    Line     Then run `pl up` · Other ways to install (→ docs /install/)
             With an installer on show, "After the command, run `pl up`" instead.
  Visual: "Real run, replayed": a recorded OpenCode thread on a two-file sample repo. The
  prompt, the ls -la ask, the answer and checkout.js lines 2-4, all verbatim from the run's
  transcript. While the ask waits: "Your turn: allow it" beside [Allow once], whose bar
  runs down until the replay allows it itself.

Agents
  H2:   Bring the agents you have.
  Line: Each one keeps its own sign-in.
  Visual: one key per agent in site/src/lib/agents.ts, with the agent's own logo
  (@lobehub/icons-static-svg) on a light tile; the selected one shows how it signs
  in (its loginHint in providers/src/agent/<agent>/). "+ any ACP agent" → Settings → Agents
  → Add agent, as a local command.

Worktrees
  H2:   A worktree per thread.
  Line: Or your own checkout, when you choose it.
  Visual: toggle New worktree / Your checkout; the thread chip is the recorded run's title,
  "Checkout duplicate order send".

Pull requests
  H2:   It follows the pull request.
  Line: Reviews, checks and pushes reach the thread's agent.
  Visual: review · comment · check failed · push · check passed · merged

Alerts
  H2:   When an alert fires.
  Line: Your agent investigates and ranks what it finds.
  Link: Incident investigation → /use-cases/incident-investigation/
  Visual: three ranked rows: confirmed · supported · refuted (no numbers)

Facts strip
  Open source (→ GitHub) · Runs on your machine (→ docs/trust) · No account ·
  Never calls a model (→ docs/trust)

Closing
  H2:   Your agents are waiting.
  Buttons: [Install PrismaLens] (→ #install, the hero) · [Quick start] (→ docs /quickstart/)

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
