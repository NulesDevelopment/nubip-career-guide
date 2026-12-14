export function PageLoading() {
  return (
    <div className="animate-pulse space-y-4 py-6" aria-hidden>
      <div className="h-4 w-32 rounded bg-muted" />
      <div className="h-10 w-2/3 max-w-md rounded bg-muted" />
      <div className="h-24 w-full max-w-xl rounded bg-muted" />
    </div>
  );
}
