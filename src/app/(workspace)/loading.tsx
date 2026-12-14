export default function WorkspaceLoading() {
  return (
    <div
      className="mx-auto w-full max-w-6xl space-y-4 px-4 py-6 md:px-6"
      aria-busy="true"
      aria-label="Loading CyberSentinel view"
    >
      <div className="cs-skeleton-shimmer h-5 w-36 rounded" />
      <div className="cs-skeleton-shimmer h-9 w-72 max-w-full rounded" />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((idx) => (
          <div key={idx} className="cs-card cs-skeleton-shimmer h-32" />
        ))}
      </div>
      <div className="cs-card cs-skeleton-shimmer h-48" />
    </div>
  );
}
