import { Resend } from "resend";

export type EmailProgramLink = {
  code: string;
  name: string;
  shortDescription: string;
  departmentName: string;
  /** Абсолютний URL сторінки кафедри (з якорем програми, якщо треба) */
  href: string;
};

function getResend(): Resend {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    throw new Error("Відсутній RESEND_API_KEY у змінних середовища");
  }
  return new Resend(apiKey);
}

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

/** Базовий URL сайту для абсолютних посилань у листах. */
export function getSiteOrigin(fallbackOrigin?: string): string {
  const fromEnv = process.env.SITE_URL?.replace(/\/$/, "");
  if (fromEnv) return fromEnv;
  if (fallbackOrigin) return fallbackOrigin.replace(/\/$/, "");
  return "http://localhost:3000";
}

export async function sendQuizResultEmail(params: {
  to: string;
  name: string;
  facultyName: string;
  programs: EmailProgramLink[];
  explanation: string;
}): Promise<void> {
  const from = process.env.RESEND_FROM_EMAIL;
  if (!from) {
    throw new Error("Відсутній RESEND_FROM_EMAIL у змінних середовища");
  }

  const greeting = `Вітаємо, ${escapeHtml(params.name)}!`;

  const programBlocks = params.programs
    .map(
      (p) => `
      <h3 style="margin:16px 0 8px;color:#14532d;">
        ${escapeHtml(p.code)} — ${escapeHtml(p.name)}
      </h3>
      <p style="margin:0 0 6px;color:#334155;line-height:1.5;">
        ${escapeHtml(p.shortDescription)}
      </p>
      <p style="margin:0 0 4px;font-size:14px;color:#475569;">
        ${escapeHtml(p.departmentName)}
      </p>
      <p style="margin:0;">
        <a href="${escapeHtml(p.href)}"
           style="color:#14532d;font-weight:600;text-decoration:underline;">
          Перейти на сторінку кафедри →
        </a>
      </p>`,
    )
    .join("");

  const html = `
    <div style="font-family:Georgia,serif;max-width:560px;margin:0 auto;color:#0f172a;">
      <p style="font-size:18px;">${greeting}</p>
      <p style="line-height:1.6;">
        Дякуємо за проходження профорієнтаційного тесту на факультеті
        <strong>${escapeHtml(params.facultyName)}</strong>.
      </p>
      <p style="line-height:1.6;background:#f0fdf4;padding:12px 16px;border-radius:8px;">
        ${escapeHtml(params.explanation)}
      </p>
      <h2 style="margin-top:28px;font-size:20px;color:#14532d;">
        Рекомендовані програми
      </h2>
      ${programBlocks}
      <p style="margin-top:32px;font-size:13px;color:#64748b;">
        НУБіП — кар'єрний гід для абітурієнтів
      </p>
    </div>
  `;

  const resend = getResend();
  const { error } = await resend.emails.send({
    from,
    to: params.to,
    subject: `Результат тесту: ${params.facultyName}`,
    html,
  });

  if (error) {
    throw new Error(`Resend: ${error.message}`);
  }
}
