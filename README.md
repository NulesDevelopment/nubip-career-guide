# НУБіП Career Guide

Профорієнтаційний сайт для абітурієнтів НУБіП: опис спеціальностей факультету, коротке дерево рішень і рекомендація 1–2 спеціальностей з листом на пошту.

**Стек:** Next.js (App Router, TypeScript, Tailwind) · Supabase · Resend · деплой на Vercel (або інший Node-хостинг).

## Швидкий старт

```bash
npm install
cp .env.example .env.local
# заповніть змінні середовища
npm run dev
```

Відкрийте [http://localhost:3000](http://localhost:3000).

### База даних

1. Створіть проєкт у [Supabase](https://supabase.com).
2. Виконайте SQL з `supabase/schema.sql` у SQL Editor.
3. Додайте `SUPABASE_URL` і `SUPABASE_SERVICE_ROLE_KEY` у `.env.local`.

### Листи

1. Створіть акаунт у [Resend](https://resend.com).
2. Додайте `RESEND_API_KEY` і `RESEND_FROM_EMAIL`.

### Статистика

```
GET /api/stats?token=<STATS_SECRET_TOKEN>
```

Відповідь: `{ "total": N, "byFaculty": { "it": N, ... } }`.

## Додати новий факультет

Створіть папку `src/data/faculties/<slug>/` з трьома файлами:

| Файл | Зміст |
|------|--------|
| `faculty.ts` | `export default` опис факультету (`slug`, `name`, …) |
| `specialties.ts` | масив спеціальностей |
| `quiz.ts` | дерево питань / результатів |

Код **автоматично сканує** директорію — реєструвати факультет у коді не потрібно. `slug` у `faculty.ts` має збігатися з назвою папки.

Плейсхолдерні тексти позначайте `[ПЛЕЙСХОЛДЕР]`.

## Маршрути

| URL | Опис |
|-----|------|
| `/` | Список факультетів |
| `/faculties/[slug]` | Спеціальності + кнопка тесту |
| `/faculties/[slug]/specialties/[id]` | Сторінка спеціальності |
| `/faculties/[slug]/quiz` | Опитувальник |
| `POST /api/quiz/submit` | Збереження + лист (клієнт шле лише `resultNodeId`) |
| `GET /api/stats` | Аналітика за секретним токеном |

## Безпека результату тесту

Клієнт надсилає лише `resultNodeId` (і шлях відповідей для аналітики). Текст пояснення та ID спеціальностей сервер бере з довіреної конфігурації в `quiz.ts`, щоб результат не можна було підмінити через DevTools.

## Що поза MVP

- Повноцінна авторизація / ролі (таблиця `profiles` уже в схемі)
- ШІ-асистент
- Візуальна адмінка
- Фічери лише від Vercel (KV / Postgres / Blob) — навмисно не використовуються
