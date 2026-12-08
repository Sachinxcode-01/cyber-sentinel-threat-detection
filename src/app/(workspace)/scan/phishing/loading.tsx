export default function PhishingScanLoading() {
  return (
    <div className="mx-auto w-full max-w-5xl space-y-4 px-4 py-6 md:px-6" aria-busy="true">
      <div className="h-6 w-40 animate-pulse rounded bg-[#0E1719]" />
      <div className="h-10 w-72 animate-pulse rounded bg-[#0E1719]" />
      <div className="cs-card h-48 animate-pulse" />
      <div className="cs-card h-36 animate-pulse" />
    </div>
  );
}
