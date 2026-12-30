export type Goal = {
  id: string;
  title: string;
  description: string;
  color: string;
  weekly_min_minutes: number;
  target_date: string | null;
  archived: boolean;
};

export type GoalFields = Omit<Goal, "id" | "archived">;

export type NodeStatus = "locked" | "open" | "in_progress" | "done" | "archived";

export type Focus = "low" | "medium" | "deep";

export type TimeDriftReason = "estimate_off" | "slow";

export type GoalNode = {
  id: string;
  slug: string;
  goal_id: string;
  parent_id: string | null;
  title: string;
  description: string;
  done_criteria: string;
  optional: boolean;
  score: number;
  required_open_score: number | null;
  est_minutes: number;
  focus: Focus;
  tags: string[];
  status: NodeStatus;
  abandon_count: number;
  consumed_minutes: number;
  time_drift_reason: TimeDriftReason | null;
  // A test this node must pass before it's done; passed_at stays null until then.
  required_test: { knowledge_test_id: string; passed_at: string | null } | null;
};

export type NewNode = Pick<
  GoalNode,
  | "slug"
  | "goal_id"
  | "parent_id"
  | "title"
  | "description"
  | "done_criteria"
  | "optional"
  | "score"
  | "est_minutes"
  | "focus"
  | "tags"
>;

export type NodeChanges = Partial<
  Pick<
    GoalNode,
    | "title"
    | "description"
    | "done_criteria"
    | "parent_id"
    | "optional"
    | "score"
    | "est_minutes"
    | "focus"
    | "tags"
    | "required_open_score"
  >
>;

// prerequisite_node_id must be done before node_id can open.
export type Prerequisite = {
  id: string;
  node_id: string;
  prerequisite_node_id: string;
};

// Prerequisites include links to and from nodes in other goals.
export type GoalTree = {
  goal: Goal;
  nodes: GoalNode[];
  prerequisites: Prerequisite[];
};

// The numbers behind a card's score; goal_days_idle is capped at 7.
export type ScoreBreakdown = {
  score: number;
  // Draw from what the app has learned about this kind of node at this time of day; 0.5 is neutral.
  bandit_sample: number;
  // 0.8 to 1.2: how often nodes of this focus get finished at this time of day; 1.0 is neutral.
  best_hours_factor: number;
  // 0 to 1: how much an upcoming interview needs this node; 0 without one.
  interview_boost: number;
  goal_days_idle: number;
  goal_minutes_last_week: number;
  nodes_brought_closer: number;
};

export type PickerCard = {
  node: GoalNode;
  goal: Goal;
  // The estimate scaled by how long the user usually takes on this kind of node.
  calibrated_minutes: number;
  // Why it was suggested, e.g. "neglected 5 days" or "unlocks 2".
  reasons: string[];
  score_breakdown: ScoreBreakdown;
};

// suggestion_id identifies this picker call, so starting a card can be linked back to it.
export type PickerResult = {
  suggestion_id: string;
  // How many nodes fit the focus and minutes, before cards were chosen.
  candidate_count: number;
  items: PickerCard[];
};

export type WorkSessionOutcome = "done" | "partial" | "abandoned";

// minutes, logged_at and outcome stay empty while the timer is running.
export type WorkSession = {
  id: string;
  node_id: string;
  goal_id: string;
  minutes: number | null;
  logged_at: string | null;
  outcome: WorkSessionOutcome | null;
  note: string;
  focus_at_start: Focus | null;
  suggestion_id: string | null;
  // Only set when the timer was used.
  timer: { started_at: string; ended_at: string | null } | null;
};

export type ActiveWorkSession = {
  work_session: WorkSession;
  node: GoalNode;
};

export type WorkSessionFinish = {
  outcome: WorkSessionOutcome;
  minutes: number;
  note: string;
  time_drift_reason: TimeDriftReason | null;
};

// Goals and nodes created in the same changeset are referred to by keys like "$n1";
// anywhere else an op points at one, the value is an existing id or such a key.
export type CreateGoalOperation = { op: "create_goal"; key: string } & GoalFields;

export type CreateNodeOperation = {
  op: "create_node";
  key: string;
  goal: string;
  parent: string | null;
  slug: string;
  title: string;
  description: string;
  done_criteria: string;
  optional: boolean;
  score: number;
  est_minutes: number;
  focus: Focus;
  tags: string[];
  required_open_score: number | null;
};

