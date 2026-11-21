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

export type NodeStatus = "locked" | "open" | "in_progress" | "done" | "abandoned";

export type Focus = "low" | "medium" | "deep";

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

export type PickerCard = {
  node: GoalNode;
  goal: Goal;
  // Why it was suggested, e.g. "neglected 5 days" or "unlocks 2".
  reasons: string[];
};

// suggestion_id identifies this picker call, so starting a card can be linked back to it.
export type PickerResult = {
  suggestion_id: string;
  items: PickerCard[];
};

const API_URL = process.env.NEXT_PUBLIC_API_URL;
if (!API_URL) {
  throw new Error("NEXT_PUBLIC_API_URL is not set");
}

async function request<ResponseBody>(
  path: string,
  method: string = "GET",
  body?: unknown,
): Promise<ResponseBody> {
  const response = await fetch(`${API_URL}/api${path}`, {
    method,
    headers: body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!response.ok) {
    // Unhandled errors have no JSON body, and FastAPI's own validation errors send detail as a list.
    const errorBody = await response.json().catch(() => null);
    const detail = errorBody?.detail;
    throw new Error(
      typeof detail === "string" ? detail : `Request failed with status ${response.status}`,
    );
  }
  // A 204 has no body to parse.
  return response.status === 204 ? (undefined as ResponseBody) : response.json();
}

export function listGoals(): Promise<Goal[]> {
  return request("/goals");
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

export function completeNode(nodeId: string): Promise<GoalNode> {
  return request(`/nodes/${nodeId}/complete`, "POST");
}

export function deleteNode(nodeId: string): Promise<void> {
  return request(`/nodes/${nodeId}`, "DELETE");
}

export function pick(
  focus: Focus,
  minutesAvailable: number,
  avoidGoalIds: string[],
): Promise<PickerResult> {
  return request("/picker", "POST", {
    focus,
    minutes_available: minutesAvailable,
    avoid_goal_ids: avoidGoalIds,
  });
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
