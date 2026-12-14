/**
 * Валідатор дерева опитувальника.
 * За замовчуванням читає draft з Supabase; --file — зі старих TS-файлів.
 *
 * npm run validate:quiz
 * npm run validate:quiz -- it
 * npm run validate:quiz -- it --file
 */
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { readFileSync, existsSync } from "node:fs";

const require = createRequire(import.meta.url);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");

const args = process.argv.slice(2);
const useFile = args.includes("--file");
const facultySlug = args.find((a) => !a.startsWith("--")) ?? "it";

function loadEnv() {
  const envPath = path.join(root, ".env.local");
  if (!existsSync(envPath)) return;
  for (const line of readFileSync(envPath, "utf8").split("\n")) {
    if (!line || line.startsWith("#") || !line.includes("=")) continue;
    const i = line.indexOf("=");
    const k = line.slice(0, i).trim();
    const v = line.slice(i + 1).trim();
    if (!process.env[k]) process.env[k] = v;
  }
}

loadEnv();

async function main() {
  const { createJiti } = require("jiti");
  const jiti = createJiti(import.meta.url, {
    alias: { "@": path.join(root, "src") },
  });

  let quiz;
  let programIds;
  let source;

  if (useFile) {
    quiz = jiti(
      path.join(root, `src/data/faculties/${facultySlug}/quiz.ts`),
    ).default;
    const departments = jiti(
      path.join(root, `src/data/faculties/${facultySlug}/departments.ts`),
    ).default;
    programIds = new Set();
    for (const d of departments) {
      for (const p of d.programs) programIds.add(p.id);
    }
    source = "files";
  } else {
    const repo = jiti(path.join(root, "src/lib/content/repository.ts"));
    const faculty = await repo.fetchFacultyBundle(facultySlug, "draft");
    if (!faculty) {
      throw new Error(
        `Немає draft для «${facultySlug}» у БД. Спочатку schema-content.sql і npm run seed:content`,
      );
    }
    quiz = faculty.quiz;
    programIds = new Set();
    for (const d of faculty.departments) {
      for (const p of d.programs) programIds.add(p.id);
    }
    source = "supabase:draft";
  }

  const { validateQuizTree } = jiti(
    path.join(root, "src/lib/quiz-validate.ts"),
  );
  const result = validateQuizTree(quiz, programIds, { expectDepth: 6 });

  console.log(`Факультет: ${facultySlug} (${source})`);
  console.log(
    `Вузлів: ${result.nodeCount} (результатів: ${result.resultCount})`,
  );
  console.log(`Глибина: min=${result.depthMin}, max=${result.depthMax}`);

  if (result.warnings.length) {
    console.log("\nПопередження:");
    for (const w of result.warnings) console.log(`  ⚠ ${w}`);
  }
  if (result.errors.length) {
    console.log("\nПомилки:");
    for (const e of result.errors) console.log(`  ✖ ${e}`);
    process.exit(1);
  }
  console.log("\n✔ Дерево валідне");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
