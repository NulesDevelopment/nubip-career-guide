import type { QuizTree } from "@/data/types";

/** Максимальна кількість питань від старту до будь-якого результату. */
export function getMaxQuizDepth(quiz: QuizTree): number {
  const visited = new Set<string>();

  function walk(nodeId: string, depth: number): number {
    if (visited.has(nodeId)) return depth;
    visited.add(nodeId);

    const node = quiz.nodes[nodeId];
    if (!node || node.type === "result") return depth;

    let max = depth + 1;
    for (const answer of node.answers) {
      max = Math.max(max, walk(answer.nextId, depth + 1));
    }
    return max;
  }

  return Math.max(1, walk(quiz.startId, 0));
}
