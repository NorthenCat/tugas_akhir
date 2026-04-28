"use client";

import { useState, useMemo } from "react";
import { compareKKData, formatTime, ComparisonResult } from "@/lib/compare";

interface ModelResult {
  timings: {
    waktuUpload: number;
    waktuOCR: number;
    waktuAI: number;
    waktuTotalAI: number;
  };
  data: Record<string, unknown> | null;
  error?: string;
  cer?: number;
  wer?: number;
}

interface OCRMetrics {
  cer: number;
  wer: number;
  ocrText: string;
}

interface Props {
  manualData: Record<string, unknown>;
  modelResults: Record<string, ModelResult>;
  waktuInput: number;
  ocrMetrics?: OCRMetrics;
}

const FIELD_LABELS: Record<string, string> = {
  namaKepalaKeluarga: "Nama Kepala",
  noKK: "No. KK",
  alamat: "Alamat",
  rt: "RT",
  rw: "RW",
  kodePos: "Kode Pos",
  desaKelurahan: "Desa/Kelurahan",
  kecamatan: "Kecamatan",
  kabupatenKota: "Kabupaten/Kota",
  provinsi: "Provinsi",
  kkDisahkanTanggal: "Tgl Disahkan",
};

function buildAiRecord(data: Record<string, unknown>): Record<string, unknown> {
  return {
    namaKepalaKeluarga: data.NamaKepalaKeluarga,
    noKK: data.NoKK,
    kkDisahkanTanggal: data.KKDisahkanTanggal,
    alamat: data.Alamat,
    rt: data.RT,
    rw: data.RW,
    kodePos: data.KodePos,
    desaKelurahan: data.DesaKelurahan,
    kecamatan: data.Kecamatan,
    kabupatenKota: data.KabupatenKota,
    provinsi: data.Provinsi,
    AnggotaKeluarga: data.AnggotaKeluarga,
  };
}

function MetricCard({
  label,
  value,
  unit,
  tone = "slate",
  hint,
}: {
  label: string;
  value: string | number;
  unit?: string;
  tone?: "slate" | "blue" | "green" | "amber" | "red";
  hint?: string;
}) {
  const tones: Record<string, string> = {
    slate: "text-slate-800",
    blue: "text-blue-600",
    green: "text-emerald-600",
    amber: "text-amber-600",
    red: "text-red-600",
  };
  return (
    <div className="bg-slate-50 rounded-xl p-3 text-center">
      <div className={`text-xl font-bold ${tones[tone]}`}>
        {value}
        {unit && <span className="text-sm ml-0.5 font-medium">{unit}</span>}
      </div>
      <div className="text-xs text-slate-500 mt-1">{label}</div>
      {hint && <div className="text-[10px] text-slate-400 mt-0.5">{hint}</div>}
    </div>
  );
}

function cerTone(cer: number): "green" | "amber" | "red" {
  if (cer < 5) return "green";
  if (cer < 20) return "amber";
  return "red";
}

function OCRQualityCard({ ocrMetrics }: { ocrMetrics: OCRMetrics }) {
  const [showText, setShowText] = useState(false);
  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 bg-amber-100 rounded-xl flex items-center justify-center">
            <svg
              className="w-5 h-5 text-amber-600"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M4 7v10c0 2 1 3 3 3h10c2 0 3-1 3-3V7c0-2-1-3-3-3H7c-2 0-3 1-3 3z M8 12h8M8 16h5"
              />
            </svg>
          </div>
          <h3 className="text-lg font-bold text-slate-800">Akurasi OCR</h3>
        </div>
        <span className="text-xs text-slate-500">vs Manual (ground truth)</span>
      </div>

      <div className="grid grid-cols-2 gap-3 mb-3">
        <MetricCard
          label="CER"
          value={ocrMetrics.cer.toFixed(2)}
          unit="%"
          tone={cerTone(ocrMetrics.cer)}
          hint="Character Error Rate"
        />
        <MetricCard
          label="WER"
          value={ocrMetrics.wer.toFixed(2)}
          unit="%"
          tone={cerTone(ocrMetrics.wer)}
          hint="Word Error Rate"
        />
      </div>

      <button
        onClick={() => setShowText(!showText)}
        className="text-xs text-blue-600 hover:text-blue-800 font-medium"
      >
        {showText ? "Sembunyikan" : "Lihat"} raw OCR text
      </button>
      {showText && (
        <pre className="mt-3 p-3 bg-slate-50 rounded-lg text-xs font-mono text-slate-700 max-h-40 overflow-auto whitespace-pre-wrap">
          {ocrMetrics.ocrText || "(kosong)"}
        </pre>
      )}
    </div>
  );
}

