// The agents PrismaLens runs out of the box, with how each signs in. Copied from each
// agent's `loginHint` in prismalens/prismalens packages/@prismalens/providers/src/agent/;
// the PR that changes this list cites the file and line for every entry.
export type Agent = {
  name: string
  /** A command to run, or plain words when the agent signs in another way. */
  signIn: string
  command: boolean
  /** The environment alternative. */
  or: string
}

export const agents: Agent[] = [
  { name: 'Claude Code', signIn: 'claude auth login', command: true, or: 'ANTHROPIC_API_KEY' },
  { name: 'Codex', signIn: 'codex login', command: true, or: 'OPENAI_API_KEY' },
  { name: 'OpenCode', signIn: 'opencode auth login', command: true, or: 'a provider key' },
  { name: 'Gemini CLI', signIn: 'gemini', command: true, or: 'GEMINI_API_KEY' },
  { name: 'Cursor', signIn: 'cursor-agent login', command: true, or: 'CURSOR_API_KEY' },
  { name: 'GitHub Copilot', signIn: 'copilot login', command: true, or: 'COPILOT_GITHUB_TOKEN' },
  { name: 'Antigravity', signIn: 'Google sign-in, in your browser', command: false, or: 'GEMINI_API_KEY' },
  { name: 'Kiro', signIn: 'kiro-cli login', command: true, or: 'KIRO_API_KEY' },
  { name: 'Grok Build', signIn: 'grok login', command: true, or: 'XAI_API_KEY' },
  { name: 'Qwen Code', signIn: 'A model set in qwen', command: false, or: 'OPENAI_API_KEY' },
  { name: 'goose', signIn: 'goose configure', command: true, or: 'GOOSE_PROVIDER' },
  { name: 'deepagents', signIn: 'ANTHROPIC_API_KEY', command: false, or: 'OPENAI_API_KEY' },
]