export type UpdateNodeOperation = { op: "update_node"; node: string; changes: NodeChanges };

export type PrerequisiteOperation = {
  op: "add_prerequisite" | "remove_prerequisite";
  node: string;
  prerequisite_node: string;
};

export type ArchiveNodeOperation = { op: "archive_node"; node: string };

export type ChangesetOperation =
  | CreateGoalOperation
  | CreateNodeOperation
  | UpdateNodeOperation
  | PrerequisiteOperation
  | ArchiveNodeOperation;

export type ChangesetStatus = "pending" | "accepted" | "rejected";

// A batch of roadmap changes, applied all at once or not at all.
export type Changeset = {
  id: string;
  source: "user" | "mcp" | "llm";
  summary: string;
  ops: ChangesetOperation[];
  status: ChangesetStatus;
  created_at: string;
  decided_at: string | null;
};

export type QuestionType = "mcq" | "short" | "explain";

// A question as the test taker sees it, without answers or rubric.
export type TestQuestion = {
  id: string;
  node_id: string;
  type: QuestionType;
  prompt: string;
  difficulty: number;
  choices: string[] | null;
};

export type Question = TestQuestion & {
  correct_choice: number | null;
  accepted_answers: string[] | null;
  rubric: string | null;
};

export type KnowledgeTest = {
  id: string;
  scope: "node" | "review";
  // Null for a review test.
  root_node_id: string | null;
  node_ids: string[];
  question_ids: string[];
  pass_mark: number;
  created_at: string;
};

export type KnowledgeTestDetail = {
  knowledge_test: KnowledgeTest;
  questions: TestQuestion[];
};

export type QuestionResult = {
  question_id: string;
  answer: string;
  // 0 to 1; null while an explain answer waits for a grade.
  score: number | null;
  feedback: string;
};

export type Attempt = {
  id: string;
  knowledge_test_id: string;
  results: QuestionResult[];
  submitted_at: string;
  // Set once every answer has a grade; score is 0 to 100.
  grade: { score: number; passed: boolean; graded_at: string } | null;
  grading_error: string | null;
};

export type AttemptDetail = {
  attempt: Attempt;
  knowledge_test: KnowledgeTest;
  questions: { question: Question; node_title: string; result: QuestionResult }[];
  weakest_nodes: { id: string; slug: string; title: string }[];
};

// The last 7 days on this device, oldest first; score is days worked out of 7, 0 to 1.
export type Consistency = {
  days: { date: string; worked: boolean }[];
  score: number;
};

export type HourBucket = "morning" | "afternoon" | "evening" | "night";

export type GoalReadiness = {
  // 0 to 100; null when the goal has no required nodes.
  readiness: number | null;
  coverage: number;
  mastery: number;
  // Held at 60 until the goal's top-level required tests are passed.
  capped: boolean;
};

// A goal with its recent activity; days_idle is capped at 7, archived nodes aren't counted.
export type GoalOverview = {
  goal: Goal;
  days_idle: number;
  minutes_last_week: number;
  open_nodes: number;
  done_nodes: number;
  total_nodes: number;
  readiness: GoalReadiness | null;
};

// When the goal's boss nodes are likely to be done, from simulating the user's recent pace.
export type GoalForecast = {
  goal_id: string;
  remaining_minutes: number;
  // Half and 80% of the simulations finish by these dates; null when over two years away.
  median_date: string | null;
  date_80_percent: string | null;
  // The goal's own target, or else the next interview that needs one of its nodes.
  target_date: string | null;
  // Set when target_date is an interview.
  interview_company: string | null;
  // 0 to 1; null without a target date.
  probability_by_target: number | null;
  // False while there's under a week of history, so the pace is assumed.
  uses_own_pace: boolean;
};

export type StatsOverview = {
  consistency: Consistency;
  goals: { goal: Goal; readiness: GoalReadiness | null; calibration_multiplier: number | null }[];
  calibration: { goal_title: string; focus: Focus; multiplier: number; finished_nodes: number }[];
  estimate_accuracy: { finished_nodes: number; estimate_off: number };
  best_hours: {
    focus: Focus;
    hour_bucket: HourBucket;
    sessions: number;
    completion_rate: number | null;
    factor: number;
  }[];
  best_hours_min_sessions: number;
  nodes_to_split: GoalNode[];
};

