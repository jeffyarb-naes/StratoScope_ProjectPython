export default function Topbar() {
  return (
    <header className="h-[76px] bg-white border-b border-[rgba(25,59,104,0.12)] px-8 flex items-center justify-between">
      <div>
        <div className="text-sm font-bold text-[#64748B]">Inspection Workflow</div>
        <h1 className="text-2xl font-black text-[#193B68]">Site Workspace</h1>
      </div>

      <button className="strato-primary-button rounded-xl px-5 py-3 text-sm font-black">
        New Site
      </button>
    </header>
  );
}
