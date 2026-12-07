export default function IntelligenceLoading() {
  return (
    <div className="mx-auto w-full max-w-6xl space-y-4 px-4 py-6 md:px-6" aria-busy="true">
      <div className="h-6 w-40 animate-pulse rounded bg-[#0E1719]" />
      <div className="h-10 w-64 animate-pulse rounded bg-[#0E1719]" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="cs-card h-24 animate-pulse" />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="cs-card h-36 animate-pulse" />
        ))}
      </div>
    </div>
  );
}
