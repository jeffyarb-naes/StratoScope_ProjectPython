import "./index.css";
import { useEffect, useRef, useState } from "react";
import SiteModal from "./components/SiteModal";
import * as exifr from "exifr";

const IMAGE_DB_NAME = "stratosight-image-db";
const IMAGE_STORE_NAME = "images";

function openImageDb() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(IMAGE_DB_NAME, 1);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(IMAGE_STORE_NAME)) {
        db.createObjectStore(IMAGE_STORE_NAME);
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function saveImageBlob(imageId, file) {
  const db = await openImageDb();

  return new Promise((resolve, reject) => {
    const tx = db.transaction(IMAGE_STORE_NAME, "readwrite");
    tx.objectStore(IMAGE_STORE_NAME).put(file, imageId);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function loadImageBlob(imageId) {
  const db = await openImageDb();

  return new Promise((resolve, reject) => {
    const tx = db.transaction(IMAGE_STORE_NAME, "readonly");
    const request = tx.objectStore(IMAGE_STORE_NAME).get(imageId);

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function Sidebar({ activeSection, setActiveSection }) {
  return (
    <aside className="sidebar">
      <div className="brand-kicker">NAES</div>
      <div className="brand-title">StratoSight Scope</div>
      <div className="brand-subtitle">RGB + Thermal inspection workspace</div>

      <nav className="nav">
        <button
          className={`nav-button ${
            activeSection === "Dashboard" ? "active" : ""
          }`}
          onClick={() => setActiveSection("Dashboard")}
        >
          Dashboard
        </button>

        <button
          className={`nav-button ${activeSection === "Images" ? "active" : ""}`}
          onClick={() => setActiveSection("Images")}
        >
          Images
        </button>

        <button
          className={`nav-button ${activeSection === "Canvas" ? "active" : ""}`}
          onClick={() => setActiveSection("Canvas")}
        >
          Canvas
        </button>

        <button
          className={`nav-button ${activeSection === "Reports" ? "active" : ""}`}
          onClick={() => setActiveSection("Reports")}
        >
          Reports
        </button>
      </nav>
    </aside>
  );
}

function Topbar({ onCreateSite }) {
  return (
    <header className="topbar">
      <div>
        <div className="topbar-label">Inspection Workflow</div>
        <div className="topbar-title">Site Workspace</div>
      </div>

      <button className="primary-button" onClick={onCreateSite}>
        New Site
      </button>
    </header>
  );
}

function SiteList({ sites, activeSiteId, setActiveSiteId, onEditSite, onDeleteSite }) {
  return (
    <section className="card">
      <h2 className="card-title">Inspection Sites</h2>
      <p className="card-copy">
        Select a site, then upload RGB and thermal inspection imagery.
      </p>

      <div className="site-list">
        {sites.map((site) => (
          <div
            key={site.id}
            className={activeSiteId === site.id ? "site-row active-site" : "site-row"}
            onClick={() => setActiveSiteId(site.id)}
          >
            <div>
              <div className="site-name">{site.name}</div>
              <div className="site-location">{site.location}</div>
              {activeSiteId === site.id && (
                <div className="active-site-marker">
                  <span className="active-site-marker-dot" />
                  Active Workspace
        
          
        </div>
              )}
            </div>

            <div className="site-meta">
              <div>
                <div className="meta-number">{site.images.length}</div>
                <div className="meta-label">Images</div>
              </div>
              <div className="pill">{site.status}</div>

              <div className="site-row-actions">
                <button
                  type="button"
                  className="small-action-button"
                  onClick={(event) => {
                    event.stopPropagation();
                    onEditSite(site);
                  }}
                >
                  Edit
                </button>

                <button
                  type="button"
                  className="small-action-button danger"
                  onClick={(event) => {
                    event.stopPropagation();
                    onDeleteSite(site.id);
                  }}
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function ImageGallery({ site, onImagesChange, onPreviewImage }) {
  const [dragActive, setDragActive] = useState(false);
  const inputRef = useRef(null);

  
  function handleDrag(e) {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  }

  function handleDrop(e) {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files) {
      addFiles(e.dataTransfer.files);
    }
  }

async function addFiles(fileList) {
  const files = Array.from(fileList || []).filter((file) =>
  file.type.startsWith("image/")
);

if (files.length === 0) return;
    const newImages = await Promise.all(
    files.map(async (file) => {
      const id = `${Date.now()}-${Math.random()}`;

      await saveImageBlob(id, file);

      let gps = null;

      try {
        gps = await exifr.gps(file);
      } catch (error) {
        console.warn("No GPS metadata found:", file.name, error);
      }

      return {
      id,
      name: file.name,
      type: /_T(?=\.[^.]+$)/i.test(file.name)
        ? "Thermal"
        : "RGB",
      url: URL.createObjectURL(file),
      storedLocally: true,
      gpsLat: gps?.latitude ?? null,
      gpsLng: gps?.longitude ?? null,
      gpsAltitude: gps?.altitude ?? null,
      x: Math.random() * 200 - 100,
      y: Math.random() * 200 - 100,
      onCanvas: false,
      width: 220,
    };
  })
);

onImagesChange([...site.images, ...newImages]);
  }

  function toggleImageType(imageId) {
    const nextImages = site.images.map((image) =>
      image.id === imageId
        ? { ...image, type: image.type === "RGB" ? "Thermal" : "RGB" }
        : image
    );

    onImagesChange(nextImages);
  }

  function addImageToCanvas(imageId) {
    const nextImages = site.images.map((image, index) =>
      image.id === imageId
        ? {
            ...image,
            onCanvas: true,
            x: image.x ?? ((index % 3) * 260 - 360),
            y: image.y ?? (Math.floor(index / 3) * 190 - 130),
          }
        : image
    );

    onImagesChange(nextImages);
  }

  function deleteImage(imageId) {
    const nextImages = site.images.filter((image) => image.id !== imageId);
    onImagesChange(nextImages);
  }

  return (
    <section className="card">
      <h2 className="card-title">Image Gallery</h2>
      <p className="card-copy">
        Upload inspection images for <strong>{site.name}</strong>. Toggle each image between RGB and Thermal.
      </p>

      <div
        className={dragActive ? "upload-zone drag-active" : "upload-zone"}
        onClick={() => inputRef.current?.click()}
        onDragEnter={handleDrag}
        onDragOver={handleDrag}
        onDragLeave={handleDrag}
        onDrop={handleDrop}
      >
        <div className="upload-title">Upload RGB / Thermal Images</div>
        <div className="upload-sub">Drag and Drop or Click to select multiple image files.</div>
      </div>

      <input
        ref={inputRef}
        hidden
        type="file"
        accept="image/*"
        multiple
        onChange={(event) => addFiles(event.target.files)}
      />

      {site.images.length === 0 ? (
        <div className="empty-gallery">
          No images uploaded yet. Add RGB and thermal files here before building the canvas view.
        </div>
      ) : (
        <div className="thumb-grid">
          {site.images.map((image) => (
            <div
              className="thumb-card"
              key={image.id}
              draggable
              onDragStart={(event) => {
                event.dataTransfer.setData("text/plain", image.id);
                event.dataTransfer.effectAllowed = "copy";
              }}
            >
              <img src={image.url} alt={image.name} onClick={() => onPreviewImage(image)} />

              <div className="thumb-footer">
                <div className="thumb-name" title={image.name}>
                  {image.name}
                </div>

                <div className="thumb-actions">
                  <button
                    className="tag-button"
                    type="button"
                    onClick={() => toggleImageType(image.id)}
                  >
                    {image.type}
                  </button>

                  <button
                    className="add-canvas-button"
                    type="button"
                    onClick={() => addImageToCanvas(image.id)}
                  >
                    {image.onCanvas ? "On Canvas" : "Add"}
                  </button>

                  <button
                    className="delete-image-button"
                    type="button"
                    onClick={() => deleteImage(image.id)}
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))}

          
        </div>
      )}
    </section>
  );
}

function CanvasView({ site, onImagesMove, onAnnotationsChange, overlayPair, setOverlayPair, onOpenLargeCanvas }) {
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [panStart, setPanStart] = useState(null);
  const [dragItem, setDragItem] = useState(null);
  const [resizeItem, setResizeItem] = useState(null);
  const [layer, setLayer] = useState("All");
  const [pinMode, setPinMode] = useState(false);
  const [drawMode, setDrawMode] = useState(false);
  const [draftDrawing, setDraftDrawing] = useState(null);
  const [annotationModal, setAnnotationModal] = useState(null);
  const [activeAnnotationId, setActiveAnnotationId] = useState(null);
  const [gpsScale, setGpsScale] = useState(1);
  const [gpsXScale, setGpsXScale] = useState(1);
  const [thermalOpacity, setThermalOpacity] = useState(0.55);
  const canvasImages = site.images.filter((image) => image.onCanvas);
  
  const visibleImages = canvasImages.filter((image) => {
    if (layer === "All") return true;
    return image.type === layer;
  });

  const rgbCount = site.images.filter((image) => image.type === "RGB").length;
  const thermalCount = site.images.filter((image) => image.type === "Thermal").length;

  const overlayRgb = site.images.find((image) => String(image.id) === String(overlayPair?.rgbId));
  const overlayThermal = site.images.find((image) => String(image.id) === String(overlayPair?.thermalId));
  const hasOverlayPair = Boolean(overlayRgb && overlayThermal);

  function zoomIn() {
    setZoom((value) => Math.min(2.5, Number((value + 0.15).toFixed(2))));
  }

  function zoomOut() {
    setZoom((value) => Math.max(0.45, Number((value - 0.15).toFixed(2))));
  }

  function resetCanvas() {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }

  function startCanvasPan(event) {
    if (pinMode || drawMode) return;
    if (event.target.closest(".canvas-image-card")) return;
    if (event.target.closest(".canvas-overlay-stack")) return;
    if (event.target.closest(".annotation-pin")) return;

    setPanStart({
      mouseX: event.clientX,
      mouseY: event.clientY,
      panX: pan.x,
      panY: pan.y,
    });
  }

  function startImageDrag(event, image) {
    event.preventDefault();
    event.stopPropagation();

    setDragItem({
      kind: "image",
      id: image.id,
      mouseX: event.clientX,
      mouseY: event.clientY,
      startX: image.x || 0,
      startY: image.y || 0,
    });
  }

  function startOverlayDrag(event) {
    event.preventDefault();
    event.stopPropagation();

    setDragItem({
      kind: "overlay",
      mouseX: event.clientX,
      mouseY: event.clientY,
      startX: overlayPair?.x ?? 40,
      startY: overlayPair?.y ?? 40,
    });
  }

  function startImageResize(event, image) {
    event.preventDefault();
    event.stopPropagation();

    setResizeItem({
      kind: "image",
      id: image.id,
      mouseX: event.clientX,
      startWidth: image.width || 220,
    });
  }

  function startOverlayResize(event) {
    event.preventDefault();
    event.stopPropagation();

    setResizeItem({
      kind: "overlay",
      mouseX: event.clientX,
      startWidth: overlayPair?.width ?? 320,
    });
  }

  function movePointer(event) {
    if (draftDrawing) return;

    if (resizeItem?.kind === "overlay") {
      const dx = (event.clientX - resizeItem.mouseX) / zoom;
      const nextWidth = Math.max(180, Math.min(900, resizeItem.startWidth + dx));

      setOverlayPair((prev) => ({
        ...prev,
        width: nextWidth,
      }));

      return;
    }

    if (resizeItem?.kind === "image") {
      const dx = (event.clientX - resizeItem.mouseX) / zoom;
      const nextWidth = Math.max(120, Math.min(720, resizeItem.startWidth + dx));

      const nextImages = site.images.map((image) =>
        image.id === resizeItem.id ? { ...image, width: nextWidth } : image
      );

      onImagesMove(nextImages);
      return;
    }

    if (dragItem?.kind === "overlay") {
      const dx = (event.clientX - dragItem.mouseX) / zoom;
      const dy = (event.clientY - dragItem.mouseY) / zoom;

      setOverlayPair((prev) => ({
        ...prev,
        x: dragItem.startX + dx,
        y: dragItem.startY + dy,
      }));

      return;
    }

    if (dragItem?.kind === "image") {
      const dx = (event.clientX - dragItem.mouseX) / zoom;
      const dy = (event.clientY - dragItem.mouseY) / zoom;

      const nextImages = site.images.map((image) =>
        image.id === dragItem.id
          ? {
              ...image,
              x: dragItem.startX + dx,
              y: dragItem.startY + dy,
            }
          : image
      );

      onImagesMove(nextImages);
      return;
    }

    if (panStart) {
      setPan({
        x: panStart.panX + event.clientX - panStart.mouseX,
        y: panStart.panY + event.clientY - panStart.mouseY,
      });
    }
  }

  function stopPointer() {
    setDragItem(null);
    setResizeItem(null);
    setPanStart(null);
  }

  function handleCanvasDragOver(event) {
    event.preventDefault();
    event.dataTransfer.dropEffect = "copy";
  }

  function handleCanvasDrop(event) {
    event.preventDefault();

    const imageId = event.dataTransfer.getData("text/plain");
    if (!imageId) return;

    const stageRect = event.currentTarget.getBoundingClientRect();
    const dropX = (event.clientX - stageRect.left - stageRect.width / 2 - pan.x) / zoom;
    const dropY = (event.clientY - stageRect.top - stageRect.height / 2 - pan.y) / zoom;

    const nextImages = site.images.map((image) =>
      String(image.id) === String(imageId)
        ? {
            ...image,
            onCanvas: true,
            x: dropX - 110,
            y: dropY - 80,
          }
        : image
    );

    onImagesMove(nextImages);
  }

  function handleWheelZoom(event) {
    event.preventDefault();

    const direction = event.deltaY > 0 ? -1 : 1;
    const nextZoom = Math.max(
      0.45,
      Math.min(2.5, Number((zoom + direction * 0.08).toFixed(2)))
    );

    setZoom(nextZoom);
  }

  function getRelativePoint(event, element) {
    const rect = element.getBoundingClientRect();

    return {
      x: Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width)),
      y: Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height)),
    };
  }

  function startDrawing(event, targetImage) {
    if (!drawMode || !targetImage) return;

    event.preventDefault();
    event.stopPropagation();

    event.currentTarget.setPointerCapture?.(event.pointerId);

    const firstPoint = getRelativePoint(event, event.currentTarget);

    setDraftDrawing({
      id: Date.now(),
      kind: "freehand",
      imageId: targetImage.id,
      type: "Anomaly",
      severity: "Medium",
      note: "Outlined anomaly",
      points: [firstPoint],
    });
  }

  function continueDrawing(event) {
    if (!draftDrawing) return;

    event.preventDefault();
    event.stopPropagation();

    const nextPoint = getRelativePoint(event, event.currentTarget);

    setDraftDrawing((prev) =>
      prev
        ? {
            ...prev,
            points: [...prev.points, nextPoint],
          }
        : prev
    );
  }

  function finishDrawing(event) {
    if (!draftDrawing) return;

    event.preventDefault();
    event.stopPropagation();

    if ((draftDrawing.points || []).length < 3) {
      setDraftDrawing(null);
      return;
    }

    const nextAnnotations = [...(site.annotations || []), draftDrawing];
    onAnnotationsChange(nextAnnotations);
    setDraftDrawing(null);
  }

  function updateAnnotationDraft(field, value) {
    setAnnotationModal((prev) =>
      prev
        ? {
            ...prev,
            annotation: {
              ...prev.annotation,
              [field]: value,
            },
          }
        : prev
    );
  }

  function saveAnnotationDraft() {
    if (!annotationModal?.annotation) return;

    const cleanAnnotation = {
      ...annotationModal.annotation,
      note: annotationModal.annotation.note?.trim() || "Inspection annotation",
      type: annotationModal.annotation.type || "Observation",
      severity: annotationModal.annotation.severity || "Medium",
    };

    const nextAnnotations =
      annotationModal.mode === "edit"
        ? (site.annotations || []).map((annotation) =>
            annotation.id === cleanAnnotation.id ? cleanAnnotation : annotation
          )
        : [...(site.annotations || []), cleanAnnotation];

    onAnnotationsChange(nextAnnotations);
    setAnnotationModal(null);
    setPinMode(false);
  }

  function deleteAnnotation(event, annotationId) {
    event.preventDefault();
    event.stopPropagation();

    const confirmed = window.confirm("Delete this annotation?");
    if (!confirmed) return;

    const nextAnnotations = (site.annotations || []).filter(
      (annotation) => annotation.id !== annotationId
    );

    onAnnotationsChange(nextAnnotations);
    setAnnotationModal(null);
  }

  function editAnnotation(event, annotation) {
    event.preventDefault();
    event.stopPropagation();

    setAnnotationModal({
      mode: "edit",
      annotation: {
        type: annotation.kind === "freehand" ? "Anomaly" : "Observation",
        severity: "Medium",
        note: "",
        ...annotation,
      },
    });
  }

  function addAnnotationToTarget(event, targetImage) {
    if (!pinMode || !targetImage) return;

    event.preventDefault();
    event.stopPropagation();

    const offset = getRelativePoint(event, event.currentTarget);

    const nextAnnotation = {
      id: Date.now(),
      kind: "pin",
      imageId: targetImage.id,
      offsetX: offset.x,
      offsetY: offset.y,
      type: "Observation",
      severity: "Medium",
      note: "",
    };

    setAnnotationModal({
      mode: "create",
      annotation: nextAnnotation,
    });
  }

  function focusAnnotation(annotation) {
    setActiveAnnotationId(annotation.id);

    const linkedImage = site.images.find(
      (image) => String(image.id) === String(annotation.imageId)
    );

    if (!linkedImage) return;

    const imageX = linkedImage.x ?? -220;
    const imageY = linkedImage.y ?? -120;
    const imageWidth = linkedImage.width || 220;
    const imageHeight = 138;

    const targetX = imageX + (annotation.offsetX ?? annotation.points?.[0]?.x ?? 0.5) * imageWidth;
    const targetY = imageY + (annotation.offsetY ?? annotation.points?.[0]?.y ?? 0.5) * imageHeight;

    setPan({
      x: -targetX * zoom,
      y: -targetY * zoom,
    });
  }

function layoutImagesByGps() {
  const imagesWithGps = site.images.filter(
    (image) =>
      image.onCanvas &&
      typeof image.gpsLat === "number" &&
      typeof image.gpsLng === "number"
  );

  if (imagesWithGps.length < 2) {
    window.alert("Need at least two canvas images with GPS metadata for rough layout.");
    return;
  }

  const minLat = Math.min(...imagesWithGps.map((image) => image.gpsLat));
  const maxLat = Math.max(...imagesWithGps.map((image) => image.gpsLat));
  const minLng = Math.min(...imagesWithGps.map((image) => image.gpsLng));
  const maxLng = Math.max(...imagesWithGps.map((image) => image.gpsLng));

  const latRange = maxLat - minLat || 0.000001;
  const lngRange = maxLng - minLng || 0.000001;

  const layoutWidth = 760 * gpsScale * gpsXScale;
  const layoutHeight = 460 * gpsScale;

  const nextImages = site.images.map((image) => {
    if (
      !image.onCanvas ||
      typeof image.gpsLat !== "number" ||
      typeof image.gpsLng !== "number"
    ) {
      return image;
    }

    const normalizedX = (image.gpsLng - minLng) / lngRange;
    const normalizedY = (image.gpsLat - minLat) / latRange;

    return {
      ...image,
      x: normalizedX * layoutWidth - layoutWidth / 2,
      y: normalizedY * layoutHeight - layoutHeight / 2,
    };
  });

  onImagesMove(nextImages);
}

  function removeImageFromCanvas(event, imageId) {
    event.stopPropagation();

    const nextImages = site.images.map((image) =>
      image.id === imageId
        ? {
            ...image,
            onCanvas: false,
          }
        : image
    );

    onImagesMove(nextImages);
  }

  function pointString(points = []) {
    return points.map((point) => `${point.x * 100},${point.y * 100}`).join(" ");
  }

  function renderFreehandAnnotations(imageId) {
    const savedDrawings = (site.annotations || []).filter(
      (annotation) =>
        annotation.kind === "freehand" &&
        String(annotation.imageId) === String(imageId)
    );

    const drawings = draftDrawing && String(draftDrawing.imageId) === String(imageId)
      ? [...savedDrawings, draftDrawing]
      : savedDrawings;

    if (drawings.length === 0) return null;

    return (
      <svg className="freehand-layer" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid meet">
        {drawings.map((drawing) => (
          <polygon
            key={drawing.id}
            className={`freehand-path severity-${String(drawing.severity || "Medium").toLowerCase()}`}
            points={pointString(drawing.points)}
            onPointerDown={(event) => editAnnotation(event, drawing)}
          />
        ))}
      </svg>
    );
  }

  return (
    <section className="card">
      <div className="canvas-toolbar">
        <div>
          <h2 className="card-title">Canvas Viewer</h2>
          <p className="card-copy">
            {site.images.length} uploaded, {canvasImages.length} on canvas, {rgbCount} RGB, {thermalCount} Thermal.
          </p>
         {onOpenLargeCanvas && (
            <button
              className="compare-open-button"
              type="button"
              onClick={onOpenLargeCanvas}
            >
              Open Large Canvas View
            </button>
          )} 
        </div>

        <div className="canvas-actions">
          <button className={layer === "All" ? "toggle active" : "toggle"} onClick={() => setLayer("All")}>All</button>
          <button className={layer === "RGB" ? "toggle active" : "toggle"} onClick={() => setLayer("RGB")}>RGB</button>
          <button className={layer === "Thermal" ? "toggle active" : "toggle"} onClick={() => setLayer("Thermal")}>Thermal</button>
          <button className="canvas-control" onClick={zoomOut}>−</button>
          <button className="canvas-control" onClick={zoomIn}>+</button>
          <button className="canvas-control" onClick={resetCanvas}>Reset</button>
          <button className="canvas-control" onClick={layoutImagesByGps}>
            Layout by GPS
          </button>
          <label className="gps-scale-control">
            GPS Scale {gpsScale.toFixed(1)}x
            <input
              type="range"
              min="0.3"
              max="2.5"
              step="0.1"
              value={gpsScale}
              onChange={(event) => setGpsScale(Number(event.target.value))}
            />
          </label>
          <label className="gps-scale-control">
            X Scale {gpsXScale.toFixed(1)}x

            <input
              type="range"
              min="0.1"
              max="2.5"
              step="0.1"
              value={gpsXScale}
              onChange={(event) => setGpsXScale(Number(event.target.value))}
            />
          </label>
          <label className="gps-scale-control">
            Thermal Opacity {Math.round(thermalOpacity * 100)}%

            <input
              type="range"
              min="0.1"
              max="1"
              step="0.05"
              value={thermalOpacity}
              onChange={(event) => setThermalOpacity(Number(event.target.value))}
            />
          </label>
          <button
            className={pinMode ? "canvas-control pin-mode-active" : "canvas-control"}
            onClick={() => {
              setPinMode((value) => !value);
              setDrawMode(false);
            }}
          >
            {pinMode ? "Click Image" : "Add Pin"}
          </button>

          <button
            className={drawMode ? "canvas-control pin-mode-active" : "canvas-control"}
            onClick={() => {
              setDrawMode((value) => !value);
              setPinMode(false);
            }}
          >
            {drawMode ? "Draw On Image" : "Draw Anomaly"}
          </button>
        </div>
      </div>

      <div
        className="canvas-stage"
        onPointerDown={startCanvasPan}
        onPointerMove={movePointer}
        onPointerUp={stopPointer}
        onPointerCancel={stopPointer}
        onPointerLeave={stopPointer}
        onDragOver={handleCanvasDragOver}
        onDrop={handleCanvasDrop}
        onWheel={handleWheelZoom}
      >
        <div
          className="canvas-layer"
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
          }}
        >
          {visibleImages.map((image, index) => (
            <div
              className="canvas-image-card"
              key={image.id}
              style={{
                left: `${image.x ?? ((index % 3) * 260 - 360)}px`,
                top: `${image.y ?? (Math.floor(index / 3) * 190 - 130)}px`,
                width: `${image.width || 220}px`,
                cursor: drawMode || pinMode ? "crosshair" : "move",
                zIndex: image.type === "Thermal" ? 20 : 10,
              }}
              onPointerDown={(event) => {
                if (drawMode) {
                  startDrawing(event, image);
                  return;
                }

                if (pinMode) {
                  addAnnotationToTarget(event, image);
                  return;
                }

                startImageDrag(event, image);
              }}
              onPointerMove={continueDrawing}
              onPointerUp={finishDrawing}
              onPointerCancel={finishDrawing}
            >
              <img
                src={image.url}
                alt={image.name}
                draggable="false"
                style={{
                  opacity: image.type === "Thermal" ? thermalOpacity : 1,
                }}
              />

              {renderFreehandAnnotations(image.id)}

              {(site.annotations || [])
                .filter((annotation) =>
                  (!annotation.kind || annotation.kind === "pin") &&
                  String(annotation.imageId) === String(image.id)
                )
                .map((annotation, idx) => (
                  <div
                    className={`annotation-pin severity-${String(annotation.severity || "Medium").toLowerCase()} ${activeAnnotationId === annotation.id ? "active-annotation-pin" : ""}`}
                    key={annotation.id}
                    onPointerDown={(event) => editAnnotation(event, annotation)}
                    title="Click to edit annotation"
                    style={{
                      left: `${(annotation.offsetX ?? 0.5) * 100}%`,
                      top: `${(annotation.offsetY ?? 0.5) * 100}%`,
                    }}
                  >
                    <span className="annotation-pin-label">{idx + 1}</span>
                    <div className="annotation-tooltip">{annotation.note}</div>
                  </div>
                ))}

              <button
                className="canvas-remove-button"
                type="button"
                title="Remove from canvas"
                onClick={(event) => removeImageFromCanvas(event, image.id)}
              >
                ×
              </button>

              <button
                className="canvas-resize-handle"
                type="button"
                title="Resize image"
                onPointerDown={(event) => startImageResize(event, image)}
              />
            </div>
          ))}

          {hasOverlayPair && (
            <div
              className="canvas-overlay-stack"
              style={{
                left: `${overlayPair?.x ?? 40}px`,
                top: `${overlayPair?.y ?? 40}px`,
                width: `${overlayPair?.width ?? 320}px`,
                cursor: drawMode || pinMode ? "crosshair" : "move",
              }}
              onPointerDown={(event) => {
                if (drawMode) {
                  startDrawing(event, overlayThermal);
                  return;
                }

                if (pinMode) {
                  addAnnotationToTarget(event, overlayThermal);
                  return;
                }

                startOverlayDrag(event);
              }}
              onPointerMove={continueDrawing}
              onPointerUp={finishDrawing}
              onPointerCancel={finishDrawing}
            >
              <img src={overlayRgb.url} alt={overlayRgb.name} draggable="false" />

              <img
                className="canvas-overlay-thermal"
                src={overlayThermal.url}
                alt={overlayThermal.name}
                draggable="false"
                style={{
                  opacity: overlayPair?.opacity ?? 0.5,
                  pointerEvents: "none",
                }}
              />

              {renderFreehandAnnotations(overlayThermal.id)}

              {(site.annotations || [])
                .filter((annotation) =>
                  (!annotation.kind || annotation.kind === "pin") &&
                  String(annotation.imageId) === String(overlayThermal.id)
                )
                .map((annotation, idx) => (
                  <div
                    className={`annotation-pin severity-${String(annotation.severity || "Medium").toLowerCase()} ${activeAnnotationId === annotation.id ? "active-annotation-pin" : ""}`}
                    key={annotation.id}
                    onPointerDown={(event) => editAnnotation(event, annotation)}
                    title="Click to edit annotation"
                    style={{
                      left: `${(annotation.offsetX ?? 0.5) * 100}%`,
                      top: `${(annotation.offsetY ?? 0.5) * 100}%`,
                    }}
                  >
                    <span className="annotation-pin-label">{idx + 1}</span>
                    <div className="annotation-tooltip">{annotation.note}</div>
                  </div>
                ))}

              <button
                className="overlay-resize-handle"
                type="button"
                title="Resize overlay"
                onPointerDown={startOverlayResize}
              />
            </div>
          )}
        </div>

        {visibleImages.length === 0 && !hasOverlayPair && (
          <div className="canvas-empty-state">
            <div>
              <div className="canvas-empty-title">No Images On Canvas</div>
              <div className="canvas-empty-subtitle">Upload images or switch layer filter.</div>
            </div>
          </div>
        )}
      </div>

      {annotationModal && (
        <div className="annotation-modal-backdrop" onPointerDown={() => setAnnotationModal(null)}>
          <div className="annotation-modal" onPointerDown={(event) => event.stopPropagation()}>
            <div className="annotation-modal-header">
              <div>
                <div className="annotation-modal-kicker">
                  {annotationModal.mode === "edit" ? "Edit Annotation" : "New Annotation"}
                </div>
                <div className="annotation-modal-title">Inspection Finding</div>
              </div>
              <button className="annotation-modal-close" type="button" onClick={() => setAnnotationModal(null)}>
                ×
              </button>
            </div>

            <label className="annotation-field">
              Type
              <select
                value={annotationModal.annotation.type || "Observation"}
                onChange={(event) => updateAnnotationDraft("type", event.target.value)}
              >
                <option>Observation</option>
                <option>Anomaly</option>
                <option>Hotspot</option>
                <option>Crack</option>
                <option>Damage</option>
                <option>Delamination</option>
                <option>Moisture</option>
                <option>Debris</option>
              </select>
            </label>

            <label className="annotation-field">
              Severity
              <select
                value={annotationModal.annotation.severity || "Medium"}
                onChange={(event) => updateAnnotationDraft("severity", event.target.value)}
              >
                <option>Low</option>
                <option>Medium</option>
                <option>High</option>
                <option>Critical</option>
              </select>
            </label>

            <label className="annotation-field">
              Note
              <textarea
                value={annotationModal.annotation.note || ""}
                onChange={(event) => updateAnnotationDraft("note", event.target.value)}
                placeholder="Describe the finding, condition, or follow-up action..."
                rows={4}
                autoFocus
              />
            </label>

            <div className="annotation-modal-actions">
              {annotationModal.mode === "edit" && (
                <button
                  className="annotation-delete-button"
                  type="button"
                  onClick={(event) => deleteAnnotation(event, annotationModal.annotation.id)}
                >
                  Delete
                </button>
              )}
              <button className="annotation-secondary-button" type="button" onClick={() => setAnnotationModal(null)}>
                Cancel
              </button>
              <button className="annotation-save-button" type="button" onClick={saveAnnotationDraft}>
                Save Annotation
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="annotation-list-panel">
        <div className="annotation-list-header">
          <div>
            <div className="annotation-list-kicker">Inspection Findings</div>
            <div className="annotation-list-title">{(site.annotations || []).length} Findings</div>
          </div>
          <button
            className={pinMode ? "annotation-add-button active" : "annotation-add-button"}
            type="button"
            onClick={() => {
              setPinMode((value) => !value);
              setDrawMode(false);
            }}
          >
            {pinMode ? "Click Image" : "+ Add Pin"}
          </button>
        </div>

        {(site.annotations || []).length === 0 ? (
          <div className="annotation-empty">
            No inspection findings yet. Use Add Pin or Draw Anomaly to mark roof conditions.
          </div>
        ) : (
          <div className="annotation-list">
            {(site.annotations || []).map((annotation, index) => {
              const linkedImage = site.images.find((image) => String(image.id) === String(annotation.imageId));

              return (
                <button
                  key={annotation.id}
                  className={`annotation-list-row severity-${String(annotation.severity || "Medium").toLowerCase()}`}
                  type="button"
                  onClick={() => focusAnnotation(annotation)}
                  onDoubleClick={(event) => editAnnotation(event, annotation)}
                  title="Click to jump to finding, double-click to edit"
                >
                  <div className="annotation-row-index">{index + 1}</div>
                  <div className="annotation-row-main">
                    <div className="annotation-row-title">
                      {annotation.kind === "freehand" ? "Drawn Area" : "Pin"} · {annotation.type || "Observation"} · {annotation.severity || "Medium"}
                    </div>
                    <div className="annotation-row-note">
                      {annotation.note || "No note entered"}
                    </div>
                    <div className="annotation-row-image">
                      {linkedImage ? `Image: ${linkedImage.name}` : "Unlinked annotation"}
                    </div>
                    <div className="annotation-row-actions">
                      <span
                        className="annotation-inline-action"
                        onClick={(event) => editAnnotation(event, annotation)}
                      >
                        Edit
                      </span>

                      <span
                        className="annotation-inline-action danger"
                        onClick={(event) => deleteAnnotation(event, annotation.id)}
                      >
                        Delete
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className="canvas-status-bar">
        <span>Layer: {layer}</span>
        <span>Zoom: {Math.round(zoom * 100)}%</span>
        <span>Pan: {Math.round(pan.x)}, {Math.round(pan.y)}</span>
        <span>
          {drawMode
            ? "Draw around an anomaly on an image or overlay"
            : pinMode
              ? "Click an image or overlay to place annotation pin"
              : "Use Add Pin or Draw Anomaly to mark findings"}
        </span>
      </div>
    </section>
  );
}


function OverlayPanel({ site, overlayPair, setOverlayPair }) {
  function alignOverlay() {
    setOverlayPair((prev) => ({
      ...prev,
      x: 0,
      y: 0,
    }));
  }

  const rgbImages = site.images.filter((image) => image.type === "RGB");
  const thermalImages = site.images.filter((image) => image.type === "Thermal");

  function updatePair(field, value) {
    setOverlayPair((prev) => ({
      rgbId: prev?.rgbId || "",
      thermalId: prev?.thermalId || "",
      opacity: prev?.opacity ?? 0.5,
      x: prev?.x ?? 40,
      y: prev?.y ?? 40,
      width: prev?.width ?? 320,
      [field]: value,
    }));
  }

  const rgbName = rgbImages.find((image) => String(image.id) === String(overlayPair?.rgbId))?.name;
  const thermalName = thermalImages.find((image) => String(image.id) === String(overlayPair?.thermalId))?.name;

  return (
    <section className="overlay-panel">
      <div className="overlay-title">Thermal Overlay Pair</div>
      <div className="overlay-copy">
        Select one RGB image and one thermal image. The overlay stack will appear on the canvas with adjustable opacity.
      </div>

      <div className="overlay-controls">
        <div className="overlay-select-row">
          <select
            className="overlay-select"
            value={overlayPair?.rgbId || ""}
            onChange={(event) => updatePair("rgbId", event.target.value)}
          >
            <option value="">Select RGB</option>
            {rgbImages.map((image) => (
              <option key={image.id} value={image.id}>{image.name}</option>
            ))}
          </select>

          <select
            className="overlay-select"
            value={overlayPair?.thermalId || ""}
            onChange={(event) => updatePair("thermalId", event.target.value)}
          >
            <option value="">Select Thermal</option>
            {thermalImages.map((image) => (
              <option key={image.id} value={image.id}>{image.name}</option>
            ))}
          </select>
        </div>

        <button
          className="primary-button"
          type="button"
          style={{ marginTop: "8px", fontSize: "12px", padding: "8px 12px" }}
          onClick={alignOverlay}
        >
          Align Overlay
        </button>

        <label className="overlay-copy">
          Thermal opacity: {Math.round((overlayPair?.opacity ?? 0.5) * 100)}%
          <input
            className="overlay-slider"
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={overlayPair?.opacity ?? 0.5}
            onChange={(event) => updatePair("opacity", Number(event.target.value))}
          />
        </label>
      </div>

      {rgbName && thermalName && (
        <div className="overlay-pair-card">
          <div className="overlay-pair-label">RGB: {rgbName}</div>
          <div className="overlay-pair-label">Thermal: {thermalName}</div>
        </div>
      )}
    </section>
  );
}

function SideBySideComparison({ site, overlayPair, onOpenComparison }) {
  const rgbImage = site.images.find((image) => String(image.id) === String(overlayPair?.rgbId));
  const thermalImage = site.images.find((image) => String(image.id) === String(overlayPair?.thermalId));

  return (
    <section className="side-by-side-panel">
      <div className="side-by-side-header">
        <div>
          <div className="side-by-side-title">Side-by-Side Compare</div>
          <div className="side-by-side-copy">
            Compare the selected RGB and thermal pair without overlay blending.
          </div>
        </div>
      </div>

      <div className="side-by-side-grid">
        <div className="compare-tile">
          <div className="compare-tile-label">RGB</div>
          {rgbImage ? (
            <img src={rgbImage.url} alt={rgbImage.name} />
          ) : (
            <div className="compare-empty">Select an RGB image in the overlay pair panel.</div>
          )}
        </div>

        <div className="compare-tile">
          <div className="compare-tile-label">THERMAL</div>
          {thermalImage ? (
            <img src={thermalImage.url} alt={thermalImage.name} />
          ) : (
            <div className="compare-empty">Select a thermal image in the overlay pair panel.</div>
          )}
        </div>
      </div>

      <button
        className="compare-open-button"
        type="button"
        disabled={!rgbImage || !thermalImage}
        onClick={onOpenComparison}
      >
        Open Large Compare View
      </button>
    </section>
  );
}

function SideBySideModal({ site, overlayPair, onClose }) {
  const rgbImage = site.images.find((image) => String(image.id) === String(overlayPair?.rgbId));
  const thermalImage = site.images.find((image) => String(image.id) === String(overlayPair?.thermalId));

  if (!rgbImage || !thermalImage) return null;

  return (
    <div className="modal-backdrop">
      <div className="compare-modal">
        <div className="preview-header">
          <div>
            <div className="preview-title">Side-by-Side Comparison</div>
            <div className="preview-subtitle">RGB and thermal inspection pair</div>
          </div>

          <button className="close-button" onClick={onClose}>
            Close
          </button>
        </div>

        <div className="compare-modal-body">
          <div className="compare-modal-image-wrap">
            <div className="compare-tile-label">RGB, {rgbImage.name}</div>
            <img src={rgbImage.url} alt={rgbImage.name} />
          </div>

          <div className="compare-modal-image-wrap">
            <div className="compare-tile-label">THERMAL, {thermalImage.name}</div>
            <img src={thermalImage.url} alt={thermalImage.name} />
          </div>
        </div>
      </div>
    </div>
  );
}

function ImagePreviewModal({ image, onClose }) {
  if (!image) return null;

  return (
    <div className="modal-backdrop">
      <div className="image-preview-modal">
        <div className="preview-header">
          <div>
            <div className="preview-title">{image.name}</div>
            <div className="preview-subtitle">{image.type} inspection image</div>
          </div>

          <button className="close-button" onClick={onClose}>
            Close
          </button>
        </div>

        <div className="preview-body">
          <img src={image.url} alt={image.name} />
        </div>
      </div>
    </div>
  );
}
function ReportCanvasSnapshot({ site }) {
  const canvasImages = site.images.filter((image) => image.onCanvas);
  const annotations = site.annotations || [];

  if (canvasImages.length === 0) {
    return <div className="report-empty">No canvas snapshot available. Add images to the canvas first.</div>;
  }

  function pointString(points = []) {
    return points.map((point) => `${point.x * 100},${point.y * 100}`).join(" ");
  }

  return (
    <div className="report-canvas-snapshot">
      <div className="report-section-title">Canvas Snapshot</div>

      <div className="report-snapshot-stage">
        <div className="report-snapshot-layer">
          {canvasImages.map((image) => (
            <div
              className="report-snapshot-image-card"
              key={image.id}
              style={{
                left: `${image.x ?? 0}px`,
                top: `${image.y ?? 0}px`,
                width: `${image.width || 220}px`,
                zIndex: image.type === "Thermal" ? 20 : 10,
              }}
            >
              <img
                src={image.url}
                alt={image.name}
                style={{
                  opacity: image.type === "Thermal" ? 0.55 : 1,
                }}
              />

              <svg className="report-snapshot-drawing-layer" viewBox="0 0 100 100" preserveAspectRatio="none">
                {annotations
                  .filter(
                    (annotation) =>
                      annotation.kind === "freehand" &&
                      String(annotation.imageId) === String(image.id)
                  )
                  .map((annotation) => (
                    <polygon
                      key={annotation.id}
                      className="report-snapshot-polygon"
                      points={pointString(annotation.points)}
                    />
                  ))}
              </svg>

              {annotations
                .filter(
                  (annotation) =>
                    (!annotation.kind || annotation.kind === "pin") &&
                    String(annotation.imageId) === String(image.id)
                )
                .map((annotation, index) => (
                  <div
                    key={annotation.id}
                    className="report-snapshot-pin"
                    style={{
                      left: `${(annotation.offsetX ?? 0.5) * 100}%`,
                      top: `${(annotation.offsetY ?? 0.5) * 100}%`,
                    }}
                  >
                    {index + 1}
                  </div>
                ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
export default function App() {
  const [sites, setSites] = useState(() => {
    const saved = localStorage.getItem("stratosight-sites-v1");
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        localStorage.removeItem("stratosight-sites-v1");
      }
    }

    return [
      {
        id: 1,
        name: "Phoenix Distribution Center",
        location: "Phoenix, AZ",
        status: "Ready",
        images: [],
      },
      {
        id: 2,
        name: "Mesa Fulfillment Roof",
        location: "Mesa, AZ",
        status: "Draft",
        images: [],
      },
    ];
  });

  const [activeSiteId, setActiveSiteId] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editingSite, setEditingSite] = useState(null);
  const [previewImage, setPreviewImage] = useState(null);
  const [overlayPair, setOverlayPair] = useState(null);
  const [comparisonOpen, setComparisonOpen] = useState(false);
  const [canvasOpen, setCanvasOpen] = useState(false);
  const [activeSection, setActiveSection] = useState("Dashboard");

  useEffect(() => {
  async function restoreStoredImages() {
    const restoredSites = await Promise.all(
      sites.map(async (site) => {
        const restoredImages = await Promise.all(
          (site.images || []).map(async (image) => {
            if (!image.storedLocally) return image;

            const blob = await loadImageBlob(image.id);
            if (!blob) return image;

            return {
              ...image,
              url: URL.createObjectURL(blob),
            };
          })
        );

        return {
          ...site,
          images: restoredImages,
        };
      })
    );

    setSites(restoredSites);
  }

  restoreStoredImages();
}, []);

  useEffect(() => {
  try {
    localStorage.setItem("stratosight-sites-v1", JSON.stringify(sites));
  } catch (error) {
    console.error("Failed to save sites to localStorage:", error);
  }
}, [sites]);

  const activeSite = sites.find((site) => site.id === activeSiteId) || sites[0];

  function updateActiveSiteImages(nextImages) {
    setSites((prev) =>
      prev.map((site) =>
        site.id === activeSite.id ? { ...site, images: nextImages } : site
      )
    );
  }

  function updateActiveSiteAnnotations(nextAnnotations) {
    const cleaned = nextAnnotations.filter((annotation) => annotation.imageId);

    setSites((prev) =>
      prev.map((site) =>
        site.id === activeSite.id ? { ...site, annotations: cleaned } : site
      )
    );
  }

  function saveSite(data) {
    if (editingSite) {
      setSites((prev) =>
        prev.map((site) =>
          site.id === editingSite.id
            ? { ...site, name: data.name, location: data.location }
            : site
        )
      );
      setEditingSite(null);
      setShowModal(false);
      return;
    }

    const newSite = {
      id: Date.now(),
      name: data.name,
      location: data.location,
      status: "Draft",
      images: [],
      annotations: [],
    };

    setSites((prev) => [newSite, ...prev]);
    setActiveSiteId(newSite.id);
    setShowModal(false);
  }

  function openEditSite(site) {
    setEditingSite(site);
    setShowModal(true);
  }

  function deleteSite(siteId) {
    const confirmed = window.confirm("Delete this site workspace and its uploaded images?");
    if (!confirmed) return;

    setSites((prev) => {
      const nextSites = prev.filter((site) => site.id !== siteId);
      if (activeSiteId === siteId && nextSites.length > 0) {
        setActiveSiteId(nextSites[0].id);
      }
      return nextSites;
    });
  }

  return (
    <div className="app-shell">
      <Sidebar
        activeSection={activeSection}
        setActiveSection={setActiveSection}
      />

      <main className="main">
        <Topbar onCreateSite={() => {
          setEditingSite(null);
          setShowModal(true);
        }} />

        <div className="content">
          <section className="hero">
            <div className="hero-kicker">WORKFLOW TOOL</div>
            <h1 className="hero-title">StratoSight Scope Inspection Workspace</h1>
            <p className="hero-copy">
              Lightweight site setup, RGB and thermal upload, image review, and canvas-based inspection workflow.
              No AI detection, no predictive analytics, no stitching.
            </p>
          </section>

          <div className="workspace-area">
            {activeSection === "Dashboard" && (
              <div className="workspace-grid">

                <div className="stack">

                  <SiteList
                    sites={sites}
                    activeSiteId={activeSiteId}
                    setActiveSiteId={setActiveSiteId}
                    onEditSite={openEditSite}
                    onDeleteSite={deleteSite}
                  />

                  <CanvasView
                    site={activeSite}
                    onImagesMove={updateActiveSiteImages}
                    onAnnotationsChange={updateActiveSiteAnnotations}
                    overlayPair={overlayPair}
                    setOverlayPair={setOverlayPair}
                    onOpenLargeCanvas={() => setCanvasOpen(true)}
                  />

                </div>

                <div className="stack">

                  <ImageGallery
                    site={activeSite}
                    onImagesChange={updateActiveSiteImages}
                    onPreviewImage={setPreviewImage}
                  />

                  <OverlayPanel
                    site={activeSite}
                    overlayPair={overlayPair}
                    setOverlayPair={setOverlayPair}
                  />

                  <SideBySideComparison
                    site={activeSite}
                    overlayPair={overlayPair}
                    onOpenComparison={() => setComparisonOpen(true)}
                  />

                  <section className="report-preview-panel">

                    <div className="report-preview-header">

                      <div>
                        <div className="report-preview-kicker">
                          Report Preview
                        </div>

                        <h2 className="report-preview-title">
                          StratoSight - Scope Inspection Report
                        </h2>

                        <p className="report-preview-copy">
                          {activeSite.location}
                        </p>

                      </div>

                    </div>

                    <div className="report-section-title">
                      Findings
                    </div>

                    {(activeSite.annotations || []).length === 0 ? (
                      <div className="report-empty">
                        No findings added yet.
                      </div>
                    ) : (
                      <div className="report-findings-table">

                        {(activeSite.annotations || []).map(
                          (annotation, index) => (
                            <div
                              className="report-findings-row"
                              key={annotation.id}
                            >
                              <span>{index + 1}</span>
                              <span>{annotation.type}</span>
                              <span>{annotation.severity}</span>
                            </div>
                          )
                        )}

                      </div>
                    )}

                  </section>

                </div>

              </div>
            )}

            {activeSection === "Images" && (
              <div className="workspace-grid">
                <div>
                  <ImageGallery
                    site={activeSite}
                    onImagesChange={updateActiveSiteImages}
                    onPreviewImage={setPreviewImage}
                  />
                </div>

                <div>
                  <OverlayPanel
                    site={activeSite}
                    overlayPair={overlayPair}
                    setOverlayPair={setOverlayPair}
                  />

                  <SideBySideComparison
                    site={activeSite}
                    overlayPair={overlayPair}
                    onOpenComparison={() => setComparisonOpen(true)}
                  />
                </div>
              </div>
            )}

            {activeSection === "Canvas" && (
              <CanvasView
                site={activeSite}
                onImagesMove={updateActiveSiteImages}
                onAnnotationsChange={updateActiveSiteAnnotations}
                overlayPair={overlayPair}
                setOverlayPair={setOverlayPair}
                onOpenLargeCanvas={() => setCanvasOpen(true)}
              />
            )}

            {activeSection === "Reports" && (
              <section className="report-preview-panel">
                <div className="report-preview-header">
                  <div>
                    <div className="report-preview-kicker">Report Preview</div>
                    <h2 className="report-preview-title">StratoSight - Scope Inspection Report</h2>
                    <p className="report-preview-copy">{activeSite.location}</p>
                    <p className="report-print-date">May 5, 2026</p>
                  </div>
                  <button className="report-print-button" type="button" onClick={() => window.print()}>
                    Print / Save PDF
                  </button>
                </div>
                <ReportCanvasSnapshot site={activeSite} />
                <div className="report-section-title">Findings</div>

                {(activeSite.annotations || []).length === 0 ? (
                  <div className="report-empty">No findings added yet.</div>
                ) : (
                  <div className="report-findings-table">
                    {(activeSite.annotations || []).map((annotation, index) => (
                      <div className="report-findings-row" key={annotation.id}>
                        <span>{index + 1}</span>
                        <span>{annotation.type || "Observation"}</span>
                        <span>{annotation.severity || "Medium"}</span>
                        <span>{annotation.note || "No note entered"}</span>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}
          </div>
        </div>
      </main>

      {showModal && (
        <SiteModal
          onClose={() => setShowModal(false)}
          initialSite={editingSite}
          onSave={saveSite}
        />
      )}

      {previewImage && (
        <ImagePreviewModal
          image={previewImage}
          onClose={() => setPreviewImage(null)}
        />
      )}

      {comparisonOpen && (
        <SideBySideModal
          site={activeSite}
          overlayPair={overlayPair}
          onClose={() => setComparisonOpen(false)}
        />
      )}
      {canvasOpen && (
        <div className="modal-backdrop">
          <div className="large-canvas-modal">
            <div className="preview-header">
              <div>
                <div className="preview-title">Large Canvas View</div>
                <div className="preview-subtitle">GPS layout, thermal opacity, annotations, and anomaly drawing</div>
              </div>

              <button className="close-button" onClick={() => setCanvasOpen(false)}>
                Close
              </button>
            </div>

            <CanvasView
              site={activeSite}
              onImagesMove={updateActiveSiteImages}
              onAnnotationsChange={updateActiveSiteAnnotations}
              overlayPair={overlayPair}
              setOverlayPair={setOverlayPair}
            />
          </div>
        </div>
      )}
    </div>
  );
}
