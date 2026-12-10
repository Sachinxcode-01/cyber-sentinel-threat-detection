export default function ImageScanLoading() {
  return (
    <div className="mx-auto w-full max-w-6xl space-y-4 px-4 py-6 md:px-6" aria-busy="true">
      <div className="h-6 w-40 animate-pulse rounded bg-[#0E1719]" />
      <div className="h-10 w-72 animate-pulse rounded bg-[#0E1719]" />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="cs-card h-64 animate-pulse lg:col-span-3" />
        <div className="cs-card h-64 animate-pulse lg:col-span-5" />
        <div className="cs-card h-64 animate-pulse lg:col-span-4" />
      </div>
      <div className="cs-card h-40 animate-pulse" />
    </div>
  );
}
