export default function HistoryLoading() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6 md:px-6">
      <div className="mb-6 h-8 w-48 animate-pulse rounded bg-[#0B1113]" />
      <div className="mb-4 h-10 w-full max-w-xs animate-pulse rounded bg-[#0B1113]" />
      <div className="space-y-2">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div key={i} className="h-14 animate-pulse rounded-lg border border-[#1C292B] bg-[#0B1113]" />
        ))}
      </div>
    </div>
  );
}
