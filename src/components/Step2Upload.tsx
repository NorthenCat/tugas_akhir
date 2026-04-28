"use client";

import { useState, useRef, useCallback, useEffect } from "react";

interface ModelOption {
  id: string;
  name: string;
  desc: string;
}

interface Props {
  onUpload: (
    file: File,
    models: string[],
    sessionId?: string,
  ) => Promise<{ ocrText?: string; modelResults?: Record<string, unknown> }>;
  sessionId?: string;
  loading?: boolean;
  timings?: {
    waktuUpload: number;
    waktuOCR: number;
    waktuAI: number;
    waktuTotalAI: number;
  };
}

const DEFAULT_MODELS: ModelOption[] = [
  { id: "gpt-4o", name: "GPT-4o", desc: "Paling akurat" },
  { id: "gpt-4o-mini", name: "GPT-4o Mini", desc: "Cepat & murah" },
  { id: "gpt-4-turbo", name: "GPT-4 Turbo", desc: "Stabil" },
  { id: "gpt-3.5-turbo", name: "GPT-3.5 Turbo", desc: "Paling cepat" },
];

export function Step2Upload({ onUpload, loading, sessionId }: Props) {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [availableModels, setAvailableModels] =
    useState<ModelOption[]>(DEFAULT_MODELS);
  const [selectedModels, setSelectedModels] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [ocrText, setOcrText] = useState<string | null>(null);
  const [modelResults, setModelResults] = useState<Record<
    string,
    unknown
  > | null>(null);
  const [showDebug, setShowDebug] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetch("/api/models")
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.data?.length > 0) {
          const models = data.data.slice(0, 20).map((m: { id: string }) => ({
            id: m.id,
            name: m.id,
            desc: "Available model",
          }));
          setAvailableModels(models);
        }
      })
      .catch(() => {});
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile && droppedFile.type.startsWith("image/")) {
      setFile(droppedFile);
      setPreview(URL.createObjectURL(droppedFile));
      setError(null);
    }
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
  }, []);

  const handleFileSelect = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const selectedFile = e.target.files?.[0];
      if (selectedFile && selectedFile.type.startsWith("image/")) {
        setFile(selectedFile);
        setPreview(URL.createObjectURL(selectedFile));
        setError(null);
      }
    },
    [],
  );

  const toggleModel = (modelId: string) => {
    setSelectedModels((prev) => {
      if (prev.includes(modelId)) {
        return prev.filter((m) => m !== modelId);
      }
      if (prev.length >= 3) {
        setError("Maksimal 3 model bisa dipilih");
        return prev;
      }
      return [...prev, modelId];
    });
  };

  const handleProcess = async () => {
    if (!file) {
      setError("Silakan upload gambar terlebih dahulu");
      return;
    }
    if (selectedModels.length === 0) {
      setError("Pilih minimal 1 model");
      return;
    }
    setError(null);
    try {
      console.log(
        "Starting process with file:",
        file.name,
        "models:",
        selectedModels,
      );
      const result = await onUpload(file, selectedModels, sessionId);
      console.log("Process completed successfully", result);
      if (result.ocrText) {
        setOcrText(result.ocrText);
        setShowDebug(true);
      }
      if (result.modelResults) {
        setModelResults(result.modelResults);
      }
    } catch (err) {
      console.error("Process error:", err);
      const msg = err instanceof Error ? err.message : "Gagal memproses";
      if (
        msg.includes("Kuota") ||
        msg.includes("quota") ||
        msg.includes("billing")
      ) {
        setError(
          "⚠️ Kuota API OpenAI habis! Cek billing di platform.openai.com",
        );
      } else if (msg.includes("Semua model gagal")) {
        setError("⚠️ Semua model gagal diproses. " + msg);
      } else {
        setError(msg);
      }
    }
  };

  const removeFile = () => {
    setFile(null);
    setPreview(null);
    setError(null);
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 sm:p-8">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center">
          <svg
            className="w-5 h-5 text-white"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
            />
          </svg>
        </div>
        <h2 className="text-xl font-bold text-slate-800">
          Tahap 2: Upload & Proses AI
        </h2>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div>
          <div
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onClick={() => inputRef.current?.click()}
            className="border-2 border-dashed border-slate-300 rounded-2xl p-8 text-center cursor-pointer hover:border-blue-600 hover:bg-blue-50 transition-all duration-200"
          >
            {preview ? (
              <div className="relative">
                <img
                  src={preview}
                  alt="Preview"
                  className="max-h-64 mx-auto rounded-xl object-contain"
                />
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    removeFile();
                  }}
                  className="absolute top-2 right-2 bg-red-500 text-white p-2 rounded-full hover:bg-red-600 transition-colors"
                >
                  <svg
                    className="w-4 h-4"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                </button>
              </div>
            ) : (
              <div className="py-8">
                <svg
                  className="w-16 h-16 mx-auto text-slate-400 mb-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.5}
                    d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                  />
                </svg>
                <p className="text-slate-600 font-medium">
                  Klik atau drag & drop gambar KK
                </p>
                <p className="text-sm text-slate-400 mt-1">
                  JPG, PNG (max 5MB)
                </p>
              </div>
            )}
            <input
              ref={inputRef}
              type="file"
              accept="image/*"
              onChange={handleFileSelect}
              className="hidden"
            />
          </div>

          {error && (
            <div className="mt-4 p-3 bg-red-50 text-red-600 rounded-lg text-sm border border-red-200">
              {error}
            </div>
          )}

          <div className="mt-5">
            <label className="label">
              Pilih Model AI (max 3)
              <span className="text-slate-400 font-normal ml-2">
                ({selectedModels.length}/3 dipilih)
              </span>
            </label>
            <div className="grid grid-cols-2 gap-2 max-h-60 overflow-y-auto">
              {availableModels.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => toggleModel(m.id)}
                  className={`p-3 rounded-xl border-2 text-left transition-all duration-200 ${
                    selectedModels.includes(m.id)
                      ? "border-[#2563EB] bg-[#EFF6FF]"
                      : "border-slate-200 hover:border-slate-300"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <div
                      className={`w-5 h-5 rounded border-2 flex items-center justify-center ${
                        selectedModels.includes(m.id)
                          ? "border-[#2563EB] bg-[#2563EB]"
                          : "border-slate-300"
                      }`}
                    >
                      {selectedModels.includes(m.id) && (
                        <svg
                          className="w-3 h-3 text-white"
                          fill="currentColor"
                          viewBox="0 0 20 20"
                        >
                          <path
                            fillRule="evenodd"
                            d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                            clipRule="evenodd"
                          />
                        </svg>
                      )}
                    </div>
                    <div>
                      <div className="font-semibold text-slate-800 text-sm">
                        {m.name}
                      </div>
                      <div className="text-xs text-slate-500">{m.desc}</div>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <button
            onClick={handleProcess}
            disabled={loading || !file || selectedModels.length === 0}
            className="btn-cta w-full mt-5 flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Memproses {selectedModels.length} model...
              </>
            ) : (
              <>
                <svg
                  className="w-5 h-5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M13 10V3L4 14h7v7l9-11h-7z"
                  />
                </svg>
                Proses dengan {selectedModels.length} Model
              </>
            )}
          </button>

          {showDebug && (
            <div className="mt-6 bg-slate-50 rounded-xl p-4 border border-slate-200">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-semibold text-slate-800 text-sm">
                  Debug Info
                </h3>
                <button
                  onClick={() => setShowDebug(false)}
                  className="text-xs text-slate-500 hover:text-slate-700"
                >
                  Tutup
                </button>
              </div>

              {ocrText && (
                <div className="mb-4">
                  <label className="text-xs font-medium text-slate-600 mb-1 block">
                    Hasil OCR:
                  </label>
                  <div className="bg-white rounded-lg p-3 border border-slate-200 max-h-40 overflow-y-auto text-xs font-mono">
                    {ocrText}
                  </div>
                </div>
              )}

              {modelResults && (
                <div>
                  <label className="text-xs font-medium text-slate-600 mb-1 block">
                    Hasil AI (Raw):
                  </label>
                  <div className="bg-white rounded-lg p-3 border border-slate-200 max-h-40 overflow-y-auto text-xs font-mono">
                    <pre>{JSON.stringify(modelResults, null, 2)}</pre>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
