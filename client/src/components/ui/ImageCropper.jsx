import { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Minus, Move, Plus, RotateCcw, RotateCw, X } from 'lucide-react';
import { cn } from '../../utils/cn';

const OUTPUT_SIZE = 900; // longest side of the saved picture, in pixels
const MIN_ZOOM = 1;
const MAX_ZOOM = 4;

/**
 * Lets the user fit a photo into the frame before it is uploaded:
 *  - drag the photo (mouse, finger or arrow keys) to move it
 *  - zoom with the slider, the +/- buttons or the mouse wheel
 *  - rotate in 90° steps
 * "Use this photo" returns a new image File of exactly what is inside the frame.
 */
const ImageCropper = ({
  src,
  fileName = 'photo.jpg',
  aspect = 1,
  onCancel,
  onApply,
  className = '',
}) => {
  const frameRef = useRef(null);
  const dragRef = useRef(null);
  const [image, setImage] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [frameWidth, setFrameWidth] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0); // 0, 90, 180, 270
  const [offset, setOffset] = useState({ x: 0, y: 0 }); // image top-left inside the frame
  const [saving, setSaving] = useState(false);

  const frameHeight = frameWidth / aspect;

  // Load the picture (same-origin or object URL, so the canvas can read it).
  useEffect(() => {
    let cancelled = false;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => !cancelled && setImage(img);
    img.onerror = () =>
      !cancelled && setLoadError('This photo could not be opened for adjusting.');
    img.src = src;
    return () => {
      cancelled = true;
    };
  }, [src]);

  // Track the frame's on-screen width so the math works on every screen size.
  useEffect(() => {
    const el = frameRef.current;
    if (!el) return undefined;
    const update = () => setFrameWidth(el.clientWidth);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Size of the picture after rotation (90/270 swap width and height).
  const rotated = rotation % 180 !== 0;
  const imgW = image ? (rotated ? image.naturalHeight : image.naturalWidth) : 1;
  const imgH = image ? (rotated ? image.naturalWidth : image.naturalHeight) : 1;
  // Smallest scale where the photo still covers the whole frame.
  const baseScale = frameWidth ? Math.max(frameWidth / imgW, frameHeight / imgH) : 1;
  const scale = baseScale * zoom;
  const shownW = imgW * scale;
  const shownH = imgH * scale;

  const clamp = useCallback(
    (pos) => ({
      x: Math.min(0, Math.max(frameWidth - shownW, pos.x)),
      y: Math.min(0, Math.max(frameHeight - shownH, pos.y)),
    }),
    [frameWidth, frameHeight, shownW, shownH]
  );

  // Centre the photo when it loads or is rotated.
  const centre = useCallback(() => {
    setOffset({ x: (frameWidth - shownW) / 2, y: (frameHeight - shownH) / 2 });
  }, [frameWidth, frameHeight, shownW, shownH]);

  const ready = Boolean(image && frameWidth);
  const centredOnce = useRef(false);
  useEffect(() => {
    if (ready && !centredOnce.current) {
      centredOnce.current = true;
      centre();
    }
  }, [ready, centre]);

  // Keep the photo inside the frame after zoom changes.
  useEffect(() => {
    if (ready) setOffset((prev) => clamp(prev));
  }, [zoom, ready, clamp]);

  // Zoom around the middle of the frame so the subject stays in view.
  const changeZoom = (nextZoom) => {
    const next = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, nextZoom));
    const cx = frameWidth / 2;
    const cy = frameHeight / 2;
    const ratio = next / zoom;
    setOffset((prev) =>
      clamp({ x: cx - (cx - prev.x) * ratio, y: cy - (cy - prev.y) * ratio })
    );
    setZoom(next);
  };

  const rotate = (dir) => {
    setRotation((r) => (r + dir + 360) % 360);
    setZoom(1);
    centredOnce.current = false; // re-centre with the new size
  };

  const onPointerDown = (e) => {
    if (!ready) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    dragRef.current = { startX: e.clientX, startY: e.clientY, origin: offset };
  };
  const onPointerMove = (e) => {
    const drag = dragRef.current;
    if (!drag) return;
    setOffset(
      clamp({
        x: drag.origin.x + (e.clientX - drag.startX),
        y: drag.origin.y + (e.clientY - drag.startY),
      })
    );
  };
  const endDrag = () => {
    dragRef.current = null;
  };

  const onKeyDown = (e) => {
    const step = e.shiftKey ? 30 : 10;
    const moves = {
      ArrowLeft: { x: step, y: 0 },
      ArrowRight: { x: -step, y: 0 },
      ArrowUp: { x: 0, y: step },
      ArrowDown: { x: 0, y: -step },
    };
    if (moves[e.key]) {
      e.preventDefault();
      setOffset((prev) => clamp({ x: prev.x + moves[e.key].x, y: prev.y + moves[e.key].y }));
    } else if (e.key === '+' || e.key === '=') {
      e.preventDefault();
      changeZoom(zoom + 0.1);
    } else if (e.key === '-') {
      e.preventDefault();
      changeZoom(zoom - 0.1);
    }
  };

  const onWheel = (e) => {
    if (!ready) return;
    changeZoom(zoom - e.deltaY * 0.0015);
  };

  // Draw exactly what is inside the frame onto a canvas and return it as a File.
  const handleApply = () => {
    if (!ready) return;
    setSaving(true);
    try {
      const outW = aspect >= 1 ? OUTPUT_SIZE : Math.round(OUTPUT_SIZE * aspect);
      const outH = Math.round(outW / aspect);
      const canvas = document.createElement('canvas');
      canvas.width = outW;
      canvas.height = outH;
      const ctx = canvas.getContext('2d');
      const k = outW / frameWidth; // frame pixels -> output pixels

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, outW, outH);
      // Move to the centre of the shown (rotated) photo, rotate, draw unrotated.
      ctx.translate((offset.x + shownW / 2) * k, (offset.y + shownH / 2) * k);
      ctx.rotate((rotation * Math.PI) / 180);
      const drawW = image.naturalWidth * scale * k;
      const drawH = image.naturalHeight * scale * k;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(image, -drawW / 2, -drawH / 2, drawW, drawH);

      const baseName = String(fileName).replace(/\.[^.]+$/, '') || 'photo';
      canvas.toBlob(
        (blob) => {
          setSaving(false);
          if (!blob) {
            setLoadError('Could not save the adjusted photo. Please try another image.');
            return;
          }
          onApply?.(new File([blob], `${baseName}-adjusted.jpg`, { type: 'image/jpeg' }));
        },
        'image/jpeg',
        0.9
      );
    } catch {
      setSaving(false);
      setLoadError('This photo cannot be adjusted here. Upload it again to adjust it.');
    }
  };

  return (
    <div className={cn('w-full space-y-3', className)}>
      <div
        ref={frameRef}
        role="application"
        tabIndex={0}
        aria-label="Photo frame. Drag or use arrow keys to move the photo, plus and minus to zoom."
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onKeyDown={onKeyDown}
        onWheel={onWheel}
        className="relative mx-auto w-full max-w-[22rem] touch-none select-none overflow-hidden rounded-2xl bg-ink-900/90 outline-none ring-brand-500/40 focus-visible:ring-4"
        style={{ aspectRatio: String(aspect), cursor: ready ? 'grab' : 'default' }}
      >
        {ready && (
          <img
            src={src}
            alt="Photo being adjusted"
            draggable={false}
            className="pointer-events-none absolute left-0 top-0 max-w-none"
            style={{
              width: (rotated ? shownH : shownW),
              height: (rotated ? shownW : shownH),
              transform: `translate(${offset.x + (shownW - (rotated ? shownH : shownW)) / 2}px, ${
                offset.y + (shownH - (rotated ? shownW : shownH)) / 2
              }px) rotate(${rotation}deg)`,
              transformOrigin: 'center center',
            }}
          />
        )}
        {/* Rule-of-thirds guide */}
        <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3">
          {Array.from({ length: 9 }).map((_, i) => (
            <span key={i} className="border border-white/15" />
          ))}
        </div>
        {!ready && !loadError && (
          <p className="absolute inset-0 flex items-center justify-center text-xs font-bold text-white">
            Loading photo…
          </p>
        )}
        {loadError && (
          <p className="absolute inset-0 flex items-center justify-center p-4 text-center text-xs font-bold text-white">
            {loadError}
          </p>
        )}
        {ready && (
          <span className="pointer-events-none absolute left-2 top-2 inline-flex items-center gap-1 rounded-lg bg-black/55 px-2 py-1 text-[10px] font-bold text-white">
            <Move className="h-3 w-3" /> Drag to move
          </span>
        )}
      </div>

      {/* Zoom + rotate controls */}
      <div className="mx-auto flex w-full max-w-[22rem] items-center gap-2">
        <button
          type="button"
          onClick={() => changeZoom(zoom - 0.2)}
          disabled={!ready || zoom <= MIN_ZOOM}
          aria-label="Zoom out"
          className="rounded-lg border border-ink-700/15 p-1.5 text-ink-900 hover:bg-surface-2 disabled:opacity-40"
        >
          <Minus className="h-4 w-4" />
        </button>
        <input
          type="range"
          min={MIN_ZOOM}
          max={MAX_ZOOM}
          step={0.01}
          value={zoom}
          onChange={(e) => changeZoom(Number(e.target.value))}
          disabled={!ready}
          aria-label="Zoom"
          className="h-2 flex-1 cursor-pointer accent-brand-500"
        />
        <button
          type="button"
          onClick={() => changeZoom(zoom + 0.2)}
          disabled={!ready || zoom >= MAX_ZOOM}
          aria-label="Zoom in"
          className="rounded-lg border border-ink-700/15 p-1.5 text-ink-900 hover:bg-surface-2 disabled:opacity-40"
        >
          <Plus className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => rotate(-90)}
          disabled={!ready}
          aria-label="Rotate left"
          className="rounded-lg border border-ink-700/15 p-1.5 text-ink-900 hover:bg-surface-2 disabled:opacity-40"
        >
          <RotateCcw className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => rotate(90)}
          disabled={!ready}
          aria-label="Rotate right"
          className="rounded-lg border border-ink-700/15 p-1.5 text-ink-900 hover:bg-surface-2 disabled:opacity-40"
        >
          <RotateCw className="h-4 w-4" />
        </button>
      </div>
      <p className="text-center text-[11px] text-ink-700">
        Zoom {Math.round(zoom * 100)}% · the area inside the frame is what will be saved
      </p>

      <div className="flex justify-center gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex items-center gap-1.5 rounded-xl border border-ink-700/20 px-3.5 py-2 text-xs font-bold text-ink-900 hover:bg-surface-2"
        >
          <X className="h-3.5 w-3.5" /> Cancel
        </button>
        <button
          type="button"
          onClick={handleApply}
          disabled={!ready || saving}
          className="inline-flex items-center gap-1.5 rounded-xl bg-brand-500 px-3.5 py-2 text-xs font-bold text-white hover:bg-brand-600 disabled:opacity-50"
        >
          <Check className="h-3.5 w-3.5" /> {saving ? 'Saving…' : 'Use this photo'}
        </button>
      </div>
    </div>
  );
};

export default ImageCropper;
