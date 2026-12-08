import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';

const BLOCKED_EXTENSIONS = [
  '.mp4', '.mov', '.avi', '.mkv', '.webm', '.wmv', '.mp3', '.wav', '.m4a', '.ogg', '.aac',
];

function extractNumeric(text: string, patterns: RegExp[]): number | null {
  for (const rx of patterns) {
    const m = text.match(rx);
    if (m && m[1]) {
      const n = Number(m[1].replace(/,/g, '').trim());
      if (!Number.isNaN(n)) return n;
    }
  }
  return null;
}

function extractText(text: string, patterns: RegExp[]): string | null {
  for (const rx of patterns) {
    const m = text.match(rx);
    if (m && m[1]) return m[1].trim();
  }
  return null;
}

function parseCsvReadings(csv: string) {
  const lines = csv
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return null;

  const headers = lines[0].split(',').map((h) => h.trim().toLowerCase());
  const rows = lines.slice(1).map((line) => line.split(',').map((c) => c.trim()));

  const avgCol = (keywords: string[]) => {
    const idx = headers.findIndex((h) => keywords.some((k) => h.includes(k)));
    if (idx === -1) return null;
    const nums = rows
      .map((r) => Number((r[idx] || '').replace(/[^0-9.\-]/g, '')))
      .filter((n) => !Number.isNaN(n) && n !== 0);
    if (nums.length === 0) return null;
    return Number((nums.reduce((a, b) => a + b, 0) / nums.length).toFixed(2));
  };

  return {
    zones_count: rows.length,
    ph: avgCol(['ph']),
    fertility_us_cm: avgCol(['fertility', 'ec', 'us/cm', 'conductivity']),
    moisture_pct: avgCol(['moisture', 'humid']),
    temp_c: avgCol(['temp', 'celsius']),
    brix: avgCol(['brix', 'bx']),
    nitrogen_ppm: avgCol(['nitrogen', 'n_ppm']),
    phosphorus_ppm: avgCol(['phosphorus', 'p_ppm']),
    potassium_ppm: avgCol(['potassium', 'k_ppm']),
  };
}

