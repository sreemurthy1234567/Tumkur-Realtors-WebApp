import { useState, useRef, type DragEvent, type ChangeEvent } from 'react';
import {
  UploadCloud,
  Star,
  Trash2,
  RefreshCw,
  Maximize2,
  GripVertical,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  CheckCircle2,
  X,
  ImagePlus,
} from 'lucide-react';
import { IMAGE_ASSETS } from '../../data/seedData.ts';
import { ImageWithFallback } from '../ImageWithFallback.tsx';
import {
  uploadPropertyImage,
  validateImageFile,
  formatBytes,
} from '../../utils/imageUpload.ts';

interface PropertyImageManagerProps {
  images: string[];
  featuredUrl: string;
  authToken: string;
  propertyId?: string;
  onChange: (nextImages: string[], nextFeaturedUrl: string) => void;
  showPresets?: boolean;
}

interface UploadTaskItem {
  id: string;
  name: string;
  progress: number;
  status: 'uploading' | 'done' | 'error';
  detail?: string;
}

const MEDIA_PRESETS = [
  { label: 'Coconut & Areca Grove', url: IMAGE_ASSETS.agriCoconut },
  { label: 'Farmhouse & Orchard', url: IMAGE_ASSETS.agriFarmhouse },
  { label: 'Luxury Duplex Villa', url: IMAGE_ASSETS.resiVilla },
  { label: 'TUDA Gated Layout', url: IMAGE_ASSETS.resiPlots },
  { label: 'KIADB Logistics Hub', url: IMAGE_ASSETS.indKiadb },
  { label: 'Tumakuru Corridor Aerial', url: IMAGE_ASSETS.heroAerial },
];

