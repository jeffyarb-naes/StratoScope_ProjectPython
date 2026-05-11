export default function ImageGallery() {
  return (
    <section className="strato-card rounded-2xl p-6">
      <h2 className="text-xl font-black text-[#193B68]">Image Gallery</h2>
      <p className="text-sm text-[#64748B] mt-1">
        RGB and thermal upload comes next.
      </p>

      <div className="mt-5 grid grid-cols-3 gap-4">
        {[1, 2, 3].map((item) => (
          <div key={item} className="h-32 rounded-2xl border border-dashed border-[rgba(25,59,104,0.22)] bg-[#EAF2FF] flex items-center justify-center text-sm font-bold text-[#64748B]">
            Image Slot
          </div>
        ))}
      </div>
    </section>
  );
}
