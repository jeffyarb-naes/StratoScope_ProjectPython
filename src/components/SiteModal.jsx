import { useState } from "react";

export default function SiteModal({ onClose, onSave, initialSite }) {
  const [form, setForm] = useState({
    name: initialSite?.name || "",
    location: initialSite?.location || "",
  });

  function update(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  function submit(e) {
    e.preventDefault();
    if (!form.name.trim()) return;

    onSave({
      name: form.name.trim(),
      location: form.location.trim() || "Unknown Location",
    });
  }

  return (
    <div className="modal-backdrop">
      <form className="site-modal" onSubmit={submit}>
        <div className="modal-kicker">{initialSite ? "EDIT INSPECTION SITE" : "NEW INSPECTION SITE"}</div>

        <h2 className="modal-title">{initialSite ? "Edit Site Workspace" : "Create Site Workspace"}</h2>

        <p className="modal-copy">
          Add the inspection location. RGB and thermal images will attach to this site.
        </p>

        <div className="form-grid">
          <div className="form-field">
            <label>SITE NAME</label>
            <input
              autoFocus
              value={form.name}
              onChange={(e) => update("name", e.target.value)}
              placeholder="Example: Phoenix Distribution Center"
            />
          </div>

          <div className="form-field">
            <label>LOCATION</label>
            <input
              value={form.location}
              onChange={(e) => update("location", e.target.value)}
              placeholder="Example: Phoenix, AZ"
            />
          </div>
        </div>

        <div className="modal-actions">
          <button
            type="button"
            className="secondary-button"
            onClick={onClose}
          >
            Cancel
          </button>

          <button type="submit" className="primary-button">
            {initialSite ? "Save Changes" : "Create Site"}
          </button>
        </div>
      </form>
    </div>
  );
}
