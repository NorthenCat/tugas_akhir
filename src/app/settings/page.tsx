"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

const OPENAI_MODELS = [
  { id: "gpt-4o", name: "GPT-4o", desc: "Paling akurat" },
  { id: "gpt-4o-mini", name: "GPT-4o Mini", desc: "Cepat & murah" },
  { id: "gpt-4-turbo", name: "GPT-4 Turbo", desc: "Stabil" },
  { id: "gpt-3.5-turbo", name: "GPT-3.5 Turbo", desc: "Paling cepat" },
];

export default function SettingsPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const [openaiApiKey, setOpenaiApiKey] = useState("");
  const [ocrSpaceApiKey, setOcrSpaceApiKey] = useState("");
  const [systemPrompt, setSystemPrompt] = useState("");
  const [userPromptTemplate, setUserPromptTemplate] = useState("");
  const [defaultModel, setDefaultModel] = useState("gpt-4o-mini");

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/settings");
      const result = await response.json();
      if (result.success) {
        setOpenaiApiKey(result.openaiApiKey || "");
        setOcrSpaceApiKey(result.ocrSpaceApiKey || "");
        setSystemPrompt(result.systemPrompt || "");
        setUserPromptTemplate(result.userPromptTemplate || "");
        setDefaultModel(result.defaultModel || "gpt-4o-mini");
      }
    } catch (error) {
      console.error("Error loading settings:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setSaved(false);
    try {
      const response = await fetch("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          openaiApiKey,
          ocrSpaceApiKey,
          systemPrompt,
          userPromptTemplate,
          defaultModel,
        }),
      });
      const result = await response.json();
      if (result.success) {
        setSaved(true);
        setTimeout(() => setSaved(false), 3000);
      }
    } catch (error) {
      console.error("Error saving settings:", error);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3">
              <button
                onClick={() => router.push("/")}
                className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
              >
                <svg
                  className="w-5 h-5 text-slate-600"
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
              </button>
              <h1 className="text-xl font-bold text-slate-800">Settings</h1>
            </div>
            <button
              onClick={handleSave}
              disabled={saving}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50 transition-colors"
            >
              {saving ? "Menyimpan..." : saved ? "Tersimpan!" : "Simpan"}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* API Keys Section */}
        <section className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 mb-6">
          <h2 className="text-lg font-bold text-slate-800 mb-4">API Keys</h2>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                OpenAI API Key
              </label>
              <input
                type="password"
                value={openaiApiKey}
                onChange={(e) => setOpenaiApiKey(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-600 focus:border-blue-600 transition-all"
                placeholder="sk-..."
              />
              <p className="text-xs text-slate-500 mt-1">
                Get API key from https://platform.openai.com/api-keys
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                OCR Space API Key
              </label>
              <input
                type="password"
                value={ocrSpaceApiKey}
                onChange={(e) => setOcrSpaceApiKey(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-600 focus:border-blue-600 transition-all"
                placeholder="..."
              />
              <p className="text-xs text-slate-500 mt-1">
                Get API key from https://ocr.space/ocrapi
              </p>
            </div>
          </div>
        </section>

        {/* Model Selection */}
        <section className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 mb-6">
          <h2 className="text-lg font-bold text-slate-800 mb-4">
            Default AI Model
          </h2>

          <div className="grid grid-cols-2 gap-3">
            {OPENAI_MODELS.map((model) => (
              <button
                key={model.id}
                onClick={() => setDefaultModel(model.id)}
                className={`p-3 rounded-xl border-2 text-left transition-all ${
                  defaultModel === model.id
                    ? "border-blue-600 bg-blue-50"
                    : "border-slate-200 hover:border-slate-300"
                }`}
              >
                <div className="font-semibold text-slate-800">{model.name}</div>
                <div className="text-xs text-slate-500">{model.desc}</div>
              </button>
            ))}
          </div>
        </section>

        {/* System Prompt */}
        <section className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 mb-6">
          <h2 className="text-lg font-bold text-slate-800 mb-4">
            System Prompt
          </h2>
          <p className="text-sm text-slate-500 mb-4">
            Prompt yang dikirim ke AI sebagai instruksi sistem.
          </p>
          <textarea
            value={systemPrompt}
            onChange={(e) => setSystemPrompt(e.target.value)}
            rows={12}
            className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-600 focus:border-blue-600 transition-all font-mono text-sm"
            placeholder="Masukkan system prompt..."
          />
        </section>

        {/* User Prompt Template */}
        <section className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 mb-6">
          <h2 className="text-lg font-bold text-slate-800 mb-4">
            User Prompt Template
          </h2>
          <p className="text-sm text-slate-500 mb-4">
            Template prompt untuk user. Gunakan &#123;&#123;OCR_TEXT&#125;&#125;
            untuk menyisipkan hasil OCR.
          </p>
          <textarea
            value={userPromptTemplate}
            onChange={(e) => setUserPromptTemplate(e.target.value)}
            rows={8}
            className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-600 focus:border-blue-600 transition-all font-mono text-sm"
            placeholder="Masukkan user prompt template..."
          />
        </section>

        {/* Info */}
        <section className="bg-slate-100 rounded-xl p-4">
          <h3 className="font-semibold text-slate-700 mb-2">Informasi</h3>
          <ul className="text-sm text-slate-600 space-y-1">
            <li>• API key disimpan di database lokal (SQLite)</li>
            <li>• Prompt ini digunakan untuk ekstraksi data KK</li>
            <li>• Klik &quot;Simpan&quot; untuk menyimpan perubahan</li>
          </ul>
        </section>
      </main>
    </div>
  );
}
