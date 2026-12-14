import type { QuizNode, QuizTree } from "@/data/types";

export function newNodeId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `n_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`;
}

export function nodeDisplayLabel(node: QuizNode | undefined): string {
  if (!node) return "Невідомий вузол";
  if (node.type === "question") {
    const t = node.text.trim();
    return t || "Питання без тексту";
  }
  const t = node.explanation.trim();
  if (t) return t.length > 80 ? `${t.slice(0, 80)}…` : t;
  return "Результат без пояснення";
}

/** Глибина (кількість питань від кореня); якщо кілька шляхів — мінімальна. */
export function computeMinDepths(tree: QuizTree): Map<string, number> {
  const depths = new Map<string, number>();
  const queue: { id: string; depth: number }[] = [
    { id: tree.startId, depth: 0 },
  ];

  while (queue.length) {
    const { id, depth } = queue.shift()!;
    const prev = depths.get(id);
    if (prev !== undefined && prev <= depth) continue;
    depths.set(id, depth);
    const node = tree.nodes[id];
    if (!node || node.type !== "question") continue;
    for (const a of node.answers) {
      queue.push({ id: a.nextId, depth: depth + 1 });
    }
  }
  return depths;
}

/**
 * Глибини в контексті гілки: від відповіді на розгалужувачі.
 * Предки (до форку) — з глобального обходу; піддерево гілки — від forkDepth+1.
 */
export function computeBranchDepths(
  tree: QuizTree,
  forkNodeId: string | null,
  answerIndex: number | null,
): Map<string, number> {
  const global = computeMinDepths(tree);
  if (forkNodeId == null || answerIndex == null) return global;

  const fork = tree.nodes[forkNodeId];
  if (!fork || fork.type !== "question") return global;
  const answer = fork.answers[answerIndex];
  if (!answer) return global;

  const forkDepth = global.get(forkNodeId) ?? 0;
  const merged = new Map(global);
  const queue: { id: string; depth: number }[] = [
    { id: answer.nextId, depth: forkDepth + 1 },
  ];

  const visited = new Set<string>();
  while (queue.length) {
    const { id, depth } = queue.shift()!;
    if (visited.has(id)) continue;
    visited.add(id);
    merged.set(id, depth);
    const node = tree.nodes[id];
    if (!node || node.type !== "question") continue;
    for (const a of node.answers) {
      queue.push({ id: a.nextId, depth: depth + 1 });
    }
  }

  return merged;
}

export function findPrimaryFork(tree: QuizTree): string | null {
  const order: string[] = [];
  const seen = new Set<string>();
  const q = [tree.startId];
  while (q.length) {
    const id = q.shift()!;
    if (seen.has(id)) continue;
    seen.add(id);
    order.push(id);
    const n = tree.nodes[id];
    if (n?.type === "question") {
      for (const a of n.answers) q.push(a.nextId);
    }
  }
  for (const id of order) {
    const n = tree.nodes[id];
    if (n?.type !== "question") continue;
    const nexts = new Set(n.answers.map((a) => a.nextId));
    if (n.answers.length >= 2 && nexts.size >= 2) return id;
  }
  return null;
}

export type BranchNavGroup = {
  label: string;
  forkNodeId: string;
  answerIndex: number;
  rootNextId: string;
};

export function listBranchGroups(tree: QuizTree): BranchNavGroup[] {
  const forkId = findPrimaryFork(tree);
  if (!forkId) return [];
  const fork = tree.nodes[forkId];
  if (!fork || fork.type !== "question") return [];

  return fork.answers.map((a, answerIndex) => ({
    label: a.branchLabel?.trim() || a.text.trim() || `Гілка ${answerIndex + 1}`,
    forkNodeId: forkId,
    answerIndex,
    rootNextId: a.nextId,
  }));
}

export function nodesInSubtree(
  tree: QuizTree,
  rootNextId: string,
): Set<string> {
  const out = new Set<string>();
  const q = [rootNextId];
  while (q.length) {
    const id = q.shift()!;
    if (out.has(id) || !tree.nodes[id]) continue;
    out.add(id);
    const n = tree.nodes[id];
    if (n.type === "question") {
      for (const a of n.answers) q.push(a.nextId);
    }
  }
  return out;
}

export function cloneTreeWithNewIds(
  source: QuizTree,
  defaultProgramId: string,
): QuizTree {
  const idMap = new Map<string, string>();
  for (const id of Object.keys(source.nodes)) {
    idMap.set(id, newNodeId());
  }
  const nodes: Record<string, QuizNode> = {};
  for (const [oldId, node] of Object.entries(source.nodes)) {
    const newId = idMap.get(oldId)!;
    if (node.type === "question") {
      nodes[newId] = {
        type: "question",
        id: newId,
        text: node.text,
        answers: node.answers.map((a) => ({
          text: a.text,
          nextId: idMap.get(a.nextId) ?? a.nextId,
          ...(a.branchLabel ? { branchLabel: a.branchLabel } : {}),
        })),
      };
    } else {
      nodes[newId] = {
        type: "result",
        id: newId,
        programIds: [defaultProgramId || ""],
        explanation: node.explanation,
      };
    }
  }
  return {
    startId: idMap.get(source.startId) ?? source.startId,
    nodes,
  };
}
