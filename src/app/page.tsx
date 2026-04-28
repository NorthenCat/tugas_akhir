'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'

interface SessionData {
  id: string
  namaKepalaKeluarga: string | null
  noKK: string | null
  createdAt: string
  waktuInput: number | null
  waktuTotalAI: number | null
  isValidKK: boolean
  status: 'draft' | 'manual_done' | 'complete'
}

export default function Home() {
  const router = useRouter()
  const [sessions, setSessions] = useState<SessionData[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadSessions()
  }, [])

  const loadSessions = async () => {
    setLoading(true)
    try {
      const response = await fetch('/api/history')
      const result = await response.json()
      if (result.success) {
        const data = result.data.map((kk: {
          id: string
          namaKepalaKeluarga: string | null
          noKK: string | null
          createdAt: Date
          waktuInput: number | null
          waktuTotalAI: number | null
          isValidKK: boolean
        }) => ({
          ...kk,
          createdAt: new Date(kk.createdAt).toLocaleString('id-ID', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
          }),
          status: !kk.waktuInput && !kk.waktuTotalAI 
            ? 'draft' 
            : kk.waktuInput && !kk.waktuTotalAI 
            ? 'manual_done' 
            : 'complete',
        }))
        setSessions(data)
      }
    } catch (error) {
      console.error('Error loading sessions:', error)
    } finally {
      setLoading(false)
    }
  }

  const deleteSession = async (id: string) => {
    if (!confirm('Yakin hapus data ini?')) return
    try {
      await fetch(`/api/history?id=${id}`, { method: 'DELETE' })
      loadSessions()
    } catch (error) {
      console.error('Error deleting:', error)
    }
  }

  const getStatusBadge = (status: string) => {
    const badges: Record<string, { bg: string; textColor: string; label: string }> = {
      draft: { bg: 'bg-slate-100', textColor: 'text-slate-600', label: 'Draft' },
      manual_done: { bg: 'bg-yellow-100', textColor: 'text-yellow-600', label: 'Input Selesai' },
      complete: { bg: 'bg-emerald-100', textColor: 'text-emerald-600', label: 'Selesai' },
    }
    return badges[status] || badges.draft
  }

  const formatTime = (seconds: number | null) => {
    if (seconds === null) return '-'
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center">
                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </div>
              <div>
                <h1 className="text-xl font-bold text-slate-800">KK Extractor</h1>
                <p className="text-xs text-slate-500">Dokumen Kartu Keluarga</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => router.push('/settings')}
                className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
                title="Settings"
              >
                <svg className="w-5 h-5 text-slate-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c1.86-1.278 4.005-1.278 5.864 0M12 12a3 3 0 100-6 3 3 0 000 6zm0 0v5m0-5h.01M5.373 19.357c.34-1.155.604-2.35.782-3.546a11.11 11.11 0 01-.782 1.545m8.818 2.002c-.178.002-.355.002-.533.002m-4.248.002c-.178 0-.355 0-.533 0" />
                </svg>
              </button>
              {sessions.length > 0 && (
                <span className="bg-slate-100 px-3 py-1 rounded-full">
                  {sessions.length} sesi
                </span>
              )}
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        {/* Hero Section - Start New */}
        <section className="bg-white rounded-2xl shadow-sm border border-slate-200 p-8 sm:p-12 mb-8 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-blue-600/5 rounded-full -translate-y-1/2 translate-x-1/2" />
          <div className="absolute bottom-0 left-0 w-48 h-48 bg-orange-500/5 rounded-full translate-y-1/2 -translate-x-1/2" />
          
          <div className="relative flex flex-col items-center text-center">
            <div className="w-20 h-20 bg-gradient-to-br from-blue-600 to-blue-500 rounded-2xl flex items-center justify-center mb-6 shadow-lg shadow-[x2563EB]/30">
              <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
              </svg>
            </div>
            
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-800 mb-3">
              Mulai Pengujian Baru
            </h2>
            <p className="text-slate-500 max-w-md mb-8">
              Ekstraksi data KK secara manual kemudian bandingkan dengan hasil AI. 
              Lacak waktu dan akurasi dengan mudah.
            </p>
            
            <button
              onClick={() => router.push('/session/new')}
              className="btn-cta flex items-center gap-2"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
              </svg>
              Mulai Pengujian
            </button>
          </div>
        </section>

        {/* History Section */}
        <section className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-lg font-bold text-slate-800">Riwayat Pengujian</h3>
              <p className="text-sm text-slate-500">List sesi yang tersimpan</p>
            </div>
            <button
              onClick={loadSessions}
              className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
              title="Refresh"
            >
              <svg className="w-5 h-5 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
            </button>
          </div>
          
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : sessions.length === 0 ? (
            <div className="text-center py-12">
              <div className="w-16 h-16 bg-slate-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </div>
              <p className="text-slate-500 font-medium">Belum ada pengujian</p>
              <p className="text-sm text-slate-400 mt-1">Klik &quot;Mulai Pengujian&quot; untuk memulai</p>
            </div>
          ) : (
            <div className="space-y-3">
              {sessions.map((session) => {
                const badge = getStatusBadge(session.status)
                return (
                  <div
                    key={session.id}
                    className="bg-white rounded-2xl shadow-sm border border-slate-200 p-4 flex items-center justify-between hover:shadow-md hover:border-slate-300 transition-all cursor-pointer"
                  >
                    <div className="flex items-center gap-4 flex-1 min-w-0">
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${badge.bg}`}>
                        <span className={`text-lg ${badge.textColor}`}></span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-slate-800 truncate">
                          {session.namaKepalaKeluarga || 'Belum ada data'}
                        </p>
                        <div className="flex items-center gap-3 mt-1 text-sm text-slate-500">
                          <span>{session.noKK || 'No. KK belum ada'}</span>
                          <span>•</span>
                          <span>{session.createdAt}</span>
                        </div>
                        <div className="flex items-center gap-3 mt-2">
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${badge.bg} ${badge.textColor}`}>
                            {badge.label}
                          </span>
                          {session.waktuInput !== null && (
                            <span className="text-xs text-slate-500 flex items-center gap-1">
                              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                              </svg>
                              Manual: {formatTime(session.waktuInput)}
                            </span>
                          )}
                          {session.waktuTotalAI !== null && (
                            <span className="text-xs text-slate-500 flex items-center gap-1">
                              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                              </svg>
                              AI: {(session.waktuTotalAI / 1000).toFixed(1)}s
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 ml-4">
                      {session.status !== 'complete' && (
                        <button
                          onClick={() => router.push(`/session/${session.id}`)}
                          className="btn-primary py-2 px-4 text-sm"
                        >
                          Lanjutkan
                        </button>
                      )}
                      <button
                        onClick={() => router.push(`/session/${session.id}`)}
                        className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
                        title="Lihat"
                      >
                        <svg className="w-5 h-5 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                        </svg>
                      </button>
                      <button
                        onClick={() => deleteSession(session.id)}
                        className="p-2 hover:bg-red-50 rounded-lg transition-colors"
                        title="Hapus"
                      >
                        <svg className="w-5 h-5 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 mt-auto">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <p className="text-center text-sm text-slate-400">
            KK Extractor • Built with Next.js & TailwindCSS
          </p>
        </div>
      </footer>
    </div>
  )
}