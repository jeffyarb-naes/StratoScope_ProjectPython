export default function Sidebar() {
  const navItems = ["Sites", "Images", "Canvas", "Reports"];

  return (
    <aside className="w-[280px] min-h-screen bg-white border-r border-[rgba(25,59,104,0.12)] px-5 py-6">
      <div className="mb-8">
        <div className="text-xs font-black tracking-[0.28em] text-[#1479FF] uppercase">NAES</div>
        <div className="mt-2 text-2xl font-black text-[#193B68]">StratoSight Scope</div>
        <div className="mt-2 text-sm text-[#64748B]">RGB + Thermal inspection workspace</div>
      </div>

      <nav className="space-y-2">
        {navItems.map((item, index) => (
          <button
            key={item}
            className={[
              "w-full text-left rounded-xl px-4 py-3 text-sm font-bold transition",
              index === 0
                ? "bg-[#EAF2FF] text-[#1479FF] shadow-[0_0_0_1px_rgba(20,121,255,0.18),0_12px_30px_rgba(20,210,255,0.18)]"
                : "text-[#64748B] hover:bg-[#F3F7FD] hover:text-[#193B68]",
            ].join(" ")}
          >
            {item}
          </button>
        ))}
      </nav>
    </aside>
  );
}
