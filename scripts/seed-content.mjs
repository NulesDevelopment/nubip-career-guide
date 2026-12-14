/**
 * Засіває faculties / departments / programs / quiz з локальних TS-файлів у Supabase.
 *
 * Потрібно: .env.local з SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY
 * і виконаний supabase/schema-content.sql
 *
 * Запуск: node --env-file=.env.local scripts/seed-content.mjs
 *         node --env-file=.env.local scripts/seed-content.mjs it
 */
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { readFileSync, existsSync } from "node:fs";

const require = createRequire(import.meta.url);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");
const facultySlug = process.argv[2] ?? "it";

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

const url = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Потрібні SUPABASE_URL і SUPABASE_SERVICE_ROLE_KEY");
  process.exit(1);
}

async function sb(pathname, { method = "GET", body, prefer } = {}) {
  const headers = {
    apikey: key,
    Authorization: `Bearer ${key}`,
    "Content-Type": "application/json",
  };
  if (prefer) headers.Prefer = prefer;
  const res = await fetch(`${url}/rest/v1/${pathname}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }
  if (!res.ok) {
    throw new Error(`${method} ${pathname} → ${res.status}: ${text}`);
  }
  return data;
}

async function main() {
  const { createJiti } = require("jiti");
  const jiti = createJiti(import.meta.url, {
    alias: { "@": path.join(root, "src") },
  });

  const info = jiti(
    path.join(root, `src/data/faculties/${facultySlug}/faculty.ts`),
  ).default;
  const departments = jiti(
    path.join(root, `src/data/faculties/${facultySlug}/departments.ts`),
  ).default;
  const quiz = jiti(
    path.join(root, `src/data/faculties/${facultySlug}/quiz.ts`),
  ).default;

  console.log(`Сід факультету «${info.slug}»…`);

  await sb("faculties", {
    method: "POST",
    prefer: "resolution=merge-duplicates,return=minimal",
    body: {
      slug: info.slug,
      name: info.name,
      short_name: info.shortName,
      description: info.description,
      dean: info.dean,
      founded_note: info.foundedNote,
      scale: info.scale,
      alumni: info.alumni,
      research_areas: info.researchAreas,
      facilities: info.facilities,
      mobility: info.mobility,
      contacts: info.contacts,
      applicant_links: info.applicantLinks,
      sort_order: 0,
    },
  });

  let sortDept = 0;
  for (const d of departments) {
    await sb("departments", {
      method: "POST",
      prefer: "resolution=merge-duplicates,return=minimal",
      body: {
        id: d.id,
        faculty_slug: info.slug,
        name: d.name,
        description: d.description,
        sort_order: sortDept++,
      },
    });

    let sortProg = 0;
    for (const p of d.programs) {
      await sb("programs", {
        method: "POST",
        prefer: "resolution=merge-duplicates,return=minimal",
        body: {
          id: p.id,
          department_id: d.id,
          code: p.code,
          name: p.name,
          anchor: p.anchor,
          specialty_title: p.specialtyTitle ?? null,
          qualification: p.qualification ?? null,
          guarantor: p.guarantor ?? null,
          short_description: p.shortDescription,
          sections: p.sections,
          sort_order: sortProg++,
        },
      });
    }
  }

  // Видалити старі ревізії факультету і створити published + draft
  const existing = await sb(
    `quiz_revisions?faculty_slug=eq.${encodeURIComponent(info.slug)}&select=id`,
  );
  for (const rev of existing ?? []) {
    await sb(`quiz_revisions?id=eq.${rev.id}`, { method: "DELETE" });
  }

  async function insertRevision(status) {
    const rows = await sb("quiz_revisions", {
      method: "POST",
      prefer: "return=representation",
      body: {
        faculty_slug: info.slug,
        status,
        start_node_id: quiz.startId,
        label: status === "published" ? "Початкова публікація (seed)" : "Чернетка (seed)",
        published_at: status === "published" ? new Date().toISOString() : null,
      },
    });
    const revision = Array.isArray(rows) ? rows[0] : rows;
    const nodes = Object.values(quiz.nodes).map((node) => {
      if (node.type === "question") {
        return {
          revision_id: revision.id,
          id: node.id,
          type: "question",
          question_text: node.text,
          options: node.answers.map((a) => ({
            text: a.text,
            nextId: a.nextId,
            ...(a.branchLabel ? { branchLabel: a.branchLabel } : {}),
          })),
          result_program_ids: null,
          explanation: null,
        };
      }
      return {
        revision_id: revision.id,
        id: node.id,
        type: "result",
        question_text: null,
        options: [],
        result_program_ids: node.programIds,
        explanation: node.explanation,
      };
    });
    // batch insert
    await sb("quiz_nodes", {
      method: "POST",
      prefer: "return=minimal",
      body: nodes,
    });
    return revision.id;
  }

  const publishedId = await insertRevision("published");
  const draftId = await insertRevision("draft");

  console.log("✔ faculties / departments / programs оновлено");
  console.log(`✔ quiz published=${publishedId}`);
  console.log(`✔ quiz draft=${draftId}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
