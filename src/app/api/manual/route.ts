import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    const {
      id,
      namaKepalaKeluarga,
      noKK,
      kkDisahkanTanggal,
      alamat,
      rt,
      rw,
      kodePos,
      desaKelurahan,
      kecamatan,
      kabupatenKota,
      provinsi,
      waktuInput,
      anggotaKeluarga,
    } = body

    if (id) {
      const existing = await prisma.kKU.findUnique({
        where: { id },
        include: { anggotaKeluarga: true },
      })

      if (existing) {
        await prisma.anggotaKeluarga.deleteMany({ where: { kkId: id } })
        
        const updated = await prisma.kKU.update({
          where: { id },
          data: {
            namaKepalaKeluarga: namaKepalaKeluarga || null,
            noKK: noKK || null,
            kkDisahkanTanggal: kkDisahkanTanggal || null,
            alamat: alamat || null,
            rt: rt || null,
            rw: rw || null,
            kodePos: kodePos || null,
            desaKelurahan: desaKelurahan || null,
            kecamatan: kecamatan || null,
            kabupatenKota: kabupatenKota || null,
            provinsi: provinsi || null,
            waktuInput: waktuInput || existing.waktuInput,
            isValidKK: !!noKK && noKK.length === 16,
            anggotaKeluarga: {
              create:
                anggotaKeluarga?.map((anggota: {
                  namaLengkap: string
                  nik?: string
                  jenisKelamin?: string
                  tempatLahir?: string
                  tanggalLahir?: string
                  agama?: string
                  pendidikan?: string
                  jenisPekerjaan?: string
                  golDarah?: string
                  statusPerkawinan?: string
                  statusHubunganDalamKeluarga?: string
                  kewarganegaraan?: string
                  noPaspor?: string
                  noKITAP?: string
                  ayah?: string
                  ibu?: string
                }) => ({
                  namaLengkap: anggota.namaLengkap || null,
                  nik: anggota.nik || null,
                  jenisKelamin: anggota.jenisKelamin || null,
                  tempatLahir: anggota.tempatLahir || null,
                  tanggalLahir: anggota.tanggalLahir || null,
                  agama: anggota.agama || null,
                  pendidikan: anggota.pendidikan || null,
                  jenisPekerjaan: anggota.jenisPekerjaan || null,
                  golDarah: anggota.golDarah || null,
                  statusPerkawinan: anggota.statusPerkawinan || null,
                  statusHubunganDalamKeluarga:
                    anggota.statusHubunganDalamKeluarga || null,
                  kewarganegaraan: anggota.kewarganegaraan || null,
                  noPaspor: anggota.noPaspor || null,
                  noKITAP: anggota.noKITAP || null,
                  ayah: anggota.ayah || null,
                  ibu: anggota.ibu || null,
                })) || [],
            },
          },
        })

        return NextResponse.json({
          success: true,
          id: updated.id,
          waktuInput: updated.waktuInput,
        })
      }
    }

    const kk = await prisma.kKU.create({
      data: {
        namaKepalaKeluarga: namaKepalaKeluarga || null,
        noKK: noKK || null,
        kkDisahkanTanggal: kkDisahkanTanggal || null,
        alamat: alamat || null,
        rt: rt || null,
        rw: rw || null,
        kodePos: kodePos || null,
        desaKelurahan: desaKelurahan || null,
        kecamatan: kecamatan || null,
        kabupatenKota: kabupatenKota || null,
        provinsi: provinsi || null,
        waktuInput: waktuInput || 0,
        isValidKK: !!noKK && noKK.length === 16,
        anggotaKeluarga: {
          create:
            anggotaKeluarga?.map((anggota: {
              namaLengkap: string
              nik?: string
              jenisKelamin?: string
              tempatLahir?: string
              tanggalLahir?: string
              agama?: string
              pendidikan?: string
              jenisPekerjaan?: string
              golDarah?: string
              statusPerkawinan?: string
              statusHubunganDalamKeluarga?: string
              kewarganegaraan?: string
              noPaspor?: string
              noKITAP?: string
              ayah?: string
              ibu?: string
            }) => ({
              namaLengkap: anggota.namaLengkap || null,
              nik: anggota.nik || null,
              jenisKelamin: anggota.jenisKelamin || null,
              tempatLahir: anggota.tempatLahir || null,
              tanggalLahir: anggota.tanggalLahir || null,
              agama: anggota.agama || null,
              pendidikan: anggota.pendidikan || null,
              jenisPekerjaan: anggota.jenisPekerjaan || null,
              golDarah: anggota.golDarah || null,
              statusPerkawinan: anggota.statusPerkawinan || null,
              statusHubunganDalamKeluarga:
                anggota.statusHubunganDalamKeluarga || null,
              kewarganegaraan: anggota.kewarganegaraan || null,
              noPaspor: anggota.noPaspor || null,
              noKITAP: anggota.noKITAP || null,
              ayah: anggota.ayah || null,
              ibu: anggota.ibu || null,
            })) || [],
        },
      },
      include: {
        anggotaKeluarga: true,
      },
    })

    return NextResponse.json({
      success: true,
      id: kk.id,
      waktuInput: kk.waktuInput,
    })
  } catch (error) {
    console.error('Error saving manual data:', error)
    return NextResponse.json(
      { error: 'Failed to save manual data' },
      { status: 500 }
    )
  }
}