export function PropertyImageManager({
  images,
  featuredUrl,
  authToken,
  propertyId,
  onChange,
  showPresets = false,
}: PropertyImageManagerProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const replaceInputRef = useRef<HTMLInputElement>(null);

  const [isDraggingFiles, setIsDraggingFiles] = useState(false);
  const [draggedIdx, setDraggedIdx] = useState<number | null>(null);
  const [dragOverIdx, setDragOverIdx] = useState<number | null>(null);
  const [replaceTargetIdx, setReplaceTargetIdx] = useState<number | null>(null);
  const [uploadTasks, setUploadTasks] = useState<UploadTaskItem[]>([]);
  const [validationMessages, setValidationMessages] = useState<string[]>([]);
  const [storageWarningCode, setStorageWarningCode] = useState<string | null>(null);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const [customUrlInput, setCustomUrlInput] = useState('');

  const normalizedImages = images.length > 0 ? images : featuredUrl ? [featuredUrl] : [];
  const resolvedFeatured =
    featuredUrl && normalizedImages.includes(featuredUrl)
      ? featuredUrl
      : normalizedImages[0] || '';

  const processUploadBatch = async (files: FileList | File[]) => {
    const fileArr = Array.from(files);
    if (fileArr.length === 0) return;

    const errors: string[] = [];
    const validFiles: File[] = [];
    for (const file of fileArr) {
      const err = validateImageFile(file);
      if (err) {
        errors.push(err);
      } else {
        validFiles.push(file);
      }
    }
    setValidationMessages(errors);
    if (validFiles.length === 0) return;

    const initialTasks: UploadTaskItem[] = validFiles.map((file, i) => ({
      id: `${Date.now()}-${i}-${file.name}`,
      name: file.name,
      progress: 0,
      status: 'uploading',
      detail: 'Optimizing...',
    }));
    setUploadTasks(initialTasks);

    let workingImages = [...normalizedImages];
    let workingFeatured = resolvedFeatured;

    for (let i = 0; i < validFiles.length; i++) {
      const file = validFiles[i];
      const taskId = initialTasks[i].id;
      try {
        const result = await uploadPropertyImage(
          file,
          authToken,
          (pct) => {
            setUploadTasks((prev) =>
              prev.map((t) =>
                t.id === taskId
                  ? {
                      ...t,
                      progress: pct,
                      detail:
                        pct < 48
                          ? 'Optimizing image...'
                          : `Uploading to Firebase Storage (${pct}%)`,
                    }
                  : t
              )
            );
          },
          propertyId
        );

        if (result.storageBackend === 'firestore-fallback' && result.storageErrorCode) {
          setStorageWarningCode(result.storageErrorCode);
        } else if (result.storageBackend === 'firebase-storage') {
          setStorageWarningCode(null);
        }

        if (!workingImages.includes(result.url)) {
          workingImages = [...workingImages, result.url];
        }
        if (!workingFeatured) {
          workingFeatured = result.url;
        }
        onChange(workingImages, workingFeatured);

        const savedPct =
          result.originalBytes > result.optimizedBytes
            ? Math.round((1 - result.optimizedBytes / result.originalBytes) * 100)
            : 0;
        const sizeLabel =
          savedPct > 0
            ? `${formatBytes(result.originalBytes)} → ${formatBytes(result.optimizedBytes)} (${savedPct}% smaller)`
            : `${formatBytes(result.optimizedBytes)}`;
        const backendLabel =
          result.storageBackend === 'firebase-storage'
            ? 'Firebase Storage'
            : 'Cloud Fallback';

        setUploadTasks((prev) =>
          prev.map((t) =>
            t.id === taskId
              ? { ...t, progress: 100, status: 'done', detail: `${sizeLabel} · ${backendLabel}` }
              : t
          )
        );
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Upload failed';
        setUploadTasks((prev) =>
          prev.map((t) =>
            t.id === taskId ? { ...t, progress: 0, status: 'error', detail: msg } : t
          )
        );
        setValidationMessages((prev) => [...prev, msg]);
      }
    }
  };

  const handleFileInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      processUploadBatch(e.target.files);
      e.target.value = '';
    }
  };

  const handleDropZoneDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingFiles(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      processUploadBatch(e.dataTransfer.files);
    }
  };

  const handleReplaceFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || replaceTargetIdx === null) return;

    const targetIndex = replaceTargetIdx;
    setReplaceTargetIdx(null);

    const err = validateImageFile(file);
    if (err) {
      setValidationMessages([err]);
      return;
    }
    setValidationMessages([]);

    const taskId = `replace-${Date.now()}`;
    setUploadTasks([
      { id: taskId, name: `Replacing photo #${targetIndex + 1}`, progress: 5, status: 'uploading' },
    ]);

    try {
      const result = await uploadPropertyImage(
        file,
        authToken,
        (pct) => {
          setUploadTasks((prev) =>
            prev.map((t) =>
              t.id === taskId
                ? {
                    ...t,
                    progress: pct,
                    detail:
                      pct < 48
                        ? 'Optimizing image...'
                        : `Uploading to Firebase Storage (${pct}%)`,
                  }
                : t
            )
          );
        },
        propertyId
      );

      if (result.storageBackend === 'firestore-fallback' && result.storageErrorCode) {
        setStorageWarningCode(result.storageErrorCode);
      } else if (result.storageBackend === 'firebase-storage') {
        setStorageWarningCode(null);
      }

      const oldUrl = normalizedImages[targetIndex];
      const nextImages = normalizedImages.map((url, idx) => (idx === targetIndex ? result.url : url));
      const nextFeatured = resolvedFeatured === oldUrl ? result.url : resolvedFeatured;
      onChange(nextImages, nextFeatured);

      const backendLabel =
        result.storageBackend === 'firebase-storage'
          ? 'Firebase Storage'
          : 'Cloud Fallback';

      setUploadTasks([
        {
          id: taskId,
          name: file.name,
          progress: 100,
          status: 'done',
          detail: `Replaced (${formatBytes(result.optimizedBytes)}) · ${backendLabel}`,
        },
      ]);
    } catch (uploadErr) {
      const msg = uploadErr instanceof Error ? uploadErr.message : 'Failed to replace image.';
      setUploadTasks([{ id: taskId, name: file.name, progress: 0, status: 'error', detail: msg }]);
      setValidationMessages([msg]);
    }
  };

  const handleRemoveImage = (idx: number) => {
    if (normalizedImages.length <= 1) {
      setValidationMessages([
        'A property must retain at least one photograph. Upload a replacement or replace the current image directly.',
      ]);
      return;
    }
    setValidationMessages([]);
    const targetUrl = normalizedImages[idx];
    const nextImages = normalizedImages.filter((_, i) => i !== idx);
    const nextFeatured = resolvedFeatured === targetUrl ? nextImages[0] : resolvedFeatured;
    onChange(nextImages, nextFeatured);
  };

  const moveImage = (fromIdx: number, toIdx: number) => {
    if (fromIdx === toIdx || toIdx < 0 || toIdx >= normalizedImages.length) return;
    const nextImages = [...normalizedImages];
    const [moved] = nextImages.splice(fromIdx, 1);
    nextImages.splice(toIdx, 0, moved);
    onChange(nextImages, resolvedFeatured);
  };

  const handleAddUrl = () => {
    const clean = customUrlInput.trim();
    if (!clean) return;
    setValidationMessages([]);
    const nextImages = normalizedImages.includes(clean)
      ? normalizedImages
      : [...normalizedImages, clean];
    onChange(nextImages, resolvedFeatured || clean);
    setCustomUrlInput('');
  };

  const handleTogglePreset = (url: string) => {
    setValidationMessages([]);
    if (!normalizedImages.includes(url)) {
      const nextImages = [...normalizedImages, url];
      onChange(nextImages, url);
    } else {
      onChange(normalizedImages, url);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Hidden file inputs */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
        onChange={handleFileInputChange}
        className="hidden"
      />
      <input
        ref={replaceInputRef}
        type="file"
        accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
        onChange={handleReplaceFile}
        className="hidden"
      />

      {/* Drag & Drop Multi-Image Upload Zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setIsDraggingFiles(true);
        }}
        onDragLeave={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setIsDraggingFiles(false);
        }}
        onDrop={handleDropZoneDrop}
        className={`rounded-xl border-2 border-dashed p-5 transition-colors flex flex-col sm:flex-row items-center justify-between gap-4 ${
          isDraggingFiles
            ? 'border-[#FC8127] bg-[#FFF5EE]'
            : 'border-[#D6D4CE] bg-[#F5F3F0]/80 hover:border-[#AC2A5E]'
        }`}
      >
        <div className="flex items-center gap-3.5 text-center sm:text-left">
          <div className="w-11 h-11 rounded-xl bg-[#FFFFFF] border border-[#E4E2DF] flex items-center justify-center text-[#AC2A5E] shrink-0 mx-auto sm:mx-0">
            <UploadCloud className="w-5 h-5" />
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="text-sm font-bold text-[#1B1C1A]">
              Drag &amp; drop property photographs here, or browse files
            </span>
            <span className="text-xs text-[#45474B]">
              Supports multiple <strong>JPG, JPEG, PNG, WEBP</strong> images · Automatically compressed &amp; optimized for fast public loading
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="h-10 px-4 rounded-lg bg-[#0F1115] hover:bg-[#AC2A5E] text-white text-xs font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
        >
          <ImagePlus className="w-4 h-4 text-[#FC8127]" />
          <span>Select Photographs</span>
        </button>
      </div>

      {/* Validation Errors */}
      {validationMessages.length > 0 && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 flex flex-col gap-1">
          {validationMessages.map((msg, i) => (
            <div key={i} className="flex items-center gap-2 text-xs font-medium text-red-700">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{msg}</span>
            </div>
          ))}
        </div>
      )}

      {/* Firebase Storage Production Rules Notice (only shown if Storage bucket returns unauthorized) */}
      {storageWarningCode && (
        <div className="p-3.5 rounded-lg bg-amber-50 border border-amber-200 flex items-start justify-between gap-3">
          <div className="flex items-start gap-2 text-xs text-amber-900 leading-relaxed">
            <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <div>
              <strong>Firebase Storage bucket returned ({storageWarningCode}) in production mode.</strong>{' '}
              Your photograph was saved safely to Firestore backup so no work was lost. To upload directly into{' '}
              <code className="font-mono text-[11px] bg-amber-100 px-1 py-0.5 rounded">credible-analogy-7k4jk.firebasestorage.app</code>, publish the rules from{' '}
              <code className="font-mono text-[11px] bg-amber-100 px-1 py-0.5 rounded">storage.rules</code> in{' '}
              <strong>Firebase Console → Storage → Rules</strong>.
            </div>
          </div>
          <button
            type="button"
            onClick={() => setStorageWarningCode(null)}
            className="text-amber-700 hover:text-amber-950 p-0.5 shrink-0"
            aria-label="Dismiss Storage notice"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Upload & Optimization Progress */}
      {uploadTasks.length > 0 && (
        <div className="p-3.5 rounded-xl bg-[#F5F3F0] border border-[#E4E2DF] flex flex-col gap-2.5">
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[#45474B]">
            <span>Image Optimization &amp; Upload Progress</span>
            <button
              type="button"
              onClick={() => setUploadTasks([])}
              className="text-[#76777B] hover:text-[#1B1C1A]"
            >
              Clear
            </button>
          </div>
          {uploadTasks.map((task) => (
            <div key={task.id} className="flex flex-col gap-1">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-[#1B1C1A] truncate">{task.name}</span>
                <span
                  className={`text-[11px] font-semibold inline-flex items-center gap-1 shrink-0 ${
                    task.status === 'error'
                      ? 'text-red-700'
                      : task.status === 'done'
                        ? 'text-[#128C7E]'
                        : 'text-[#994600]'
                  }`}
                >
                  {task.status === 'done' && <CheckCircle2 className="w-3.5 h-3.5" />}
                  {task.status === 'error' && <AlertCircle className="w-3.5 h-3.5" />}
                  <span>{task.detail}</span>
                </span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-[#E4E2DF] overflow-hidden">
                <div
                  className={`h-full transition-all duration-200 ${
                    task.status === 'error'
                      ? 'bg-red-600'
                      : task.status === 'done'
                        ? 'bg-[#128C7E]'
                        : 'bg-[#FC8127]'
                  }`}
                  style={{ width: `${task.progress}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Active Property Gallery Preview + Reorder + Featured + Replace + Delete */}
      <div className="flex flex-col gap-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-bold text-[#1B1C1A]">
            Property Photograph Gallery ({normalizedImages.length}{' '}
            {normalizedImages.length === 1 ? 'Photo' : 'Photos'})
          </span>
          <span className="text-[11px] text-[#76777B]">
            Drag cards or use arrows to reorder · Select star for Main / Featured cover
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {normalizedImages.map((url, idx) => {
            const isFeatured = url === resolvedFeatured;
            const isDragTarget = dragOverIdx === idx && draggedIdx !== idx;
            return (
              <div
                key={`${url}-${idx}`}
                draggable
                onDragStart={() => setDraggedIdx(idx)}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOverIdx(idx);
                }}
                onDragLeave={() => {
                  if (dragOverIdx === idx) setDragOverIdx(null);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  if (draggedIdx !== null && draggedIdx !== idx) {
                    moveImage(draggedIdx, idx);
                  }
                  setDraggedIdx(null);
                  setDragOverIdx(null);
                }}
                onDragEnd={() => {
                  setDraggedIdx(null);
                  setDragOverIdx(null);
                }}
                className={`group rounded-xl overflow-hidden border-2 bg-[#FFFFFF] flex flex-col transition-all cursor-grab active:cursor-grabbing ${
                  isFeatured
                    ? 'border-[#FC8127] shadow-sm'
                    : isDragTarget
                      ? 'border-[#AC2A5E] ring-2 ring-[#AC2A5E]/25'
                      : 'border-[#E4E2DF] hover:border-[#D6D4CE]'
                }`}
              >
                <div className="relative aspect-video bg-[#EFEEEB] overflow-hidden">
                  <ImageWithFallback
                    src={url}
                    alt={`Property gallery photograph ${idx + 1}`}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute top-2 left-2 flex items-center gap-1">
                    <span className="px-2 py-0.5 rounded bg-[#0F1115]/80 text-white text-[10px] font-bold inline-flex items-center gap-1">
                      <GripVertical className="w-3 h-3 text-white/75" />
                      <span>#{idx + 1}</span>
                    </span>
                    {isFeatured && (
                      <span className="px-2 py-0.5 rounded bg-[#FC8127] text-white text-[10px] font-bold uppercase tracking-wider inline-flex items-center gap-1">
                        <Star className="w-3 h-3 fill-current" />
                        <span>Featured</span>
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setLightboxUrl(url)}
                    title="Preview Full Size"
                    aria-label={`Preview photograph ${idx + 1} full size`}
                    className="absolute top-2 right-2 w-7 h-7 rounded-lg bg-[#0F1115]/75 hover:bg-[#0F1115] text-white flex items-center justify-center transition-colors"
                  >
                    <Maximize2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="p-2.5 flex flex-wrap items-center justify-between gap-1.5 bg-[#FBF9F6] border-t border-[#EFEEEB]">
                  <button
                    type="button"
                    onClick={() => onChange(normalizedImages, url)}
                    disabled={isFeatured}
                    className={`px-2 py-1 rounded text-[11px] font-semibold inline-flex items-center gap-1 transition-colors ${
                      isFeatured
                        ? 'bg-[#FFF5EE] text-[#994600] cursor-default'
                        : 'bg-[#FFFFFF] hover:bg-[#0F1115] hover:text-white border border-[#D6D4CE] text-[#1B1C1A]'
                    }`}
                  >
                    <Star className={`w-3 h-3 ${isFeatured ? 'fill-[#FC8127] text-[#FC8127]' : ''}`} />
                    <span>{isFeatured ? 'Main Cover' : 'Set Featured'}</span>
                  </button>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveImage(idx, idx - 1)}
                      title="Move Left"
                      className="p-1 rounded bg-[#FFFFFF] border border-[#D6D4CE] text-[#45474B] hover:text-[#1B1C1A] disabled:opacity-35"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === normalizedImages.length - 1}
                      onClick={() => moveImage(idx, idx + 1)}
                      title="Move Right"
                      className="p-1 rounded bg-[#FFFFFF] border border-[#D6D4CE] text-[#45474B] hover:text-[#1B1C1A] disabled:opacity-35"
                    >
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setReplaceTargetIdx(idx);
                        replaceInputRef.current?.click();
                      }}
                      title="Replace Photograph"
                      className="p-1 rounded bg-[#FFFFFF] border border-[#D6D4CE] text-[#45474B] hover:text-[#AC2A5E]"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveImage(idx)}
                      title="Delete Photograph"
                      className="p-1 rounded bg-[#FFFFFF] border border-[#D6D4CE] text-[#76777B] hover:text-red-600 hover:border-red-200"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Optional Curated Presets Strip (in Add/Edit Property) */}
      {showPresets && (
        <div className="flex flex-col gap-2 pt-2 border-t border-[#EFEEEB]">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#76777B]">
            Quick-Select Curated Tumakuru Stock Photography
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {MEDIA_PRESETS.map((preset) => {
              const isSelected = resolvedFeatured === preset.url;
              return (
                <button
                  key={preset.url}
                  type="button"
                  onClick={() => handleTogglePreset(preset.url)}
                  className={`relative rounded-lg overflow-hidden border-2 transition-all aspect-video text-left ${
                    isSelected
                      ? 'border-[#FC8127] shadow-sm'
                      : 'border-transparent hover:border-[#D6D4CE]'
                  }`}
                >
                  <ImageWithFallback
                    src={preset.url}
                    alt={preset.label}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
                  <span className="absolute bottom-1.5 left-2 right-2 text-[10px] font-semibold text-white truncate">
                    {preset.label}
                  </span>
                  {isSelected && (
                    <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-[#FC8127] text-white text-[9px] font-bold uppercase">
                      Featured
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Or add via URL */}
      <div className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <UploadCloud className="w-4 h-4 text-[#76777B] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="url"
            placeholder="Or add verified image URL to gallery..."
            value={customUrlInput}
            onChange={(e) => setCustomUrlInput(e.target.value)}
            className="w-full h-10 pl-9 pr-3 rounded-lg bg-[#F5F3F0] border border-[#D6D4CE] text-sm text-[#1B1C1A]"
          />
        </div>
        <button
          type="button"
          onClick={handleAddUrl}
          className="px-4 h-10 rounded-lg bg-[#0F1115] text-white text-xs font-semibold shrink-0"
        >
          Add Image URL
        </button>
      </div>

      {/* Full-Size Lightbox Modal */}
      {lightboxUrl && (
        <div
          className="fixed inset-0 z-[70] bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setLightboxUrl(null)}
        >
          <div
            className="relative max-w-5xl w-full max-h-[90vh] flex flex-col items-center gap-3"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setLightboxUrl(null)}
              aria-label="Close full size preview"
              className="self-end w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
            <img
              src={lightboxUrl}
              alt="Full size property preview"
              className="max-w-full max-h-[80vh] rounded-xl object-contain shadow-2xl border border-white/15"
            />
          </div>
        </div>
      )}
    </div>
  );
}
