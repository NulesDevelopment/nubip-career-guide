import type { QuizTree } from "@/data/types";

export type QuizValidationIssue = {
  level: "error" | "warning";
  message: string;
};

export type QuizValidationResult = {
  ok: boolean;
  errors: string[];
  warnings: string[];
  issues: QuizValidationIssue[];
  depthMin: number | null;
  depthMax: number | null;
  nodeCount: number;
  resultCount: number;
};

/**
 * Перевіряє цілісність дерева: переходи, programIds, досяжність, глибина.
 */
export function validateQuizTree(
  quiz: QuizTree,
  programIds: Set<string>,
  options?: { expectDepth?: number | null },
): QuizValidationResult {
  const expectDepth = options?.expectDepth ?? null;
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!quiz.startId || !quiz.nodes[quiz.startId]) {
    errors.push(`startId "${quiz.startId}" відсутній у nodes`);
  }

  const nodeIds = Object.keys(quiz.nodes);
  for (const id of nodeIds) {
    const node = quiz.nodes[id];
    if (node.id !== id) {
      errors.push(`Вузол ключ "${id}" ≠ node.id "${node.id}"`);
    }
    if (node.type === "question") {
      if (!node.answers?.length) {
        errors.push(`Питання "${id}" без відповідей`);
      }
      for (const [i, a] of (node.answers ?? []).entries()) {
        if (!a.nextId) {
          errors.push(`Питання "${id}" відповідь[${i}] без nextId`);
        } else if (!quiz.nodes[a.nextId]) {
          errors.push(
            `Питання "${id}" відповідь[${i}] → неіснуючий вузол "${a.nextId}"`,
          );
        }
        if (!a.text?.trim()) {
          errors.push(`Питання "${id}" відповідь[${i}] без тексту`);
        }
      }
    } else if (node.type === "result") {
      if (!node.programIds?.length) {
        errors.push(`Результат "${id}" без programIds`);
      }
      if ((node.programIds?.length ?? 0) > 2) {
        errors.push(`Результат "${id}" має >2 programIds`);
      }
      for (const pid of node.programIds ?? []) {
        if (!programIds.has(pid)) {
          errors.push(
            `Результат "${id}" посилається на невідому програму "${pid}"`,
          );
        }
      }
      if (!node.explanation?.trim()) {
        errors.push(`Результат "${id}" без explanation`);
      }
    } else {
      errors.push(`Вузол "${id}" має невідомий type`);
    }
  }

  const reachable = new Set<string>();
  const stack = [quiz.startId];
  while (stack.length) {
    const id = stack.pop();
    if (!id || reachable.has(id) || !quiz.nodes[id]) continue;
    reachable.add(id);
    const n = quiz.nodes[id];
    if (n.type === "question") {
      for (const a of n.answers) stack.push(a.nextId);
    }
  }

  for (const id of nodeIds) {
    if (!reachable.has(id)) {
      warnings.push(`Вузол "${id}" недосяжний зі startId`);
    }
  }

  const resultIds = nodeIds.filter((id) => quiz.nodes[id].type === "result");
  for (const id of resultIds) {
    if (!reachable.has(id)) {
      errors.push(`Результат "${id}" недосяжний зі старту`);
    }
  }

  const depths: number[] = [];
  function walk(nodeId: string, depth: number, seen: Set<string>) {
    if (seen.has(nodeId)) return;
    const nextSeen = new Set(seen);
    nextSeen.add(nodeId);
    const n = quiz.nodes[nodeId];
    if (!n) return;
    if (n.type === "result") {
      depths.push(depth);
      return;
    }
    for (const a of n.answers) walk(a.nextId, depth + 1, nextSeen);
  }
  if (quiz.nodes[quiz.startId]) {
    walk(quiz.startId, 0, new Set());
  }

  const depthMax = depths.length ? Math.max(...depths) : null;
  const depthMin = depths.length ? Math.min(...depths) : null;

  if (expectDepth != null && (depthMin !== expectDepth || depthMax !== expectDepth)) {
    errors.push(
      `Очікувана глибина рівно ${expectDepth} питань; зараз min=${depthMin}, max=${depthMax}`,
    );
  } else if (depthMin != null && depthMax != null && depthMin !== depthMax) {
    warnings.push(`Різна глибина шляхів: min=${depthMin}, max=${depthMax}`);
  }

  const issues: QuizValidationIssue[] = [
    ...errors.map((message) => ({ level: "error" as const, message })),
    ...warnings.map((message) => ({ level: "warning" as const, message })),
  ];

  return {
    ok: errors.length === 0,
    errors,
    warnings,
    issues,
    depthMin,
    depthMax,
    nodeCount: nodeIds.length,
    resultCount: resultIds.length,
  };
}
