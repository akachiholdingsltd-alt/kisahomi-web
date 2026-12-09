'use client';

import { useEffect, useState } from 'react';
import { FileText, Upload, ShieldCheck, Eye, Download, CheckCircle2, AlertTriangle, Mail } from 'lucide-react';
import DocumentViewerModal from '@/components/DocumentViewerModal';

interface FarmerDoc {
  id: string;
  farmer_code: string;
  farmer_name: string;
  farmer_email: string | null;
  farm_manager_email: string | null;
  doc_type: string;
  title: string;
  file_url: string;
  file_mime: string;
  auto_shared: boolean;
  uploaded_by_email: string;
  uploaded_by_role: string;
  notes: string | null;
  created_at: string;
}

const KNOWN_FARMERS = [
  { code: 'KSH-OG-KENTICE', name: 'Kentice Tikolo (EchoFruits Farm — Abom, Bondo)' },
  { code: 'KSH-OG-REGINA', name: 'Regina Akinyi Ojala (Gombe, Bondo)' },
  { code: 'KSH-OG-DORCAS', name: 'Dorcas Ayodo (Uriri, Migori)' },
  { code: 'KSH-OG-DOROTHY', name: 'Dorothy Adega (Uriri, Migori)' },
];

export default function OpsDocumentsPage() {
  const [docs, setDocs] = useState<FarmerDoc[]>([]);
  const [canUpload, setCanUpload] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [activeDoc, setActiveDoc] = useState<FarmerDoc | null>(null);

  const [form, setForm] = useState({
    farmer_code: 'KSH-OG-KENTICE',
    farmer_name: 'Kentice Tikolo',
    farmer_email: '',
    farm_manager_email: '',
    doc_type: 'soil_brix_report',
    title: '',
    notes: '',
  });

  async function loadDocs() {
    const res = await fetch('/api/v1/ops/documents');
    if (!res.ok) return;
    const d = await res.json();
    setDocs(d.documents || []);
    setCanUpload(Boolean(d.canUpload));
  }

  useEffect(() => {
    loadDocs();
  }, []);

  async function handleUpload(e: React.FormEvent) {
    e.preventDefault();
    setNotice(null);
    setError(null);
    if (!selectedFile) {
      setError('Please select a document file (PDF, Word, Excel, CSV, or Image). Video/audio files are blocked.');
      return;
    }
    const mime = selectedFile.type.toLowerCase();
    if (mime.startsWith('video/') || mime.startsWith('audio/')) {
      setError('Video and audio files are strictly not allowed.');
      return;
    }

    setSaving(true);
    const fd = new FormData();
    fd.append('farmer_code', form.farmer_code);
    fd.append('farmer_name', form.farmer_name);
    fd.append('farmer_email', form.farmer_email);
    fd.append('farm_manager_email', form.farm_manager_email);
    fd.append('doc_type', form.doc_type);
    fd.append('title', form.title);
    fd.append('notes', form.notes);
    fd.append('file', selectedFile);

    const res = await fetch('/api/v1/ops/documents', { method: 'POST', body: fd });
    const data = await res.json();
    setSaving(false);

    if (!res.ok) {
      setError(data.error || 'Upload failed.');
      return;
    }
    setNotice(`Document "${form.title}" dropped into ${form.farmer_name}'s account!`);
    setForm({ ...form, title: '', notes: '' });
    setSelectedFile(null);
    loadDocs();
  }

  async function handleAssignEmails(doc: FarmerDoc) {
    const farmerEmail = window.prompt(`Enter Farm Owner Email for ${doc.farmer_name}:`, doc.farmer_email || '');
    if (farmerEmail === null) return;
    const managerEmail = window.prompt(`Enter Farm Manager Email for ${doc.farmer_name} (optional):`, doc.farm_manager_email || '');
    if (managerEmail === null) return;

    const res = await fetch('/api/v1/ops/documents', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: doc.id,
        farmer_email: farmerEmail.trim() || null,
        farm_manager_email: managerEmail.trim() || null,
      }),
    });
    if (res.ok) {
      setNotice(`Account access emails updated for "${doc.title}".`);
      loadDocs();
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-kisahomi-leaf">
          Member Farmer Reports &amp; Private Vault
        </p>
        <h1 className="mt-1 font-serif text-3xl font-bold text-kisahomi-forest">
          Farmer Documents Vault
        </h1>
        <p className="mt-1 text-sm text-kisahomi-muted">
          Super Admins, Operations (Ms. Otieno), Production (Mr. Walgwe), and Data Analytics (Mr. Audi)
          can drop PDF soil reports, farm plans, contracts, and payout statements directly into each
          member farmer&apos;s account. Video and audio files are strictly blocked.
        </p>
      </div>

      {notice && (
        <div className="flex items-center gap-2 rounded-2xl border border-kisahomi-leaf/30 bg-kisahomi-leaf/10 px-4 py-3 text-sm font-medium text-kisahomi-forest">
          <CheckCircle2 className="h-4 w-4 text-kisahomi-leaf" />
          {notice}
        </div>
      )}
      {error && (
        <div className="flex items-center gap-2 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          <AlertTriangle className="h-4 w-4" />
          {error}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {canUpload && (
          <form onSubmit={handleUpload} className="kisahomi-card space-y-3 p-6 lg:col-span-5">
            <h2 className="flex items-center gap-2 font-serif text-lg font-bold text-kisahomi-forest">
              <Upload className="h-5 w-5 text-kisahomi-leaf" /> Drop File into Farmer Account
            </h2>

            <div className="space-y-2">
              <label className="text-xs font-semibold text-kisahomi-forest">Select Outgrower</label>
              <select
                value={form.farmer_code}
                onChange={(e) => {
                  const found = KNOWN_FARMERS.find((f) => f.code === e.target.value);
                  setForm({
                    ...form,
                    farmer_code: e.target.value,
                    farmer_name: found ? found.name.split(' (')[0] : form.farmer_name,
                  });
                }}
                className="w-full rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-xs"
              >
                {KNOWN_FARMERS.map((f) => (
                  <option key={f.code} value={f.code}>
                    {f.code} — {f.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                required
                placeholder="Farmer Code (e.g. KSH-OG-005)"
                value={form.farmer_code}
                onChange={(e) => setForm({ ...form, farmer_code: e.target.value })}
                className="rounded-xl border border-kisahomi-forest/20 px-3 py-2 font-mono text-xs"
              />
              <input
                type="text"
                required
                placeholder="Farmer Name"
                value={form.farmer_name}
                onChange={(e) => setForm({ ...form, farmer_name: e.target.value })}
                className="rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-xs"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <input
                type="email"
                placeholder="Farm Owner Email (for /account)"
                value={form.farmer_email}
                onChange={(e) => setForm({ ...form, farmer_email: e.target.value })}
                className="rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-xs"
              />
              <input
                type="email"
                placeholder="Farm Manager Email (optional)"
                value={form.farm_manager_email}
                onChange={(e) => setForm({ ...form, farm_manager_email: e.target.value })}
                className="rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-xs"
              />
            </div>

            <select
              value={form.doc_type}
              onChange={(e) => setForm({ ...form, doc_type: e.target.value })}
              className="w-full rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-xs"
            >
              <option value="soil_brix_report">Soil &amp; Brix Test Report</option>
              <option value="farm_action_plan">Farm Development Action Plan</option>
              <option value="contract">Outgrower Off-Take Agreement</option>
              <option value="payout_statement">Payout Statement</option>
              <option value="agronomy_guide">Agronomy &amp; Syntropic Guide</option>
              <option value="other">Other Document</option>
            </select>

            <input
              type="text"
              required
              placeholder="Document Title (e.g. Q1 2027 Soil Follow-Up Report)"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="w-full rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-xs"
            />

            <textarea
              rows={2}
              placeholder="Summary notes for the farmer and farm manager..."
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className="w-full rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-xs"
            />

            <div className="rounded-xl border border-dashed border-kisahomi-forest/25 bg-kisahomi-cream/40 p-3">
              <label className="block text-xs font-semibold text-kisahomi-forest">
                Upload File (PDF, DOCX, XLSX, CSV, PNG/JPG — NO Video/Audio)
              </label>
              <input
                type="file"
                accept=".pdf,.doc,.docx,.xls,.xlsx,.csv,.txt,.png,.jpg,.jpeg,.webp"
                onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                className="mt-2 block w-full text-xs text-kisahomi-muted"
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full rounded-full bg-kisahomi-forest py-2.5 text-xs font-bold text-white hover:bg-kisahomi-forest-light disabled:opacity-50"
            >
              {saving ? 'Uploading...' : 'Upload & Share to Farmer Account'}
            </button>
          </form>
        )}

        <div className={`space-y-3 ${canUpload ? 'lg:col-span-7' : 'lg:col-span-12'}`}>
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-lg font-bold text-kisahomi-forest">
              Stored Farmer Documents ({docs.length})
            </h2>
            <span className="inline-flex items-center gap-1 rounded-full bg-kisahomi-leaf/10 px-3 py-1 text-[11px] font-semibold text-kisahomi-forest">
              <ShieldCheck className="h-3.5 w-3.5 text-kisahomi-leaf" /> Video/Audio Blocked
            </span>
          </div>

          {docs.length === 0 ? (
            <div className="kisahomi-card p-6 text-sm text-kisahomi-muted">
              No farmer documents found yet. Run Migration 005 in Supabase to load the 4 real November 2026 Soil Reports (Kentice, Regina, Dorcas, Dorothy).
            </div>
          ) : (
            docs.map((doc) => (
              <div key={doc.id} className="kisahomi-card flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded bg-kisahomi-forest/10 px-2 py-0.5 font-mono text-[10px] font-bold text-kisahomi-forest">
                      {doc.farmer_code}
                    </span>
                    <span className="text-xs font-bold text-kisahomi-forest">{doc.farmer_name}</span>
                    {doc.auto_shared && (
                      <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                        Auto-Shared
                      </span>
                    )}
                  </div>
                  <p className="flex items-center gap-1.5 text-sm font-semibold text-kisahomi-ink">
                    <FileText className="h-4 w-4 text-kisahomi-leaf" />
                    {doc.title}
                  </p>
                  {doc.notes && <p className="text-xs text-kisahomi-muted">{doc.notes}</p>}
                  <p className="text-[11px] text-kisahomi-muted">
                    Owner Email: <strong>{doc.farmer_email || 'Not linked yet'}</strong> &bull; Manager Email:{' '}
                    <strong>{doc.farm_manager_email || 'Not linked'}</strong>
                  </p>
                </div>

                <div className="flex shrink-0 flex-wrap gap-2">
                  {canUpload && (
                    <button
                      type="button"
                      onClick={() => handleAssignEmails(doc)}
                      className="inline-flex items-center gap-1 rounded-full border border-kisahomi-forest/20 bg-white px-3 py-1.5 text-xs font-semibold text-kisahomi-forest hover:bg-kisahomi-cream"
                    >
                      <Mail className="h-3.5 w-3.5" /> Link Emails
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setActiveDoc(doc)}
                    className="inline-flex items-center gap-1 rounded-full bg-kisahomi-forest px-3.5 py-1.5 text-xs font-bold text-white hover:bg-kisahomi-forest-light"
                  >
                    <Eye className="h-3.5 w-3.5" /> Open Report
                  </button>
                  <a
                    href={doc.file_url}
                    download
                    className="inline-flex items-center gap-1 rounded-full border border-kisahomi-forest/20 bg-white px-3 py-1.5 text-xs font-semibold text-kisahomi-forest hover:bg-kisahomi-cream"
                  >
                    <Download className="h-3.5 w-3.5" /> Download
                  </a>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      <DocumentViewerModal doc={activeDoc} onClose={() => setActiveDoc(null)} />
    </div>
  );
}
