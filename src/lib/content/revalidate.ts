import { revalidatePath, revalidateTag } from "next/cache";

/** Скидає кеш контенту факультету після збереження в адмінці. */
export function revalidateFacultyContent(facultySlug: string) {
  revalidateTag("faculties", "max");
  revalidateTag(`faculty:${facultySlug}`, "max");
  revalidatePath("/");
  revalidatePath(`/faculties/${facultySlug}`);
  revalidatePath(`/faculties/${facultySlug}/quiz`);
  revalidatePath(`/faculties/${facultySlug}`, "layout");
}
