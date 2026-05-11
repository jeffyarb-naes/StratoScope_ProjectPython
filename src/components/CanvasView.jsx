export default function CanvasView() {
  return (
    <section className="strato-card rounded-2xl p-6 min-h-[360px]">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-[#193B68]">Canvas Viewer</h2>
          <p className="text-sm text-[#64748B] mt-1">
            Pan, zoom, layer toggles, and annotations come after upload is stable.
          </p>
        </div>

        <div className="flex gap-2">
          <button className="rounded-xl bg-[#EAF2FF] px-4 py-2 text-sm font-black text-[#1479FF]">RGB</button>
          <button className="rounded-xl bg-white border border-[rgba(25,59,104,0.12)] px-4 py-2 text-sm font-black text-[#64748B]">Thermal</button>
        </div>
      </div>

      <div className="mt-6 h-[250px] rounded-2xl bg-[#EAF2FF] border border-[rgba(25,59,104,0.12)] flex items-center justify-center">
        <div className="text-center">
          <div className="text-lg font-black text-[#193B68]">Full-Site Canvas Area</div>
          <div className="text-sm text-[#64748B] mt-1">No images loaded yet</div>
        </div>
      </div>
    </section>
  );
}
