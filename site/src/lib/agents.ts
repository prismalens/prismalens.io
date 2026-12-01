// The agents PrismaLens runs out of the box, with how each signs in. Copied from each
// agent's `loginHint` in prismalens/prismalens packages/@prismalens/providers/src/agent/;
// the PR that changes this list cites the file and line for every entry.
export type Agent = {
  name: string
  /** The agent's own mark: `<icon>.svg` (one colour) and, when it exists, `<icon>-color.svg` in @lobehub/icons-static-svg/icons (MIT). */
  icon: string
  /** A command to run, or plain words when the agent signs in another way. */
  signIn: string
  command: boolean
  /** The environment alternative. */
  or: string
}

export const agents: Agent[] = [
  { name: 'Claude Code', icon: 'claudecode', signIn: 'claude auth login', command: true, or: 'ANTHROPIC_API_KEY' },
  { name: 'Codex', icon: 'codex', signIn: 'codex login', command: true, or: 'OPENAI_API_KEY' },
  { name: 'OpenCode', icon: 'opencode', signIn: 'opencode auth login', command: true, or: 'a provider key' },
  { name: 'Gemini CLI', icon: 'geminicli', signIn: 'gemini', command: true, or: 'GEMINI_API_KEY' },
  { name: 'Cursor', icon: 'cursor', signIn: 'cursor-agent login', command: true, or: 'CURSOR_API_KEY' },
  { name: 'GitHub Copilot', icon: 'githubcopilot', signIn: 'copilot login', command: true, or: 'COPILOT_GITHUB_TOKEN' },
  { name: 'Antigravity', icon: 'antigravity', signIn: 'Google sign-in, in your browser', command: false, or: 'GEMINI_API_KEY' },
  { name: 'Kiro', icon: 'kiro', signIn: 'kiro-cli login', command: true, or: 'KIRO_API_KEY' },
  { name: 'Grok Build', icon: 'grok', signIn: 'grok login', command: true, or: 'XAI_API_KEY' },
  { name: 'Qwen Code', icon: 'qwen', signIn: 'A model set in qwen', command: false, or: 'OPENAI_API_KEY, OPENAI_MODEL and OPENAI_BASE_URL' },
  { name: 'goose', icon: 'goose', signIn: 'goose configure', command: true, or: 'GOOSE_PROVIDER and its key' },
  { name: 'deepagents', icon: 'langchain', signIn: 'ANTHROPIC_API_KEY', command: false, or: 'OPENAI_API_KEY' },
]
