export default function SiteList() {
  const sites = [
    { name: "Phoenix Distribution Center", location: "Phoenix, AZ", images: 0, status: "Ready" },
    { name: "Mesa Fulfillment Roof", location: "Mesa, AZ", images: 0, status: "Draft" },
  ];

  return (
    <section className="strato-card rounded-2xl p-6">
      <h2 className="text-xl font-black text-[#193B68]">Inspection Sites</h2>
      <p className="text-sm text-[#64748B] mt-1">
        Create a site, upload RGB and thermal imagery, then review in canvas.
      </p>

      <div className="grid gap-4 mt-5">
        {sites.map((site) => (
          <div key={site.name} className="rounded-2xl border border-[rgba(25,59,104,0.12)] bg-white p-5 flex items-center justify-between">
            <div>
              <div className="text-lg font-black text-[#193B68]">{site.name}</div>
              <div className="text-sm text-[#64748B] mt-1">{site.location}</div>
            </div>

            <div className="flex items-center gap-4">
              <div className="text-right">
                <div className="text-sm font-black text-[#193B68]">{site.images}</div>
                <div className="text-xs text-[#64748B]">Images</div>
              </div>
              <span className="rounded-full bg-[#EAF2FF] px-3 py-1 text-xs font-black text-[#1479FF]">
                {site.status}
              </span>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
