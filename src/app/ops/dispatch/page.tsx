'use client';

import { useEffect, useRef, useState } from 'react';
import { Navigation, Truck, MapPin, Camera, CheckCircle2, FileCheck2, Phone, Radio } from 'lucide-react';
import { KISAHOMI_ITEM_CODES } from '@/lib/kisahomi-codes';

interface DispatchRow {
  id: string;
  dispatch_code: string;
  origin_location: string;
  destination_location: string;
  item_code: string;
  item_description: string;
  collected_qty: number;
  collected_unit: string;
  produce_photo_url: string | null;
  driver_name: string;
  driver_phone: string;
  recipient_type: string;
  recipient_name: string | null;
  status: string;
  live_lat: number | null;
  live_lng: number | null;
  last_gps_at: string | null;
  received_at: string | null;
  delivered_at: string | null;
  signed_delivery_note_url: string | null;
  notes: string | null;
  created_at: string;
}

export default function OpsDispatchPage() {
  const [dispatches, setDispatches] = useState<DispatchRow[]>([]);
  const [driverPhoneFilter, setDriverPhoneFilter] = useState('');
  const [activeGpsId, setActiveGpsId] = useState<string | null>(null);
  const [gpsStatus, setGpsStatus] = useState<string | null>(null);
  const watchIdRef = useRef<number | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    origin_location: 'Migori County Aggregation Centre (Uriri)',
    destination_location: 'KISAHOMI HQ & Siaya County Aggregation Centre',
    item_code: 'KSH-CRP-HIB',
    item_description: 'Roselle Hibiscus (Fresh/Raw Calyces)',
    collected_qty: '',
    collected_unit: 'kg',
    produce_photo_url: '',
    driver_name: '',
    driver_phone: '',
    recipient_type: 'hq',
    recipient_name: 'KISAHOMI HQ Receiving Bay',
    notes: '',
  });

  async function loadDispatches(phone?: string) {
    const qs = phone ? `?driver_phone=${encodeURIComponent(phone)}` : '';
    const res = await fetch(`/api/v1/ops/dispatch${qs}`);
    if (!res.ok) return;
    const d = await res.json();
    setDispatches(d.dispatches || []);
  }

  useEffect(() => {
    loadDispatches();
    return () => {
      if (watchIdRef.current !== null && typeof navigator !== 'undefined' && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
    };
  }, []);

  async function handleFileToDataUrl(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('Failed to read file'));
      reader.readAsDataURL(file);
    });
  }

  async function handleCreateDispatch(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    setError(null);
    const res = await fetch('/api/v1/ops/dispatch', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...form,
        collected_qty: Number(form.collected_qty),
        produce_photo_url: form.produce_photo_url || null,
      }),
    });
    const d = await res.json();
    setSaving(false);
    if (!res.ok) {
      setError(d.error || 'Could not create dispatch.');
      return;
    }
    setNotice(`Transport dispatch ${d.dispatch?.dispatch_code || ''} scheduled! Driver can now log in on smartphone.`);
    setForm({ ...form, collected_qty: '', produce_photo_url: '', notes: '' });
    loadDispatches(driverPhoneFilter);
  }

  function startLiveGpsTracking(dispatchId: string) {
    setError(null);
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setError('Smartphone GPS is not supported on this browser. Please open KISAHOMI Ops on a smartphone.');
      return;
    }

    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
    }

    setActiveGpsId(dispatchId);
    setGpsStatus('Acquiring live GPS fix from smartphone...');

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        await fetch('/api/v1/ops/dispatch', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: dispatchId, action: 'mark_received', lat: latitude, lng: longitude }),
        });
        setGpsStatus(`Live GPS Active: ${latitude.toFixed(5)}, ${longitude.toFixed(5)}`);
        setNotice('Package marked RECEIVED! Live smartphone GPS tracking is streaming to KISAHOMI HQ.');
        loadDispatches(driverPhoneFilter);
      },
      (geoErr) => {
        setError(`GPS permission error: ${geoErr.message}. Please allow Location access on your phone.`);
      },
      { enableHighAccuracy: true, timeout: 15000 }
    );

    watchIdRef.current = navigator.geolocation.watchPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        setGpsStatus(`Streaming Live GPS: ${latitude.toFixed(5)}, ${longitude.toFixed(5)}`);
        await fetch('/api/v1/ops/dispatch', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: dispatchId, action: 'gps_ping', lat: latitude, lng: longitude }),
        });
      },
      () => {},
      { enableHighAccuracy: true, maximumAge: 10000, timeout: 20000 }
    );
  }

  async function handleMarkDelivered(dispatchId: string, file: File | null) {
    setError(null);
    if (!file) {
      setError('Please upload a photo or PDF of the signed delivery note to complete delivery.');
      return;
    }
    const dataUrl = await handleFileToDataUrl(file);
    const res = await fetch('/api/v1/ops/dispatch', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: dispatchId,
        action: 'mark_delivered',
        signed_delivery_note_url: dataUrl,
      }),
    });
    const d = await res.json();
    if (!res.ok) {
      setError(d.error || 'Could not complete delivery.');
      return;
    }
    if (watchIdRef.current !== null && typeof navigator !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    setActiveGpsId(null);
    setGpsStatus(null);
    setNotice('Delivery completed and signed delivery note archived!');
    loadDispatches(driverPhoneFilter);
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-kisahomi-leaf">
          Internal County-to-County &amp; Nairobi Logistics
        </p>
        <h1 className="mt-1 font-serif text-3xl font-bold text-kisahomi-forest">
          Live Smartphone GPS Transport &amp; Delivery Sign-Off
        </h1>
        <p className="mt-1 text-sm text-kisahomi-muted">
          Log farm collections with quality photos, track internal transport live via the driver&apos;s
          logged-in smartphone GPS, and close each trip with the recipient&apos;s signed Delivery Note.
        </p>
      </div>

      {/* Driver Smartphone Filter */}
      <div className="rounded-2xl border border-kisahomi-leaf/30 bg-kisahomi-forest p-5 text-white shadow-sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-kisahomi-gold">
              <Phone className="h-4 w-4" /> Driver Smartphone Live GPS Mode
            </p>
            <p className="mt-1 text-xs text-white/90">
              Drivers: enter your phone number to view your assigned pickups, click <strong>Received</strong> to stream live GPS, and upload the signed Delivery Note on arrival.
            </p>
          </div>
          <div className="flex gap-2">
            <input
              type="tel"
              placeholder="Driver Phone (e.g. 0712345678)"
              value={driverPhoneFilter}
              onChange={(e) => setDriverPhoneFilter(e.target.value)}
              className="rounded-xl border border-white/25 bg-white px-3 py-2 text-xs text-kisahomi-ink"
            />
            <button
              type="button"
              onClick={() => loadDispatches(driverPhoneFilter)}
              className="rounded-xl bg-kisahomi-gold px-4 py-2 text-xs font-bold text-kisahomi-ink hover:bg-amber-300"
            >
              Filter
            </button>
          </div>
        </div>
        {gpsStatus && (
          <p className="mt-3 flex items-center gap-2 rounded-xl bg-white/10 px-3 py-2 text-xs font-semibold text-emerald-200">
            <Radio className="h-4 w-4 animate-pulse" /> {gpsStatus}
          </p>
        )}
      </div>

      {notice && (
        <div className="flex items-center gap-2 rounded-2xl border border-kisahomi-leaf/30 bg-kisahomi-leaf/10 px-4 py-3 text-sm font-medium text-kisahomi-forest">
          <CheckCircle2 className="h-4 w-4 text-kisahomi-leaf" /> {notice}
        </div>
      )}
      {error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          {error}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        <form onSubmit={handleCreateDispatch} className="kisahomi-card space-y-3 p-6 lg:col-span-5">
          <h2 className="flex items-center gap-2 font-serif text-lg font-bold text-kisahomi-forest">
            <Truck className="h-5 w-5 text-kisahomi-leaf" /> Schedule Farm Pickup / Dispatch
          </h2>

          <div className="grid grid-cols-1 gap-2">
            <input
              type="text"
              required
              placeholder="From (Farm / County Aggregation Centre)"
              value={form.origin_location}
              onChange={(e) => setForm({ ...form, origin_location: e.target.value })}
              className="rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-xs"
            />
            <input
              type="text"
              required
              placeholder="To (HQ / Nairobi Hub / Client / Retailer / Farmer)"
              value={form.destination_location}
              onChange={(e) => setForm({ ...form, destination_location: e.target.value })}
              className="rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-xs"
            />
          </div>

          <select
            value={form.item_code}
            onChange={(e) => {
              const found = KISAHOMI_ITEM_CODES.find((i) => i.code === e.target.value);
              setForm({
                ...form,
                item_code: e.target.value,
                item_description: found ? found.name : form.item_description,
                collected_unit: found ? found.defaultUnit : form.collected_unit,
              });
            }}
            className="w-full rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-xs"
          >
            {KISAHOMI_ITEM_CODES.map((item) => (
              <option key={item.code} value={item.code}>
                {item.code} — {item.name}
              </option>
            ))}
          </select>

          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              step="0.01"
              required
              placeholder="Collected Qty / Weight"
              value={form.collected_qty}
              onChange={(e) => setForm({ ...form, collected_qty: e.target.value })}
              className="rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-xs"
            />
            <input
              type="text"
              required
              placeholder="Unit (kg, L, crates, seedlings)"
              value={form.collected_unit}
              onChange={(e) => setForm({ ...form, collected_unit: e.target.value })}
              className="rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-xs"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              required
              placeholder="Driver Full Name"
              value={form.driver_name}
              onChange={(e) => setForm({ ...form, driver_name: e.target.value })}
              className="rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-xs"
            />
            <input
              type="tel"
              required
              placeholder="Driver Phone (GPS ID)"
              value={form.driver_phone}
              onChange={(e) => setForm({ ...form, driver_phone: e.target.value })}
              className="rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-xs"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <select
              value={form.recipient_type}
              onChange={(e) => setForm({ ...form, recipient_type: e.target.value })}
              className="rounded-xl border border-kisahomi-forest/20 bg-white px-3 py-2 text-xs"
            >
              <option value="aggregation_hub">County Aggregation Hub</option>
              <option value="hq">KISAHOMI HQ (Siaya)</option>
              <option value="nairobi_hub">Nairobi Distribution Hub</option>
              <option value="client">Client / Buyer</option>
              <option value="retailer">Retailer</option>
              <option value="wholesaler">Wholesaler</option>
              <option value="member_farmer">Member Farmer</option>
            </select>
            <input
              type="text"
              placeholder="Recipient Name"
              value={form.recipient_name}
              onChange={(e) => setForm({ ...form, recipient_name: e.target.value })}
              className="rounded-xl border border-kisahomi-forest/20 px-3 py-2 text-xs"
            />
          </div>

          <div className="rounded-xl border border-dashed border-kisahomi-forest/25 bg-kisahomi-cream/40 p-3">
            <label className="flex items-center gap-1.5 text-xs font-semibold text-kisahomi-forest">
              <Camera className="h-3.5 w-3.5 text-kisahomi-leaf" /> Produce Quality Photo (at Farm Pickup)
            </label>
            <input
              type="file"
              accept="image/*"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (file) {
                  const dataUrl = await handleFileToDataUrl(file);
                  setForm({ ...form, produce_photo_url: dataUrl });
                }
              }}
              className="mt-1.5 block w-full text-xs text-kisahomi-muted"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-full bg-kisahomi-forest py-2.5 text-xs font-bold text-white hover:bg-kisahomi-forest-light disabled:opacity-50"
          >
            {saving ? 'Scheduling...' : 'Create GPS Transport Ticket'}
          </button>
        </form>

        <div className="space-y-3 lg:col-span-7">
          <h2 className="font-serif text-lg font-bold text-kisahomi-forest">
            Active &amp; Completed Dispatches ({dispatches.length})
          </h2>

          {dispatches.length === 0 ? (
            <div className="kisahomi-card p-6 text-sm text-kisahomi-muted">
              No transport dispatches logged yet. Create a farm pickup or county-to-Nairobi dispatch on the left — zero sample data is shown.
            </div>
          ) : (
            dispatches.map((d) => (
              <div key={d.id} className="kisahomi-card space-y-3 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-kisahomi-forest/10 px-2 py-0.5 font-mono text-[11px] font-bold text-kisahomi-forest">
                      {d.dispatch_code}
                    </span>
                    <span className="font-mono text-[11px] text-kisahomi-muted">{d.item_code}</span>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                      d.status === 'delivered'
                        ? 'bg-emerald-100 text-emerald-800'
                        : d.status === 'received_in_transit'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {d.status.replaceAll('_', ' ')}
                  </span>
                </div>

                <div className="grid gap-3 sm:grid-cols-12">
                  <div className="space-y-1 text-xs sm:col-span-9">
                    <p className="font-bold text-kisahomi-forest">
                      {d.item_description} — {d.collected_qty} {d.collected_unit}
                    </p>
                    <p className="text-kisahomi-muted">
                      <strong>Route:</strong> {d.origin_location} &rarr; {d.destination_location}
                    </p>
                    <p className="text-kisahomi-muted">
                      <strong>Driver:</strong> {d.driver_name} ({d.driver_phone}) &bull;{' '}
                      <strong>Recipient:</strong> {d.recipient_name || d.recipient_type}
                    </p>
                    {d.live_lat !== null && d.live_lng !== null && (
                      <a
                        href={`https://www.google.com/maps?q=${d.live_lat},${d.live_lng}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-kisahomi-leaf hover:underline"
                      >
                        <MapPin className="h-3.5 w-3.5" />
                        Live GPS: {d.live_lat.toFixed(5)}, {d.live_lng.toFixed(5)} (Open Map)
                      </a>
                    )}
                  </div>
                  {d.produce_photo_url && (
                    <div className="sm:col-span-3">
                      <img loading="lazy" decoding="async"
                        src={d.produce_photo_url}
                        alt="Produce quality"
                        className="h-20 w-full rounded-xl object-cover border border-kisahomi-forest/15"
                      />
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 border-t border-kisahomi-forest/10 pt-3">
                  {d.status === 'scheduled' && (
                    <button
                      type="button"
                      onClick={() => startLiveGpsTracking(d.id)}
                      className="inline-flex items-center gap-1.5 rounded-full bg-kisahomi-forest px-3.5 py-1.5 text-xs font-bold text-white hover:bg-kisahomi-forest-light"
                    >
                      <Navigation className="h-3.5 w-3.5" /> Received (Start Live GPS)
                    </button>
                  )}
                  {d.status === 'received_in_transit' && (
                    <>
                      {activeGpsId !== d.id && (
                        <button
                          type="button"
                          onClick={() => startLiveGpsTracking(d.id)}
                          className="inline-flex items-center gap-1.5 rounded-full border border-kisahomi-forest/20 bg-white px-3 py-1.5 text-xs font-semibold text-kisahomi-forest"
                        >
                          <Radio className="h-3.5 w-3.5 text-emerald-600" /> Resume GPS Stream
                        </button>
                      )}
                      <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-emerald-700 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-800">
                        <FileCheck2 className="h-3.5 w-3.5" />
                        Mark Delivered &amp; Upload Signed Note
                        <input
                          type="file"
                          accept="image/*,.pdf"
                          className="hidden"
                          onChange={(e) => handleMarkDelivered(d.id, e.target.files?.[0] || null)}
                        />
                      </label>
                    </>
                  )}
                  {d.signed_delivery_note_url && (
                    <a
                      href={d.signed_delivery_note_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800"
                    >
                      <FileCheck2 className="h-3.5 w-3.5" /> View Signed Delivery Note
                    </a>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
