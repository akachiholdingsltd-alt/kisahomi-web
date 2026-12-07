interface Bucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, Bucket>();

export function getClientIp(request: Request): string {
  const fwd = request.headers.get('x-forwarded-for');
  if (fwd) return fwd.split(',')[0].trim();
  return request.headers.get('x-real-ip') || 'unknown';
}

export function checkRateLimit(
  key: string,
  maxRequests = 15,
  windowMs = 60_000
): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const current = buckets.get(key);
  if (!current || now > current.resetAt) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfterSec: 0 };
  }
  if (current.count >= maxRequests) {
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((current.resetAt - now) / 1000)),
    };
  }
  current.count += 1;
  return { allowed: true, retryAfterSec: 0 };
}

export interface HumanCheckPayload {
  honeypot?: string;
  a?: number;
  b?: number;
  answer?: string | number;
}

export function verifyHumanCheck(check?: HumanCheckPayload | null): { ok: boolean; error?: string } {
  if (!check) {
    return { ok: false, error: 'Please complete the human verification check.' };
  }
  // Hidden honeypot trap for automated bots
  if (check.honeypot && check.honeypot.trim().length > 0) {
    return { ok: false, error: 'Automated submission blocked.' };
  }
  const a = Number(check.a);
  const b = Number(check.b);
  const answer = Number(check.answer);
  if (
    !Number.isFinite(a) ||
    !Number.isFinite(b) ||
    a < 1 ||
    a > 20 ||
    b < 1 ||
    b > 20 ||
    answer !== a + b
  ) {
    return { ok: false, error: 'Human verification answer is incorrect. Please try again.' };
  }
  return { ok: true };
}
