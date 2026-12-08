export default function WorkspaceLoading() {
  return (
    <div
      className="mx-auto w-full max-w-6xl space-y-4 px-4 py-6 md:px-6"
      aria-busy="true"
      aria-label="Loading CyberSentinel view"
    >
      <div className="h-5 w-36 animate-pulse rounded bg-[#0E1719]" />
      <div className="h-9 w-72 max-w-full animate-pulse rounded bg-[#0E1719]" />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((idx) => (
          <div key={idx} className="cs-card h-32 animate-pulse" />
        ))}
      </div>
      <div className="cs-card h-48 animate-pulse" />
    </div>
  );
}
