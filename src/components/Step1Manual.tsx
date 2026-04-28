"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { TimerDisplay } from "./TimerDisplay";

interface Props {
  onSubmit: (data: {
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
      noPaspor?: string;
      noKITAP?: string;
      ayah?: string;
      ibu?: string;
    }>;
  }) => void;
  loading?: boolean;
  initialData?: {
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
    anggotaKeluarga?: Array<{
      namaLengkap?: string;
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
  } | null;
  existingStartTime?: number | null;
}

const AGAMA = [
  "ISLAM",
  "KRISTEN",
  "KATHOLIK",
  "HINDU",
  "BUDHA",
  "KONGHUCU",
  "LAINNYA",
];
const PENDIDIKAN = [
  "TIDAK/BELUM SEKOLAH",
  "SD",
  "SMP",
  "SMA",
  "D1",
  "D2",
  "D3",
  "D4",
  "S1",
  "S2",
  "S3",
];
const PEKERJAAN = [
  "BELUM/TIDAK BEKERJA",
  "SEKOLAH",
  "BURUH",
  "KARYAWAN",
  "PNS",
  "TNI/POLRI",
  "WIRASWASTA",
  "TANI",
  "NELAYAN",
  "LAINNYA",
];
const GOLDARAH = ["A", "B", "AB", "O", "TIDAK TAHU"];
const STATUS_KAWIN = ["BELUM KAWIN", "KAWIN", "CERAI HIDUP", "CERAI MATI"];
const HUBUNGAN = [
  "KEPALA KELUARGA",
  "ISTRI",
  "ANAK",
  "MENANTU",
  "CUCU",
  "ORTU",
  "MERTUA",
  "KELUARGA LAIN",
];
const KEWARGANEGARAAN = ["WNI", "WNA"];