export type Interview = {
  id: string;
  company: string;
  round_date: string;
  jd_text: string;
  // Best match first; match is 0 to 1.
  matches: { node_id: string; match: number; reason: string }[];
  // The app's tag and title matching, or the user's assistant over MCP.
  matched_by: "heuristic" | "assistant";
  created_at: string;
};

export type InterviewFields = Pick<Interview, "company" | "round_date" | "jd_text">;

export type InterviewDetail = {
  interview: Interview;
  matched_nodes: { node: GoalNode; goal: Goal; match: number; reason: string }[];
};

export type DueReview = {
  node: GoalNode;
  review_state: { due_at: string; last_review_at: string | null };
};

export type EvidenceKind = "commit" | "url" | "note" | "test";

export type Evidence = {
  id: string;
  node_id: string;
  kind: EvidenceKind;
  url: string | null;
  // The note, the link's label, the commit's first line or the test's result.
  text: string;
  // Only set for a test.
  attempt_id: string | null;
  created_at: string;
};

// Only Claude for now; the backend's catalog decides which providers and models there are.
export type LlmProvider = "anthropic";

export type LlmModel = {
  id: string;
  name: string;
  description: string;
  input_usd_per_million: number;
  output_usd_per_million: number;
};

export type LlmProviderInfo = {
  id: LlmProvider;
  // What its models are known as, e.g. "Claude".
  name: string;
  company: string;
  api_key_placeholder: string;
  // Cheapest first.
  models: LlmModel[];
};

// The saved API key itself never leaves the backend; only its last characters do.
export type UserSettings = {
  llm_provider: LlmProvider;
  llm_model: string;
  llm_providers: LlmProviderInfo[];
  // For the current provider.
  has_llm_api_key: boolean;
  llm_api_key_hint: string | null;
  llm_monthly_cap_usd: number;
  llm_spend_this_month_usd: number;
};

// llm_api_key null removes the current provider's key.
export type UserSettingsUpdate = {
  llm_provider?: LlmProvider;
  llm_model?: string;
  llm_api_key?: string | null;
  llm_monthly_cap_usd?: number;
};

export type UserStatus = "pending" | "approved" | "rejected";

export type User = {
  id: string;
  email: string;
  // A pending account waits for a superadmin's approval before it can log in.
  status: UserStatus;
  is_superadmin: boolean;
  created_at: string;
};

// Whether the assistant and GitHub are set up; their secrets are only shown when created.
export type Connections = {
  has_mcp_address: boolean;
  has_github_webhook: boolean;
  github_webhook_path: string;
};

const API_URL = process.env.NEXT_PUBLIC_API_URL;
if (!API_URL) {
  throw new Error("NEXT_PUBLIC_API_URL is not set");
}

// Kept in the browser, so a login lasts across visits until it expires or the user logs out.
export const LOGIN_TOKEN_KEY = "login-token";

function endLogin() {
  localStorage.removeItem(LOGIN_TOKEN_KEY);
  // A full page load, so no cached data or running queries outlive the login.
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
  window.location.assign("/login");
}