function ResultCard({
  modelId,
  result,
  manualData,
  waktuInput,
  onViewDetail,
}: {
  modelId: string;
  result: ModelResult;
  manualData: Record<string, unknown>;
  waktuInput: number;
  onViewDetail: () => void;
}) {
  const fmt = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${s.toString().padStart(2, "0")}`;
  };

  if (result?.error) {
    return (
      <div className="bg-white rounded-2xl shadow-sm border border-red-200 p-5">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-lg font-bold text-slate-800">{modelId}</h3>
          <span className="px-3 py-1 bg-red-100 text-red-700 rounded-full text-xs font-medium">
            Gagal
          </span>
        </div>
        <div className="p-3 bg-red-50 rounded-lg text-red-700 text-sm">
          {result.error}
        </div>
      </div>
    );
  }

  if (!result?.data) return null;

  const aiRecord = buildAiRecord(result.data);
  const comparison = compareKKData(manualData, aiRecord);
  const timeAISec = Math.floor(result.timings.waktuTotalAI / 1000);
  const speedup = waktuInput - timeAISec;

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5">
      <div className="flex items-center justify-between mb-4">
        <h3
          className="text-lg font-bold text-slate-800 truncate"
          title={modelId}
        >
          {modelId}
        </h3>
        <span
          className={`px-3 py-1 rounded-full text-xs font-medium ${
            speedup > 0
              ? "bg-emerald-100 text-emerald-700"
              : "bg-amber-100 text-amber-700"
          }`}
        >
          {speedup > 0
            ? `${fmt(speedup)} lebih cepat`
            : `${fmt(Math.abs(speedup))} lebih lambat`}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2 mb-3">
        <MetricCard
          label="CER"
          value={comparison.cer.toFixed(2)}
          unit="%"
          tone={cerTone(comparison.cer)}
        />
        <MetricCard
          label="WER"
          value={comparison.wer.toFixed(2)}
          unit="%"
          tone={cerTone(comparison.wer)}
        />
        <MetricCard
          label="Field Match"
          value={comparison.fieldMatch.toFixed(1)}
          unit="%"
          tone="blue"
        />
        <MetricCard
          label="Anggota"
          value={comparison.anggotaMatch.toFixed(1)}
          unit="%"
          tone="blue"
        />
      </div>

      <div className="flex items-center justify-between text-xs text-slate-500 mb-3">
        <span>
          Waktu AI:{" "}
          <span className="font-mono text-slate-700">
            {(result.timings.waktuTotalAI / 1000).toFixed(1)}s
          </span>
        </span>
        <span>
          Manual:{" "}
          <span className="font-mono text-slate-700">{fmt(waktuInput)}</span>
        </span>
      </div>

      <button onClick={onViewDetail} className="btn-primary w-full text-sm">
        Lihat Detail
      </button>
    </div>
  );
}

function DetailModal({
  modelId,
  comparison,
  onClose,
}: {
  modelId: string;
  comparison: ComparisonResult;
  onClose: () => void;
}) {
  return (
    <div
      className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 bg-white border-b border-slate-200 p-4 flex items-center justify-between z-10">
          <h2 className="text-xl font-bold text-slate-800">
            Detail: {modelId}
          </h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-slate-100 rounded-lg"
          >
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
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>

        <div className="p-6 space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <MetricCard
              label="CER"
              value={comparison.cer.toFixed(2)}
              unit="%"
              tone={cerTone(comparison.cer)}
            />
            <MetricCard
              label="WER"
              value={comparison.wer.toFixed(2)}
              unit="%"
              tone={cerTone(comparison.wer)}
            />
            <MetricCard
              label="Field Match"
              value={comparison.fieldMatch.toFixed(1)}
              unit="%"
              tone="blue"
            />
            <MetricCard
              label="Anggota Match"
              value={comparison.anggotaMatch.toFixed(1)}
              unit="%"
              tone="blue"
            />
          </div>

          <div>
            <h4 className="font-semibold text-slate-800 mb-3">
              Per-Field Comparison
            </h4>
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-50">
                    <th className="p-2.5 text-left text-xs font-semibold text-slate-700">
                      Field
                    </th>
                    <th className="p-2.5 text-left text-xs font-semibold text-slate-700">
                      Manual
                    </th>
                    <th className="p-2.5 text-left text-xs font-semibold text-slate-700">
                      AI
                    </th>
                    <th className="p-2.5 text-center text-xs font-semibold text-slate-700">
                      Match
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {comparison.fieldDetails.map((d, i) => (
                    <tr key={i} className={d.match ? "" : "bg-amber-50/40"}>
                      <td className="p-2.5 text-slate-700 font-medium">
                        {FIELD_LABELS[d.field] || d.field}
                      </td>
                      <td className="p-2.5 text-slate-600">
                        {d.manualValue || "-"}
                      </td>
                      <td className="p-2.5 text-slate-600">
                        {d.aiValue || "-"}
                      </td>
                      <td className="p-2.5 text-center">
                        {d.match ? (
                          <span className="text-emerald-600 font-semibold">
                            ✓
                          </span>
                        ) : (
                          <span className="text-red-600 text-xs font-mono">
                            {d.matchPercentage.toFixed(0)}%
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {comparison.anggotaComparison.length > 0 && (
            <div>
              <h4 className="font-semibold text-slate-800 mb-3">
                Anggota Keluarga
              </h4>
              <div className="space-y-3">
                {comparison.anggotaComparison.map((a) => (
                  <div key={a.index} className="bg-slate-50 rounded-xl p-4">
                    <div className="flex justify-between items-center mb-2">
                      <span className="font-semibold text-slate-800">
                        #{a.index} · {a.nama}
                      </span>
                      <span
                        className={`text-sm font-semibold ${
                          a.matchPercentage >= 80
                            ? "text-emerald-600"
                            : a.matchPercentage >= 50
                              ? "text-amber-600"
                              : "text-red-600"
                        }`}
                      >
                        {a.matchPercentage.toFixed(1)}%
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                      {[
                        { label: "NIK", m: a.nik },
                        { label: "Tgl Lahir", m: a.tanggalLahir },
                        { label: "Tempat Lahir", m: a.tempatLahir },
                        { label: "JK", m: a.jenisKelamin },
                        { label: "Agama", m: a.agama },
                        { label: "Pendidikan", m: a.pendidikan },
                        { label: "Pekerjaan", m: a.pekerjaan },
                        { label: "Status", m: a.statusPerkawinan },
                      ].map(({ label, m }) => (
                        <div key={label} className="flex gap-1">
                          <span className="text-slate-500">{label}:</span>
                          {m.match ? (
                            <span className="text-emerald-700">
                              {m.manual || "-"}
                            </span>
                          ) : (
                            <span className="text-red-600">
                              {m.manual || "-"}{" "}
                              <span className="text-slate-400">≠</span>{" "}
                              {m.ai || "-"}
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function exportCSV(
  manualData: Record<string, unknown>,
  modelResults: Record<string, ModelResult>,
  ocrMetrics: OCRMetrics | undefined,
  waktuInput: number,
) {
  const rows: string[][] = [];
  rows.push([
    "Model",
    "Status",
    "CER (%)",
    "WER (%)",
    "Field Match (%)",
    "Anggota Match (%)",
    "Waktu OCR (ms)",
    "Waktu AI (ms)",
    "Waktu Total (ms)",
    "Waktu Manual (s)",
    "Error",
  ]);

  if (ocrMetrics) {
    rows.push([
      "OCR (raw)",
      "OK",
      ocrMetrics.cer.toFixed(2),
      ocrMetrics.wer.toFixed(2),
      "-",
      "-",
      "-",
      "-",
      "-",
      String(waktuInput),
      "",
    ]);
  }

  for (const modelId of Object.keys(modelResults)) {
    const r = modelResults[modelId];
    if (r.error || !r.data) {
      rows.push([
        modelId,
        "Gagal",
        "-",
        "-",
        "-",
        "-",
        String(r.timings.waktuOCR),
        String(r.timings.waktuAI),
        String(r.timings.waktuTotalAI),
        String(waktuInput),
        r.error || "",
      ]);
      continue;
    }
    const cmp = compareKKData(manualData, buildAiRecord(r.data));
    rows.push([
      modelId,
      "OK",
      cmp.cer.toFixed(2),
      cmp.wer.toFixed(2),
      cmp.fieldMatch.toFixed(2),
      cmp.anggotaMatch.toFixed(2),
      String(r.timings.waktuOCR),
      String(r.timings.waktuAI),
      String(r.timings.waktuTotalAI),
      String(waktuInput),
      "",
    ]);
  }

  const csv = rows
    .map((row) =>
      row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","),
    )
    .join("\n");

  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  const date = new Date().toISOString().slice(0, 19).replace(/[T:]/g, "-");
  link.download = `kk-comparison-${date}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

export function ComparisonTable({
  manualData,
  modelResults,
  waktuInput,
  ocrMetrics,
}: Props) {
  const [selectedModel, setSelectedModel] = useState<string | null>(null);

  const modelIds = Object.keys(modelResults);

  const selectedComparison = useMemo(() => {
    if (!selectedModel || !modelResults[selectedModel]?.data) return null;
    return compareKKData(
      manualData,
      buildAiRecord(modelResults[selectedModel].data!),
    );
  }, [selectedModel, modelResults, manualData]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-800">
            Hasil Perbandingan
          </h2>
          <p className="text-sm text-slate-500">
            Waktu input manual:{" "}
            <span className="font-mono">{formatTime(waktuInput)}</span>
          </p>
        </div>
        <button
          onClick={() =>
            exportCSV(manualData, modelResults, ocrMetrics, waktuInput)
          }
          className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-lg font-medium hover:bg-emerald-700 transition-colors text-sm"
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
              d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2M7 10l5 5m0 0l5-5m-5 5V4"
            />
          </svg>
          Export CSV
        </button>
      </div>

      {ocrMetrics && <OCRQualityCard ocrMetrics={ocrMetrics} />}

      <div>
        <h3 className="text-lg font-bold text-slate-800 mb-3">
          Akurasi AI Extraction
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {modelIds.map((id) => (
            <ResultCard
              key={id}
              modelId={id}
              result={modelResults[id]}
              manualData={manualData}
              waktuInput={waktuInput}
              onViewDetail={() => setSelectedModel(id)}
            />
          ))}
        </div>
      </div>

      {selectedModel && selectedComparison && (
        <DetailModal
          modelId={selectedModel}
          comparison={selectedComparison}
          onClose={() => setSelectedModel(null)}
        />
      )}
    </div>
  );
}
