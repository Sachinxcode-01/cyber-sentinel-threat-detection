export default function GlobalLoading() {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-[#020607] text-[#9A9E9F]">
      <div className="flex items-center gap-3 rounded-[10px] border border-[#1C292B] bg-[#0B1113] px-4 py-3 text-[12.5px]">
        <span className="h-2 w-2 animate-pulse rounded-full bg-[#19C0BA]" />
        <span>Initializing CyberSentinel workspace…</span>
      </div>
    </div>
  );
}