async function request<ResponseBody>(
  path: string,
  method: string = "GET",
  body?: unknown,
): Promise<ResponseBody> {
  // Lets the backend tell the time of day on this device, e.g. 330 in India.
  const headers: Record<string, string> = {
    "X-UTC-Offset-Minutes": String(-new Date().getTimezoneOffset()),
  };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  const loginToken = localStorage.getItem(LOGIN_TOKEN_KEY);
  if (loginToken) headers.Authorization = `Bearer ${loginToken}`;
  const response = await fetch(`${API_URL}/api${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  // Not logged in, or the login has ended. While logging in, it means a wrong email or password.
  if (response.status === 401 && path !== "/auth/log-in") endLogin();
  if (!response.ok) {
    // Unhandled errors have no JSON body.
    const errorBody = await response.json().catch(() => null);
    const detail = errorBody?.detail;
    throw new Error(
      typeof detail === "string" ? detail : `Request failed with status ${response.status}`,
    );
  }
  // A 204 has no body to parse.
  return response.status === 204 ? (undefined as ResponseBody) : response.json();
}

export function signUp(email: string, password: string): Promise<User> {
  return request("/auth/sign-up", "POST", { email, password });
}

export async function logIn(email: string, password: string): Promise<void> {
  const loggedIn = await request<{ token: string }>("/auth/log-in", "POST", { email, password });
  localStorage.setItem(LOGIN_TOKEN_KEY, loggedIn.token);
}

// Ends the login in this browser even if the backend can't be reached.
export async function logOut(): Promise<void> {
  await request("/auth/log-out", "POST").catch(() => null);
  endLogin();
}

export function getCurrentUser(): Promise<User> {
  return request("/auth/me");
}

// Logs out the user's other devices.
export function changePassword(currentPassword: string, newPassword: string): Promise<void> {
  return request("/auth/change-password", "POST", {
    current_password: currentPassword,
    new_password: newPassword,
  });
}

// Superadmin only; waiting accounts first.
export function listUsers(): Promise<User[]> {
  return request("/users");
}

export function approveUser(userId: string): Promise<User> {
  return request(`/users/${userId}/approve`, "POST");
}

export function rejectUser(userId: string): Promise<User> {
  return request(`/users/${userId}/reject`, "POST");
}

export function getConnections(): Promise<Connections> {
  return request("/connections");
}

// The full address for the user's assistant; any earlier one stops working.
export async function createMcpAddress(): Promise<string> {
  const { path } = await request<{ path: string }>("/connections/mcp-address", "POST");
  return `${API_URL}${path}`;
}

// Any earlier secret stops working.
export async function createGithubWebhookSecret(): Promise<string> {
  const { secret } = await request<{ secret: string }>("/connections/github-webhook", "POST");
  return secret;
}

export function githubWebhookUrl(connections: Connections): string {
  return `${API_URL}${connections.github_webhook_path}`;
}

export function listGoals(): Promise<Goal[]> {
  return request("/goals");
}

export function getGoalsOverview(): Promise<GoalOverview[]> {
  return request("/goals/overview");
}

export function createGoal(fields: GoalFields): Promise<Goal> {
  return request("/goals", "POST", fields);
}

export function updateGoal(goalId: string, changes: Partial<Omit<Goal, "id">>): Promise<Goal> {
  return request(`/goals/${goalId}`, "PATCH", changes);
}

export function deleteGoal(goalId: string): Promise<void> {
  return request(`/goals/${goalId}`, "DELETE");
}

export function getGoalTree(goalId: string): Promise<GoalTree> {
  return request(`/goals/${goalId}/tree`);
}

export function listNodes(): Promise<GoalNode[]> {
  return request("/nodes");
}

export function createNode(node: NewNode): Promise<GoalNode> {
  return request("/nodes", "POST", node);
}

export function updateNode(nodeId: string, changes: NodeChanges): Promise<GoalNode> {
  return request(`/nodes/${nodeId}`, "PATCH", changes);
}

export function removeRequiredTest(nodeId: string): Promise<GoalNode> {
  return request(`/nodes/${nodeId}/required-test`, "DELETE");
}

export function deleteNode(nodeId: string): Promise<void> {
  return request(`/nodes/${nodeId}`, "DELETE");
}

// skippedSuggestionId: the earlier suggestion whose best pick was just skipped, if it was.
export function pick(
  focus: Focus,
  minutesAvailable: number,
  avoidGoalIds: string[],
  skippedSuggestionId: string | null,
): Promise<PickerResult> {
  return request("/picker", "POST", {
    focus,
    minutes_available: minutesAvailable,
    avoid_goal_ids: avoidGoalIds,
    skipped_suggestion_id: skippedSuggestionId,
  });
}

export function getActiveWorkSession(): Promise<ActiveWorkSession | null> {
  return request("/work-sessions/active");
}

export function startWorkSession(
  nodeId: string,
  focusAtStart: Focus,
  suggestionId: string,
): Promise<WorkSession> {
  return request("/work-sessions/start", "POST", {
    node_id: nodeId,
    focus_at_start: focusAtStart,
    suggestion_id: suggestionId,
  });
}

export function endWorkSession(
  workSessionId: string,
  finish: WorkSessionFinish,
): Promise<WorkSession> {
  return request(`/work-sessions/${workSessionId}/end`, "POST", finish);
}

export function logWorkSession(nodeId: string, finish: WorkSessionFinish): Promise<WorkSession> {
  return request("/work-sessions/log", "POST", { node_id: nodeId, ...finish });
}

export function addPrerequisite(nodeId: string, prerequisiteNodeId: string): Promise<Prerequisite> {
  return request("/prerequisites", "POST", {
    node_id: nodeId,
    prerequisite_node_id: prerequisiteNodeId,
  });
}

export function removePrerequisite(nodeId: string, prerequisiteNodeId: string): Promise<void> {
  return request(
    `/prerequisites?node_id=${nodeId}&prerequisite_node_id=${prerequisiteNodeId}`,
    "DELETE",
  );
}

// The goal's roadmap as a changeset body, ready to import elsewhere.
export function exportGoal(goalId: string): Promise<unknown> {
  return request(`/goals/${goalId}/export`);
}

export function listChangesets(): Promise<Changeset[]> {
  return request("/changesets");
}

// The body comes from an imported file, so the backend checks its shape.
export function createChangeset(body: unknown): Promise<Changeset> {
  return request("/changesets", "POST", body);
}

export function getChangeset(changesetId: string): Promise<Changeset> {
  return request(`/changesets/${changesetId}`);
}

export function acceptChangeset(changesetId: string): Promise<Changeset> {
  return request(`/changesets/${changesetId}/accept`, "POST");
}

export function rejectChangeset(changesetId: string): Promise<Changeset> {
  return request(`/changesets/${changesetId}/reject`, "POST");
}

export function getUserSettings(): Promise<UserSettings> {
  return request("/settings");
}

export function updateUserSettings(changes: UserSettingsUpdate): Promise<UserSettings> {
  return request("/settings", "PATCH", changes);
}

// isGate makes it the test the node must pass before it's done.
export function startKnowledgeTest(
  nodeId: string,
  isGate: boolean = false,
): Promise<KnowledgeTestDetail> {
  return request("/knowledge-tests", "POST", { node_id: nodeId, is_gate: isGate });
}

export function getKnowledgeTest(knowledgeTestId: string): Promise<KnowledgeTestDetail> {
  return request(`/knowledge-tests/${knowledgeTestId}`);
}

// Answers by question id: the choice index for mcq, the text otherwise.
export function submitAttempt(
  knowledgeTestId: string,
  answers: Record<string, string>,
): Promise<AttemptDetail> {
  return request(`/knowledge-tests/${knowledgeTestId}/attempts`, "POST", { answers });
}

export function getAttempt(attemptId: string): Promise<AttemptDetail> {
  return request(`/knowledge-tests/attempts/${attemptId}`);
}

export function needsTestPass(node: GoalNode): boolean {
  return node.required_test !== null && node.required_test.passed_at === null;
}

// Finished nodes due for review, most overdue first.
export function listDueReviews(): Promise<DueReview[]> {
  return request("/reviews/due");
}

// Two questions on each of up to five due nodes.
export function startReviewTest(): Promise<KnowledgeTestDetail> {
  return request("/knowledge-tests/review", "POST", {});
}

export function getConsistency(): Promise<Consistency> {
  return request("/stats/consistency");
}

export function getStatsOverview(): Promise<StatsOverview> {
  return request("/stats/overview");
}

// Upcoming first, soonest at the top; then past ones.
export function listInterviews(): Promise<Interview[]> {
  return request("/interviews");
}

export function getInterview(interviewId: string): Promise<InterviewDetail> {
  return request(`/interviews/${interviewId}`);
}

export function createInterview(fields: InterviewFields): Promise<Interview> {
  return request("/interviews", "POST", fields);
}

export function updateInterview(interviewId: string, fields: InterviewFields): Promise<Interview> {
  return request(`/interviews/${interviewId}`, "PATCH", fields);
}

export function deleteInterview(interviewId: string): Promise<void> {
  return request(`/interviews/${interviewId}`, "DELETE");
}

// Newest first.
export function listEvidence(nodeId: string): Promise<Evidence[]> {
  return request(`/nodes/${nodeId}/evidence`);
}

// A link with text as its label, or a note when url is null.
export function addEvidence(nodeId: string, url: string | null, text: string): Promise<Evidence> {
  return request("/evidence", "POST", { node_id: nodeId, url, text });
}

export function deleteEvidence(evidenceId: string): Promise<void> {
  return request(`/evidence/${evidenceId}`, "DELETE");
}

// Only goals that still have a boss node to finish.
export function listForecasts(): Promise<GoalForecast[]> {
  return request("/stats/forecast");
}

// The user's chosen model, with their saved key, proposes smaller children as a pending changeset.
export function proposeSplit(nodeId: string): Promise<Changeset> {
  return request(`/nodes/${nodeId}/split-proposal`, "POST", {});
}
