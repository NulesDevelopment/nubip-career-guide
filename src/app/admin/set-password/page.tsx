import { AdminSetPasswordForm } from "@/components/admin/AdminSetPasswordForm";

export const metadata = {
  title: "Встановити пароль",
};

export default function AdminSetPasswordPage() {
  return (
    <div className="mx-auto max-w-md space-y-6 py-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          Встановіть пароль
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Після запрошення задайте пароль для входу в адмінку.
        </p>
      </div>
      <AdminSetPasswordForm />
    </div>
  );
}
