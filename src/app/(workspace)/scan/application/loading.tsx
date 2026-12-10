export default function ApplicationScanLoading() {
  return (
    <div className="mx-auto w-full max-w-[1440px] space-y-4 px-4 py-6 md:px-6" aria-busy="true">
      <div className="h-6 w-44 animate-pulse rounded bg-[#0E1719]" />
      <div className="h-10 w-80 animate-pulse rounded bg-[#0E1719]" />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="cs-card h-96 animate-pulse lg:col-span-4" />
        <div className="cs-card h-96 animate-pulse lg:col-span-8" />
      </div>
    </div>
  );
}