export async function POST(request: Request) {
  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    if (!file) {
      return NextResponse.json({ error: 'Please upload a soil/Brix reading file (CSV, TXT, JSON, or PDF).' }, { status: 400 });
    }

    const lowerName = file.name.toLowerCase();
    const lowerMime = (file.type || '').toLowerCase();
    if (
      lowerMime.startsWith('video/') ||
      lowerMime.startsWith('audio/') ||
      BLOCKED_EXTENSIONS.some((ext) => lowerName.endsWith(ext))
    ) {
      return NextResponse.json(
        { error: 'Video and audio files are strictly blocked. Upload CSV, TXT, JSON, or PDF readings only.' },
        { status: 400 }
      );
    }

    const rawBytes = Buffer.from(await file.arrayBuffer());
    const textContent = rawBytes.toString('utf8');

    // 1. JSON exact parser
    if (lowerName.endsWith('.json') || lowerMime.includes('json')) {
      try {
        const j = JSON.parse(textContent);
        return NextResponse.json({
          ok: true,
          parser_mode: 'deterministic_json',
          source_file: file.name,
          extracted: {
            farm_name: j.farm_name || j.farm || j.site || '',
            county: j.county || '',
            ph: j.ph ?? j.soil_ph ?? null,
            fertility_us_cm: j.fertility_us_cm ?? j.ec ?? j.fertility ?? null,
            moisture_pct: j.moisture_pct ?? j.moisture ?? null,
            temp_c: j.temp_c ?? j.temperature ?? null,
            brix: j.brix ?? j.leaf_brix ?? null,
            nitrogen_ppm: j.nitrogen_ppm ?? j.nitrogen ?? null,
            phosphorus_ppm: j.phosphorus_ppm ?? j.phosphorus ?? null,
            potassium_ppm: j.potassium_ppm ?? j.potassium ?? null,
            acreage: j.acreage ?? null,
            zones_count: j.zones_count ?? j.zones ?? null,
          },
        });
      } catch {
        return NextResponse.json({ error: 'Invalid JSON reading file.' }, { status: 400 });
      }
    }

    // 2. CSV exact multi-zone average parser
    if (lowerName.endsWith('.csv') || lowerMime.includes('csv')) {
      const csvParsed = parseCsvReadings(textContent);
      if (csvParsed) {
        return NextResponse.json({
          ok: true,
          parser_mode: 'deterministic_csv',
          source_file: file.name,
          extracted: {
            farm_name: file.name.replace(/\.csv$/i, '').replace(/[_-]+/g, ' '),
            county: '',
            ...csvParsed,
            acreage: null,
          },
        });
      }
    }

    // 3. Deterministic text / PDF-text regex parser (handles KISAHOMI Soil Reports & Meter exports)
    // For binary PDFs, extract printable ASCII strings so exact numbers/labels are readable deterministically
    const cleanText = lowerName.endsWith('.pdf')
      ? rawBytes.toString('latin1').replace(/[^\x20-\x7E\n\r]/g, ' ')
      : textContent;

    const extracted = {
      farm_name:
        extractText(cleanText, [
          /Farm\s*(?:Name)?\s*[:\-—]\s*([A-Za-z0-9\s.'-]{3,60})/i,
          /Report\s*[—\-]+\s*([A-Za-z0-9\s.'-]{3,60})/i,
        ]) || file.name.replace(/\.(pdf|txt)$/i, '').replace(/[_-]+/g, ' '),
      county:
        extractText(cleanText, [
          /(Siaya|Migori|Kisumu|Homa\s*Bay|Nairobi)\s*County/i,
          /County\s*[:\-]\s*([A-Za-z\s]{3,25})/i,
        ]) || '',
      ph: extractNumeric(cleanText, [
        /(?:avg|average|mean|soil)?\s*pH\s*[:=\-]?\s*(\d+\.\d+|\d+)/i,
        /pH\s+range\s*[:=\-]?\s*(\d+\.\d+)/i,
      ]),
      fertility_us_cm: extractNumeric(cleanText, [
        /(?:mean|avg|overall|fertility|ec)\s*[:=\-]?\s*(\d+(?:\.\d+)?)\s*(?:uS\/cm|µS\/cm|ug\/cm2|mS\/cm)/i,
        /(\d+(?:\.\d+)?)\s*(?:uS\/cm|µS\/cm)/i,
      ]),
      moisture_pct: extractNumeric(cleanText, [
        /moisture\s*[:=\-]?\s*(\d+(?:\.\d+)?)\s*%?/i,
      ]),
      temp_c: extractNumeric(cleanText, [
        /(?:soil\s*)?temp(?:erature)?\s*(?:avg|mean)?\s*[:=\-]?\s*(\d+(?:\.\d+)?)\s*°?C?/i,
      ]),
      brix: extractNumeric(cleanText, [
        /(?:leaf\s*)?brix\s*(?:avg|average|mean)?\s*[:=\-]?\s*(\d+(?:\.\d+)?)\s*°?Bx?/i,
        /(\d+(?:\.\d+)?)\s*°?Bx/i,
      ]),
      nitrogen_ppm: extractNumeric(cleanText, [/nitrogen\s*(?:\(N\))?\s*[:=\-]?\s*(\d+(?:\.\d+)?)/i]),
      phosphorus_ppm: extractNumeric(cleanText, [/phosphorus\s*(?:\(P\))?\s*[:=\-]?\s*(\d+(?:\.\d+)?)/i]),
      potassium_ppm: extractNumeric(cleanText, [/potassium\s*(?:\(K\))?\s*[:=\-]?\s*(\d+(?:\.\d+)?)/i]),
      acreage: extractNumeric(cleanText, [
        /(?:mapped|cultivated|footprint|acreage)\s*[:=\-]?\s*(\d+(?:\.\d+)?)\s*acres?/i,
        /(\d+(?:\.\d+)?)\s*acres?/i,
      ]),
      zones_count: extractNumeric(cleanText, [/(\d+)\s*(?:soil\s*)?zones?/i]),
    };

    return NextResponse.json({
      ok: true,
      parser_mode: lowerName.endsWith('.pdf') ? 'deterministic_pdf_text' : 'deterministic_txt',
      source_file: file.name,
      extracted,
      note: 'Deterministic extraction complete. Review all fields below before saving or marking complete.',
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Parser error' },
      { status: 500 }
    );
  }
}
