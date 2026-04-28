"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter, useParams } from "next/navigation";
import { Step1Manual } from "@/components/Step1Manual";
import { Step2Upload } from "@/components/Step2Upload";
import { ComparisonTable } from "@/components/ComparisonTable";
import { compareKKData, ComparisonResult } from "@/lib/compare";

type Step = 1 | 2 | 3;

interface ManualData {
  namaKepalaKeluarga: string;
  noKK: string;
  kkDisahkanTanggal: string;
  alamat: string;
  rt: string;
  rw: string;
  kodePos: string;
  desaKelurahan: string;
  kecamatan: string;
  kabupatenKota: string;
  provinsi: string;
  waktuInput: number;
  anggotaKeluarga: Array<{
    namaLengkap: string;
    nik?: string;
    jenisKelamin?: string;
    tempatLahir?: string;
    tanggalLahir?: string;
    agama?: string;
    pendidikan?: string;
    jenisPekerjaan?: string;
    golDarah?: string;
    statusPerkawinan?: string;
    statusHubunganDalamKeluarga?: string;
    kewarganegaraan?: string;
    ayah?: string;
    ibu?: string;
  }>;
}

export default function SessionPage() {
  const params = useParams();
  const router = useRouter();
  const sessionId = params.id as string;

  const [loading, setLoading] = useState(true);
  const [step, setStep] = useState<Step>(1);
  const [timings, setTimings] = useState({
    waktuUpload: 0,
    waktuOCR: 0,
    waktuAI: 0,
    waktuTotalAI: 0,
  });
  const [manualData, setManualData] = useState<ManualData | null>(null);
  const [aiResult, setAiResult] = useState<string | null>(null);
  const [modelResults, setModelResults] = useState<
    Record<
      string,
      {
        timings: {
          waktuUpload: number;
          waktuOCR: number;
          waktuAI: number;
          waktuTotalAI: number;
        };
        data: Record<string, unknown> | null;
      }
    >
  >({});
  const [waktuInput, setWaktuInput] = useState<number>(0);
  const [startTimeForManual, setStartTimeForManual] = useState<number | null>(
    null,
  );
  const [ocrMetrics, setOcrMetrics] = useState<
    { cer: number; wer: number; ocrText: string } | undefined
  >(undefined);

  useEffect(() => {
    if (sessionId && sessionId !== "new") {
      loadSession();
    } else {
      setLoading(false);
    }
  }, [sessionId]);

  const loadSession = async () => {
    setLoading(true);
    try {
      const response = await fetch(`/api/session/${sessionId}`);
      const result = await response.json();
      if (result.success && result.data) {
        const data = result.data;
        if (data.waktuInput) {
          setWaktuInput(data.waktuInput);
          setStartTimeForManual(Date.now() - data.waktuInput * 1000);
          const formData: ManualData = {
            namaKepalaKeluarga: data.namaKepalaKeluarga || "",
            noKK: data.noKK || "",
            kkDisahkanTanggal: data.kkDisahkanTanggal || "",
            alamat: data.alamat || "",
            rt: data.rt || "",
            rw: data.rw || "",
            kodePos: data.kodePos || "",
            desaKelurahan: data.desaKelurahan || "",
            kecamatan: data.kecamatan || "",
            kabupatenKota: data.kabupatenKota || "",
            provinsi: data.provinsi || "",
            waktuInput: data.waktuInput || 0,
            anggotaKeluarga:
              data.anggotaKeluarga?.map(
                (a: {
                  namaLengkap: string | null;
                  nik: string | null;
                  jenisKelamin: string | null;
                  tempatLahir: string | null;
                  tanggalLahir: string | null;
                  agama: string | null;
                  pendidikan: string | null;
                  jenisPekerjaan: string | null;
                  golDarah: string | null;
                  statusPerkawinan: string | null;
                  statusHubunganDalamKeluarga: string | null;
                  kewarganegaraan: string | null;
                  ayah: string | null;
                  ibu: string | null;
                }) => ({
                  namaLengkap: a.namaLengkap || "",
                  nik: a.nik || undefined,
                  jenisKelamin: a.jenisKelamin || undefined,
                  tempatLahir: a.tempatLahir || undefined,
                  tanggalLahir: a.tanggalLahir || undefined,
                  agama: a.agama || undefined,
                  pendidikan: a.pendidikan || undefined,
                  jenisPekerjaan: a.jenisPekerjaan || undefined,
                  golDarah: a.golDarah || undefined,
                  statusPerkawinan: a.statusPerkawinan || undefined,
                  statusHubunganDalamKeluarga:
                    a.statusHubunganDalamKeluarga || undefined,
                  kewarganegaraan: a.kewarganegaraan || undefined,
                  ayah: a.ayah || undefined,
                  ibu: a.ibu || undefined,
                }),
              ) || [],
          };
          setManualData(formData);
          setStep(2);
        }
        if (data.ocrText && (data.cerOCR != null || data.werOCR != null)) {
          setOcrMetrics({
            cer: data.cerOCR || 0,
            wer: data.werOCR || 0,
            ocrText: data.ocrText || "",
          });
        }
        if (data.aiResult) {
          setAiResult(data.aiResult);
          setTimings({
            waktuUpload: data.waktuUpload || 0,
            waktuOCR: data.waktuOCR || 0,
            waktuAI: data.waktuAI || 0,
            waktuTotalAI: data.waktuTotalAI || 0,
          });
          // Convert single aiResult to modelResults format for backward compatibility
          setModelResults({
            [data.modelAI || "gpt-4o-mini"]: {
              timings: {
                waktuUpload: data.waktuUpload || 0,
                waktuOCR: data.waktuOCR || 0,
                waktuAI: data.waktuAI || 0,
                waktuTotalAI: data.waktuTotalAI || 0,
              },
              data: JSON.parse(data.aiResult),
            },
          });
          setStep(3);
        }
      }
    } catch (error) {
      console.error("Error loading session:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleManualSubmit = useCallback(
    async (data: ManualData) => {
      setLoading(true);
      try {
        const response = await fetch("/api/manual", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...data,
            id: sessionId !== "new" ? sessionId : undefined,
          }),
        });
        const result = await response.json();
        if (result.success) {
          const newId = result.id || sessionId;
          if (sessionId === "new") {
            router.replace(`/session/${newId}`);
          } else {
            setWaktuInput(data.waktuInput);
            const formData: ManualData = {
              namaKepalaKeluarga: data.namaKepalaKeluarga,
              noKK: data.noKK,
              kkDisahkanTanggal: data.kkDisahkanTanggal,
              alamat: data.alamat,
              rt: data.rt,
              rw: data.rw,
              kodePos: data.kodePos,
              desaKelurahan: data.desaKelurahan,
              kecamatan: data.kecamatan,
              kabupatenKota: data.kabupatenKota,
              provinsi: data.provinsi,
              waktuInput: data.waktuInput,
              anggotaKeluarga: data.anggotaKeluarga,
            };
            setManualData(formData);
            setStep(2);
          }
        }
      } catch (error) {
        console.error("Error saving manual data:", error);
      } finally {
        setLoading(false);
      }
    },
    [sessionId, router],
  );

  const handleUpload = useCallback(
    async (file: File, models: string[], uploadSessionId?: string) => {
      setLoading(true);
      setTimings({
        waktuUpload: 0,
        waktuOCR: 0,
        waktuAI: 0,
        waktuTotalAI: 0,
      });
      setModelResults({});

      const formData = new FormData();
      formData.append("file", file);
      formData.append("models", JSON.stringify(models));
      if (uploadSessionId) {
        formData.append("sessionId", uploadSessionId);
      }

      try {
        console.log("Starting upload with models:", models);
        const response = await fetch("/api/extract", {
          method: "POST",
          body: formData,
        });
        const result = await response.json();
        console.log("Response status:", response.status);
        console.log("Response result:", result);

        if (result.success && result.results) {
          const modelKeys = Object.keys(result.results);
          console.log("Model keys:", modelKeys);

          const hasAnyData = modelKeys.some(
            (k) => result.results[k]?.data != null,
          );
          console.log("Has any data:", hasAnyData);

          if (!hasAnyData) {
            throw new Error("Semua model gagal diproses. Cek error di bawah.");
          }

          setModelResults(result.results);
          if (result.bestModel && result.results[result.bestModel]) {
            setAiResult(JSON.stringify(result.results[result.bestModel].data));
            setTimings(result.results[result.bestModel].timings);
          }
          if (result.metrics && typeof result.ocrText === "string") {
            setOcrMetrics({
              cer: result.metrics.cerOCR,
              wer: result.metrics.werOCR,
              ocrText: result.ocrText,
            });
          }
          setStep(3);
          return { ocrText: result.ocrText, modelResults: result.results };
        } else if (result.results) {
          const modelKeys = Object.keys(result.results);

          // Log detailed results for each model
          modelKeys.forEach((k) => {
            const r = result.results[k];
            console.log(`Model ${k}:`, {
              data: r?.data ? "OK" : "NULL",
              error: r?.error,
              timings: r?.timings,
            });
          });

          const hasAnyData = modelKeys.some(
            (k) => result.results[k]?.data != null,
          );
          const failedModels = modelKeys
            .filter((k) => !result.results[k]?.data)
            .join(", ");

          if (hasAnyData) {
            setModelResults(result.results);
            const bestModel = modelKeys.find(
              (k) => result.results[k]?.data != null,
            );
            if (bestModel) {
              setAiResult(JSON.stringify(result.results[bestModel].data));
              setTimings(result.results[bestModel].timings);
            }
            if (result.metrics && typeof result.ocrText === "string") {
              setOcrMetrics({
                cer: result.metrics.cerOCR,
                wer: result.metrics.werOCR,
                ocrText: result.ocrText,
              });
            }
            setStep(3);
            return { ocrText: result.ocrText, modelResults: result.results };
          } else {
            throw new Error(
              `Semua model gagal (${failedModels}). Kuota API mungkin habis.`,
            );
          }
        } else {
          console.log("API Result:", result);
          throw new Error(result.error || "Gagal memproses");
        }
      } catch (error) {
        console.error("Error processing:", error);
        throw error;
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  let comparison: ComparisonResult | null = null;

  if (manualData && aiResult) {
    try {
      const aiParsed = JSON.parse(aiResult);
      const manualRecord = {
        namaKepalaKeluarga: manualData.namaKepalaKeluarga,
        noKK: manualData.noKK,
        kkDisahkanTanggal: manualData.kkDisahkanTanggal,
        alamat: manualData.alamat,
        rt: manualData.rt,
        rw: manualData.rw,
        kodePos: manualData.kodePos,
        desaKelurahan: manualData.desaKelurahan,
        kecamatan: manualData.kecamatan,
        kabupatenKota: manualData.kabupatenKota,
        provinsi: manualData.provinsi,
        anggotaKeluarga: manualData.anggotaKeluarga,
      };
      const aiRecord = {
        namaKepalaKeluarga: aiParsed.NamaKepalaKeluarga,
        noKK: aiParsed.NoKK,
        kkDisahkanTanggal: aiParsed.KKDisahkanTanggal,
        alamat: aiParsed.Alamat,
        rt: aiParsed.RT,
        rw: aiParsed.RW,
        kodePos: aiParsed.KodePos,
        desaKelurahan: aiParsed.DesaKelurahan,
        kecamatan: aiParsed.Kecamatan,
        kabupatenKota: aiParsed.KabupatenKota,
        provinsi: aiParsed.Provinsi,
        AnggotaKeluarga: aiParsed.AnggotaKeluarga,
      };
      comparison = compareKKData(
        manualRecord as Record<string, unknown>,
        aiRecord as Record<string, unknown>,
      );
    } catch (e) {
      console.error("Error parsing AI result:", e);
    }
  }

  const manualRecord = manualData
    ? {
        namaKepalaKeluarga: manualData.namaKepalaKeluarga,
        noKK: manualData.noKK,
        kkDisahkanTanggal: manualData.kkDisahkanTanggal,
        alamat: manualData.alamat,
        rt: manualData.rt,
        rw: manualData.rw,
        kodePos: manualData.kodePos,
        desaKelurahan: manualData.desaKelurahan,
        kecamatan: manualData.kecamatan,
        kabupatenKota: manualData.kabupatenKota,
        provinsi: manualData.provinsi,
      }
    : null;

  const aiRecord = aiResult
    ? (() => {
        try {
          return JSON.parse(aiResult);
        } catch {
          return null;
        }
      })()
    : null;

  return (
    <div className="min-h-screen bg-gray-100 py-8 px-4">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <button
            onClick={() => router.push("/")}
            className="flex items-center gap-2 text-gray-600 hover:text-gray-800"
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
                d="M15 19l-7-7 7-7"
              />
            </svg>
            Kembali
          </button>
          <h1 className="text-xl font-bold text-gray-800">
            Session #{sessionId.slice(0, 8)}
          </h1>
          <div className="w-20" />
        </div>

        <div className="flex justify-center mb-8">
          <div className="flex items-center gap-2">
            {([1, 2, 3] as Step[]).map((s) => (
              <div key={s} className="flex items-center">
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold ${
                    step === s
                      ? "bg-blue-600 text-white"
                      : step > s
                        ? "bg-green-500 text-white"
                        : "bg-gray-300 text-gray-600"
                  }`}
                >
                  {step > s ? "✓" : s}
                </div>
                <span
                  className={`ml-2 text-sm ${step >= s ? "text-gray-800" : "text-gray-500"}`}
                >
                  {s === 1 ? "Input" : s === 2 ? "Upload" : "Hasil"}
                </span>
                {s < 3 && (
                  <div
                    className={`w-8 h-1 mx-2 ${step > s ? "bg-green-500" : "bg-gray-300"}`}
                  />
                )}
              </div>
            ))}
          </div>
        </div>

        {loading &&
        Object.keys(modelResults).length === 0 &&
        Object.keys(manualData || {}).length === 0 ? (
          <div className="flex items-center justify-center py-20">
            <div className="text-center">
              <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
              <p className="text-slate-600">Memuat sesi...</p>
            </div>
          </div>
        ) : (
          <>
            {step === 1 && (
              <Step1Manual
                onSubmit={handleManualSubmit}
                loading={loading}
                initialData={manualData || undefined}
                existingStartTime={startTimeForManual || null}
              />
            )}

            {step === 2 && (
              <div>
                <div className="mb-4">
                  <button
                    onClick={() => setStep(1)}
                    className="flex items-center gap-2 text-blue-600 hover:text-blue-800 font-medium"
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
                        d="M15 19l-7-7 7-7"
                      />
                    </svg>
                    Edit Data Manual
                  </button>
                </div>
                <Step2Upload
                  onUpload={handleUpload}
                  loading={loading}
                  timings={timings}
                  sessionId={sessionId}
                />
              </div>
            )}

            {step === 3 &&
              (Object.keys(modelResults).length > 0 || loading) && (
                <>
                  {loading && Object.keys(modelResults).length === 0 ? (
                    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-8 text-center">
                      <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
                      <p className="text-slate-600 font-medium">
                        Memproses model...
                      </p>
                      <p className="text-sm text-slate-400 mt-1">
                        Tunggu sebentar
                      </p>
                    </div>
                  ) : Object.keys(modelResults).length > 0 ? (
                    <ComparisonTable
                      manualData={
                        manualRecord as unknown as Record<string, unknown>
                      }
                      modelResults={modelResults}
                      ocrMetrics={ocrMetrics}
                      waktuInput={waktuInput}
                    />
                  ) : null}
                </>
              )}

            {step === 3 && !loading && (
              <div className="mt-6 text-center flex justify-center gap-4">
                <button
                  onClick={() => {
                    setAiResult(null);
                    setTimings({
                      waktuUpload: 0,
                      waktuOCR: 0,
                      waktuAI: 0,
                      waktuTotalAI: 0,
                    });
                    setModelResults({});
                    setStep(2);
                  }}
                  className="bg-orange-500 text-white px-6 py-3 rounded-lg font-semibold hover:bg-orange-600"
                >
                  Upload Ulang Gambar AI
                </button>
                <button
                  onClick={() => router.push("/")}
                  className="bg-gray-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-gray-700"
                >
                  Selesai
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
