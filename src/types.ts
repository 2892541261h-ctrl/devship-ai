// ============================================================
// DevShip AI - Core Type Definitions
// ============================================================

// --- CLI Options ---
export interface GlobalOptions {
  path: string;
}

export interface DoctorOptions {
  path: string;
}

// --- Doctor Report Types ---
export type CheckStatus = 'PASS' | 'FAIL' | 'WARN' | 'SKIP';

export interface CheckResult {
  name: string;
  status: CheckStatus;
  message: string;
  suggestion?: string;
  duration?: number; // ms
}

export interface CommandResult {
  command: string;
  exitCode: number | null;
  stdout: string;
  stderr: string;
  duration: number; // ms
  timedOut?: boolean;
}

export interface DoctorReport {
  projectPath: string;
  timestamp: string;
  projectType: string;
  packageManager: string;
  checks: CheckResult[];
  commandResults: Record<string, CommandResult>;
  errorSummary: string[];
  healthScore: number;
  rawLogSummary: string;
}

// --- Project Detection ---
export interface ProjectInfo {
  type: string;
  hasPackageJson: boolean;
  hasReadme: boolean;
  hasLicense: boolean;
  hasEnvExample: boolean;
  packageManager: string;
  scripts: Record<string, string>;
}

// --- Script Detection ---
export interface ScriptInfo {
  hasBuild: boolean;
  buildScript: string;
  hasTest: boolean;
  testScript: string;
  hasDev: boolean;
  devScript: string;
}

// --- Polish Options ---
export interface PolishOptions {
  path: string;
  force?: boolean;
}

// --- Launch Check Options ---
export interface LaunchCheckOptions {
  path: string;
}

// --- Template Types ---
export interface IdeaTemplate {
  oneLiner: string;
  targetUsers: string[];
  painPoints: string[];
  mvpFeatures: string[];
  techStack: string[];
  roadmap: string[];
}

// ============================================================
// Agent Types (新增)
// ============================================================

export type AgentType = 'codex' | 'custom';

export type IntentType = 'run_agent' | 'compare_agents' | 'review_run' | 'doctor';

export type RunMode = 'read_only' | 'review' | 'mutate';

export interface AgentConfig {
  name: string;
  type: AgentType;
  enabled: boolean;
  command: string;
  args: string[];
  supportsNonInteractive: boolean;
  fallbackMode: 'none' | 'task_file';
  cwdMode: 'workspace' | 'current';
  description?: string;
}

export interface AgentsConfig {
  agents: AgentConfig[];
}

// --- DevShip Command Package (GPT 大脑输出格式) ---
export interface DevShipCommandPackage {
  schemaVersion: 'devship.command.v1';
  commandId: string;
  intent: IntentType;
  agent?: string;
  workspace: string;
  task: string;
  mode: RunMode;
  timeoutSeconds: number;
  requiresApproval: boolean;
  riskLevel: 'low' | 'medium' | 'high';
  compareAgents?: string[];
  reviewerAgent?: string;
  reviewRunId?: string;
}

// --- Run Result ---
export interface AgentRunResult {
  runId: string;
  agent: string;
  command: string;
  args: string[];
  exitCode: number | null;
  stdout: string;
  stderr: string;
  duration: number;
  timedOut: boolean;
  status: 'success' | 'failed' | 'timeout' | 'manual_required' | 'agent_not_found' | 'agent_unavailable' | 'dry_run';
  taskFile?: string;
  errorMessage?: string;
}

// --- Compare Result ---
export interface CompareResult {
  compareId: string;
  agents: string[];
  results: Record<string, AgentRunResult>;
  reportPath: string;
}

// --- Review Result ---
export interface ReviewResult {
  reviewId: string;
  reviewer: string;
  targetRunId: string;
  result: AgentRunResult;
  reportPath: string;
}

// --- Runs Index Entry ---
export type RunType = 'run' | 'ingest' | 'compare' | 'review' | 'agent-test';

export interface RunIndexEntry {
  runId: string;
  type: RunType;
  agent: string;
  workspace: string;
  mode: string;
  taskSummary: string;
  startedAt: string;
  endedAt: string;
  success: boolean;
  status: string;
  reportPath: string;
  gptReturnPath: string;
}
