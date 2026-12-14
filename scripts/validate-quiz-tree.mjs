/**
 * Валідатор дерева опитувальника факультету.
 * Перевіряє: усі nextId існують; усі programIds — реальні програми;
 * кожен результат досяжний зі старту; глибина гілок = 6;
 * dual-результати (1–2 programIds) узгоджені з даними кафедр.
 *
 * Запуск: npm run validate:quiz
 *         npm run validate:quiz -- it
 */
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");
const facultySlug = process.argv[2] ?? "it";

async function main() {
  const { createJiti } = require("jiti");
  const jiti = createJiti(import.meta.url, {
    alias: { "@": path.join(root, "src") },
  });

  const quiz = jiti(
    path.join(root, `src/data/faculties/${facultySlug}/quiz.ts`),
  ).default;
  const departments = jiti(
    path.join(root, `src/data/faculties/${facultySlug}/departments.ts`),
  ).default;

  /** @type {Map<string, string>} programId → departmentId */
  const programDept = new Map();
  for (const d of departments) {
    for (const p of d.programs) {
      programDept.set(p.id, d.id);
    }
  }
  const programIds = new Set(programDept.keys());
  const errors = [];
  const warnings = [];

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

  const reachable = new Set();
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

  /** Глибина = кількість питань на шляху від start до result. */
  function pathQuestionCounts(nodeId, depth, seen, out) {
    if (seen.has(nodeId)) return;
    const nextSeen = new Set(seen);
    nextSeen.add(nodeId);
    const n = quiz.nodes[nodeId];
    if (!n) return;
    if (n.type === "result") {
      out.push(depth);
      return;
    }
    for (const a of n.answers) {
      pathQuestionCounts(a.nextId, depth + 1, nextSeen, out);
    }
  }

  const depths = [];
  pathQuestionCounts(quiz.startId, 0, new Set(), depths);
  const uniqueDepths = [...new Set(depths)].sort((a, b) => a - b);
  const maxDepth = uniqueDepths.length ? Math.max(...uniqueDepths) : 0;
  const minDepth = uniqueDepths.length ? Math.min(...uniqueDepths) : 0;

  if (maxDepth !== 6 || minDepth !== 6) {
    errors.push(
      `Очікувана глибина рівно 6 питань на кожному шляху; зараз min=${minDepth}, max=${maxDepth}`,
    );
  }

  // Кожна гілка q3_* має рівно 2 результати (single + dual / dual-order).
  const branchStarts = [
    "q3_f2",
    "q3_f3",
    "q3_f7",
    "q3_f5",
    "q3_f6",
    "q3_econ",
  ];
  for (const bid of branchStarts) {
    if (!quiz.nodes[bid]) {
      errors.push(`Очікуваний старт гілки "${bid}" відсутній`);
      continue;
    }
    const branchResults = new Set();
    const bstack = [bid];
    const bseen = new Set();
    while (bstack.length) {
      const id = bstack.pop();
      if (!id || bseen.has(id) || !quiz.nodes[id]) continue;
      bseen.add(id);
      const n = quiz.nodes[id];
      if (n.type === "result") {
        branchResults.add(id);
      } else {
        for (const a of n.answers) bstack.push(a.nextId);
      }
    }
    if (branchResults.size < 2) {
      warnings.push(
        `Гілка "${bid}" має лише ${branchResults.size} результат(ів)`,
      );
    }
  }

  console.log(`Факультет: ${facultySlug}`);
  console.log(`Вузлів: ${nodeIds.length} (результатів: ${resultIds.length})`);
  console.log(`Глибина шляхів: ${uniqueDepths.join(", ") || "—"}`);
  console.log(`Програм у даних: ${programIds.size}`);
  console.log("\nРезультати → програми (кафедри):");
  for (const id of resultIds.sort()) {
    const n = quiz.nodes[id];
    const mapping = (n.programIds ?? [])
      .map((pid) => {
        const dept = programDept.get(pid);
        return `${pid}${dept ? ` @ ${dept}` : " ⚠?"}`;
      })
      .join(" + ");
    const depts = new Set(
      (n.programIds ?? []).map((pid) => programDept.get(pid)).filter(Boolean),
    );
    const kind =
      (n.programIds?.length ?? 0) <= 1
        ? "single"
        : depts.size === 1
          ? "same-dept dual"
          : "cross-dept dual";
    console.log(`  ${id}: ${mapping} [${kind}]`);
  }

  if (warnings.length) {
    console.log("\nПопередження:");
    for (const w of warnings) console.log(`  ⚠ ${w}`);
  }
  if (errors.length) {
    console.log("\nПомилки:");
    for (const e of errors) console.log(`  ✖ ${e}`);
    process.exit(1);
  }
  console.log("\n✔ Дерево валідне");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
