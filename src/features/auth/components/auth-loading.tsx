export function AuthLoading() {
  return (
    <section
      aria-busy="true"
      aria-label="Loading authentication form"
      className="cs-card space-y-4 p-6 md:p-7"
    >
      <div className="space-y-2">
        <div className="h-6 w-40 animate-pulse rounded bg-[#142022]" />
        <div className="h-4 w-64 animate-pulse rounded bg-[#101A1C]" />
      </div>
      <div className="h-10 w-full animate-pulse rounded-lg bg-[#121F21]" />
      <div className="h-px w-full bg-[#182628]" />
      <div className="space-y-3">
        <div className="h-10 w-full animate-pulse rounded-lg bg-[#0B1416]" />
        <div className="h-10 w-full animate-pulse rounded-lg bg-[#0B1416]" />
        <div className="h-10 w-full animate-pulse rounded-lg bg-[#132E30]" />
      </div>
    </section>
  );
}