export function Step1Manual({
  onSubmit,
  loading,
  initialData,
  existingStartTime,
}: Props) {
  const [startTime, setStartTime] = useState<number | null>(
    existingStartTime || null,
  );
  const [formData, setFormData] = useState({
    namaKepalaKeluarga: initialData?.namaKepalaKeluarga || "",
    noKK: initialData?.noKK || "",
    kkDisahkanTanggal: initialData?.kkDisahkanTanggal || "",
    alamat: initialData?.alamat || "",
    rt: initialData?.rt || "",
    rw: initialData?.rw || "",
    kodePos: initialData?.kodePos || "",
    desaKelurahan: initialData?.desaKelurahan || "",
    kecamatan: initialData?.kecamatan || "",
    kabupatenKota: initialData?.kabupatenKota || "",
    provinsi: initialData?.provinsi || "",
  });

  const [anggota, setAnggota] = useState<
    Array<{
      namaLengkap: string;
      nik: string;
      jenisKelamin: string;
      tempatLahir: string;
      tanggalLahir: string;
      agama: string;
      pendidikan: string;
      jenisPekerjaan: string;
      golDarah: string;
      statusPerkawinan: string;
      statusHubunganDalamKeluarga: string;
      kewarganegaraan: string;
      ayah: string;
      ibu: string;
    }>
  >(
    initialData?.anggotaKeluarga?.map((a) => ({
      namaLengkap: a.namaLengkap || "",
      nik: a.nik || "",
      jenisKelamin: a.jenisKelamin || "LAKI-LAKI",
      tempatLahir: a.tempatLahir || "",
      tanggalLahir: a.tanggalLahir || "",
      agama: a.agama || "ISLAM",
      pendidikan: a.pendidikan || "",
      jenisPekerjaan: a.jenisPekerjaan || "",
      golDarah: a.golDarah || "",
      statusPerkawinan: a.statusPerkawinan || "BELUM KAWIN",
      statusHubunganDalamKeluarga:
        a.statusHubunganDalamKeluarga || "KEPALA KELUARGA",
      kewarganegaraan: a.kewarganegaraan || "WNI",
      ayah: a.ayah || "",
      ibu: a.ibu || "",
    })) || [
      {
        namaLengkap: "",
        nik: "",
        jenisKelamin: "LAKI-LAKI",
        tempatLahir: "",
        tanggalLahir: "",
        agama: "ISLAM",
        pendidikan: "",
        jenisPekerjaan: "",
        golDarah: "",
        statusPerkawinan: "BELUM KAWIN",
        statusHubunganDalamKeluarga: "KEPALA KELUARGA",
        kewarganegaraan: "WNI",
        ayah: "",
        ibu: "",
      },
    ],
  );

  const handleFormChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
      if (!startTime) setStartTime(Date.now());
      setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    },
    [startTime],
  );

  const handleAnggotaChange = useCallback(
    (index: number, field: string, value: string) => {
      if (!startTime) setStartTime(Date.now());
      setAnggota((prev) => {
        const updated = [...prev];
        updated[index] = { ...updated[index], [field]: value };
        return updated;
      });
    },
    [startTime],
  );

  const addAnggota = () => {
    if (!startTime) setStartTime(Date.now());
    setAnggota((prev) => [
      ...prev,
      {
        namaLengkap: "",
        nik: "",
        jenisKelamin: "LAKI-LAKI",
        tempatLahir: "",
        tanggalLahir: "",
        agama: "ISLAM",
        pendidikan: "",
        jenisPekerjaan: "",
        golDarah: "",
        statusPerkawinan: "BELUM KAWIN",
        statusHubunganDalamKeluarga: "ANAK",
        kewarganegaraan: "WNI",
        ayah: "",
        ibu: "",
      },
    ]);
  };

  const removeAnggota = (index: number) => {
    if (anggota.length > 1) {
      setAnggota((prev) => prev.filter((_, i) => i !== index));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const waktuInput = startTime
      ? Math.floor((Date.now() - startTime) / 1000)
      : 0;

    onSubmit({
      ...formData,
      waktuInput,
      anggotaKeluarga: anggota,
    });
  };

  const inputClass =
    "w-full px-4 py-3 rounded-xl border border-slate-300 bg-white text-slate-800 placeholder:text-slate-400 focus:ring-2 focus:ring-blue-600 focus:border-blue-600 transition-all duration-150 text-sm";
  const labelClass = "block text-sm font-medium text-slate-700 mb-1.5";

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 sm:p-8">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 bg-[#2563EB] rounded-xl flex items-center justify-center">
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
              d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2l2.828-2.828z"
            />
          </svg>
        </div>
        <h2 className="text-xl font-bold text-slate-800">
          Tahap 1: Input Manual
        </h2>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="bg-[#EFF6FF] rounded-xl p-4 sm:p-5">
          <h3 className="font-semibold text-[#1E40AF] mb-3">Data Keluarga</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Nama Kepala Keluarga *</label>
              <input
                type="text"
                name="namaKepalaKeluarga"
                value={formData.namaKepalaKeluarga}
                onChange={handleFormChange}
                className={inputClass}
                placeholder="NAMA LENGKAP"
                required
              />
            </div>
            <div>
              <label className={labelClass}>No KK (16 digit) *</label>
              <input
                type="text"
                name="noKK"
                value={formData.noKK}
                onChange={handleFormChange}
                className={inputClass}
                placeholder="1234567890123456"
                maxLength={16}
                required
              />
            </div>
            <div>
              <label className={labelClass}>KK Disahkan Tanggal</label>
              <input
                type="date"
                name="kkDisahkanTanggal"
                value={formData.kkDisahkanTanggal}
                onChange={handleFormChange}
                className={inputClass}
              />
            </div>
          </div>
        </div>

        <div className="bg-[#ECFDF5] rounded-xl p-4 sm:p-5">
          <h3 className="font-semibold text-[#065F46] mb-3">Alamat</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className={labelClass}>Alamat</label>
              <input
                type="text"
                name="alamat"
                value={formData.alamat}
                onChange={handleFormChange}
                className={inputClass}
                placeholder="ALAMAT LENGKAP"
              />
            </div>
            <div>
              <label className={labelClass}>RT</label>
              <input
                type="text"
                name="rt"
                value={formData.rt}
                onChange={handleFormChange}
                className={inputClass}
                placeholder="003"
                maxLength={3}
              />
            </div>
            <div>
              <label className={labelClass}>RW</label>
              <input
                type="text"
                name="rw"
                value={formData.rw}
                onChange={handleFormChange}
                className={inputClass}
                placeholder="02"
                maxLength={2}
              />
            </div>
            <div>
              <label className={labelClass}>Kode Pos</label>
              <input
                type="text"
                name="kodePos"
                value={formData.kodePos}
                onChange={handleFormChange}
                className={inputClass}
                placeholder="12345"
              />
            </div>
            <div>
              <label className={labelClass}>Desa/Kelurahan</label>
              <input
                type="text"
                name="desaKelurahan"
                value={formData.desaKelurahan}
                onChange={handleFormChange}
                className={inputClass}
                placeholder="NAMA DESA/KELURAHAN"
              />
            </div>
            <div>
              <label className={labelClass}>Kecamatan</label>
              <input
                type="text"
                name="kecamatan"
                value={formData.kecamatan}
                onChange={handleFormChange}
                className={inputClass}
                placeholder="NAMA KECAMATAN"
              />
            </div>
            <div>
              <label className={labelClass}>Kabupaten/Kota</label>
              <input
                type="text"
                name="kabupatenKota"
                value={formData.kabupatenKota}
                onChange={handleFormChange}
                className={inputClass}
                placeholder="NAMA KABUPATEN/KOTA"
              />
            </div>
            <div>
              <label className={labelClass}>Provinsi</label>
              <input
                type="text"
                name="provinsi"
                value={formData.provinsi}
                onChange={handleFormChange}
                className={inputClass}
                placeholder="NAMA PROVINSI"
              />
            </div>
          </div>
        </div>

        <div className="bg-[#F5F3FF] rounded-xl p-4 sm:p-5">
          <div className="flex justify-between items-center mb-3">
            <h3 className="font-semibold text-gray-800">Anggota Keluarga</h3>
            <button
              type="button"
              onClick={addAnggota}
              className="text-sm bg-[#7C3AED] text-white px-3 py-1.5 rounded-lg hover:bg-[#6D28D9] transition-colors"
            >
              + Tambah
            </button>
          </div>

          {anggota.map((a, idx) => (
            <div
              key={idx}
              className="border border-violet-200 rounded-xl p-4 mb-4"
            >
              <div className="flex justify-between items-center mb-3">
                <span className="font-medium text-purple-800">
                  Anggota {idx + 1}
                </span>
                {anggota.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeAnggota(idx)}
                    className="text-red-600 text-sm hover:underline"
                  >
                    Hapus
                  </button>
                )}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className={labelClass}>Nama Lengkap</label>
                  <input
                    type="text"
                    value={a.namaLengkap}
                    onChange={(e) =>
                      handleAnggotaChange(idx, "namaLengkap", e.target.value)
                    }
                    className={inputClass}
                    placeholder="NAMA LENGKAP"
                  />
                </div>
                <div>
                  <label className={labelClass}>NIK</label>
                  <input
                    type="text"
                    value={a.nik}
                    onChange={(e) =>
                      handleAnggotaChange(idx, "nik", e.target.value)
                    }
                    className={inputClass}
                    placeholder="1234567890123456"
                    maxLength={16}
                  />
                </div>
                <div>
                  <label className={labelClass}>Jenis Kelamin</label>
                  <select
                    value={a.jenisKelamin}
                    onChange={(e) =>
                      handleAnggotaChange(idx, "jenisKelamin", e.target.value)
                    }
                    className={inputClass}
                  >
                    <option value="LAKI-LAKI">LAKI-LAKI</option>
                    <option value="PEREMPUAN">PEREMPUAN</option>
                  </select>
                </div>
                <div>
                  <label className={labelClass}>Tempat Lahir</label>
                  <input
                    type="text"
                    value={a.tempatLahir}
                    onChange={(e) =>
                      handleAnggotaChange(idx, "tempatLahir", e.target.value)
                    }
                    className={inputClass}
                    placeholder="KOTA"
                  />
                </div>
                <div>
                  <label className={labelClass}>Tanggal Lahir</label>
                  <input
                    type="date"
                    value={a.tanggalLahir}
                    onChange={(e) =>
                      handleAnggotaChange(idx, "tanggalLahir", e.target.value)
                    }
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Agama</label>
                  <select
                    value={a.agama}
                    onChange={(e) =>
                      handleAnggotaChange(idx, "agama", e.target.value)
                    }
                    className={inputClass}
                  >
                    {AGAMA.map((ag) => (
                      <option key={ag} value={ag}>
                        {ag}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={labelClass}>Pendidikan</label>
                  <input
                    type="text"
                    value={a.pendidikan}
                    onChange={(e) =>
                      handleAnggotaChange(idx, "pendidikan", e.target.value)
                    }
                    className={inputClass}
                    placeholder="SD/SMP/SMA/D1/S1/etc"
                  />
                </div>
                <div>
                  <label className={labelClass}>Pekerjaan</label>
                  <input
                    type="text"
                    value={a.jenisPekerjaan}
                    onChange={(e) =>
                      handleAnggotaChange(idx, "jenisPekerjaan", e.target.value)
                    }
                    className={inputClass}
                    placeholder="BURUH/KARYAWAN/PNS/etc"
                  />
                </div>
                <div>
                  <label className={labelClass}>Gol Darah</label>
                  <select
                    value={a.golDarah}
                    onChange={(e) =>
                      handleAnggotaChange(idx, "golDarah", e.target.value)
                    }
                    className={inputClass}
                  >
                    {GOLDARAH.map((gd) => (
                      <option key={gd} value={gd}>
                        {gd}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={labelClass}>Status Kawin</label>
                  <input
                    type="text"
                    value={a.statusPerkawinan}
                    onChange={(e) =>
                      handleAnggotaChange(
                        idx,
                        "statusPerkawinan",
                        e.target.value,
                      )
                    }
                    className={inputClass}
                    placeholder="BELUM KAWIN/KAWIN/CERAI ETC"
                  />
                </div>
                <div>
                  <label className={labelClass}>Hubungan</label>
                  <select
                    value={a.statusHubunganDalamKeluarga}
                    onChange={(e) =>
                      handleAnggotaChange(
                        idx,
                        "statusHubunganDalamKeluarga",
                        e.target.value,
                      )
                    }
                    className={inputClass}
                  >
                    {HUBUNGAN.map((hb) => (
                      <option key={hb} value={hb}>
                        {hb}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={labelClass}>Kewarganegaraan</label>
                  <select
                    value={a.kewarganegaraan}
                    onChange={(e) =>
                      handleAnggotaChange(
                        idx,
                        "kewarganegaraan",
                        e.target.value,
                      )
                    }
                    className={inputClass}
                  >
                    {KEWARGANEGARAAN.map((kw) => (
                      <option key={kw} value={kw}>
                        {kw}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={labelClass}>Nama Ayah</label>
                  <input
                    type="text"
                    value={a.ayah}
                    onChange={(e) =>
                      handleAnggotaChange(idx, "ayah", e.target.value)
                    }
                    className={inputClass}
                    placeholder="NAMA AYAH"
                  />
                </div>
                <div>
                  <label className={labelClass}>Nama Ibu</label>
                  <input
                    type="text"
                    value={a.ibu}
                    onChange={(e) =>
                      handleAnggotaChange(idx, "ibu", e.target.value)
                    }
                    className={inputClass}
                    placeholder="NAMA IBU"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="flex justify-between items-center pt-4">
          <TimerDisplay startTime={startTime} label="Waktu Input" />
          <button type="submit" disabled={loading} className="btn-primary">
            {loading ? "Menyimpan..." : "Simpan Manual"}
          </button>
        </div>
      </form>
    </div>
  );
}
