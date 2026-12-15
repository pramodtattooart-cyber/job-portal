import { doc, getDoc, setDoc, type Firestore } from 'firebase/firestore';
import { allocateSequentialJcpReferralId } from '@/lib/referral-system';

const SAFE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const SAFE_DIGITS = '23456789';

export const CUSTOM_REFER_ID_REGEX = /^[A-Z0-9][A-Z0-9_-]{3,23}$/;

function pickRandom(alphabet: string, length: number): string {
  let out = '';
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const bytes = new Uint8Array(length);
    crypto.getRandomValues(bytes);
    for (let i = 0; i < length; i++) {
      out += alphabet[bytes[i] % alphabet.length];
    }
    return out;
  }
  for (let i = 0; i < length; i++) {
    out += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return out;
}

/**
 * Extracts a clean 3-letter uppercase name prefix (e.g. "Rahul Sharma" -> "RAH").
 * Falls back to email prefix or "AGT" if name has non-Latin characters only.
 */
export function extractNameTag(name?: string | null, email?: string | null): string {
  const cleanName = String(name || '')
    .toUpperCase()
    .replace(/[^A-Z]/g, '');
  if (cleanName.length >= 3) return cleanName.slice(0, 3);
  if (cleanName.length > 0) return (cleanName + 'AGT').slice(0, 3);

  const cleanEmail = String(email || '')
    .split('@')[0]
    .toUpperCase()
    .replace(/[^A-Z]/g, '');
  if (cleanEmail.length >= 3) return cleanEmail.slice(0, 3);
  if (cleanEmail.length > 0) return (cleanEmail + 'AGT').slice(0, 3);

  return 'AGT';
}

/**
 * Generates a readable, memorable Refer ID without confusing 0/O/1/I/L characters.
 * Example: DG-RAH-4829
 */
export function buildCleanReferId(name?: string | null, email?: string | null): string {
  const tag = extractNameTag(name, email);
  const digits = pickRandom(SAFE_DIGITS, 4);
  return `DG-${tag}-${digits}`;
}

/**
 * Generates a clean, professional Agent/Worker ID.
 * Example: JC-26-K8M4P
 */
export function buildCleanAgentId(): string {
  const year2 = String(new Date().getFullYear()).slice(-2);
  const code = pickRandom(SAFE_CHARS, 5);
  return `JC-${year2}-${code}`;
}

/**
 * Normalizes user-typed custom Refer IDs into a clean uppercase code.
 */
export function normalizeCustomReferId(raw: string): string {
  return raw
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '-')
    .replace(/[^A-Z0-9_-]/g, '')
    .slice(0, 24);
}

export function validateReferId(code: string): { valid: boolean; error?: string } {
  const normalized = normalizeCustomReferId(code);
  if (normalized.length < 4) {
    return { valid: false, error: 'Refer ID कम से कम 4 अक्षरों का होना चाहिए (उदाहरण: JCP10001)।' };
  }
  if (!CUSTOM_REFER_ID_REGEX.test(normalized)) {
    return {
      valid: false,
      error: 'Refer ID में केवल A-Z, 0-9 और हाइफ़न (-) का उपयोग करें।',
    };
  }
  return { valid: true };
}

export interface ReserveReferIdParams {
  uid: string;
  displayName?: string | null;
  email?: string | null;
  candidateId?: string | null;
  preferredCode?: string;
}

export interface ReserveReferIdResult {
  ok: boolean;
  referId?: string;
  candidateId?: string;
  error?: string;
}

/**
 * Collision-safe Refer ID generator & customizer.
 * Allocates sequential JCP10001, JCP10002, ... IDs by default and checks Firestore `referral_codes/{code}`
 * before reserving so two users never share the same Refer ID.
 */
export async function reserveUniqueReferId(
  db: Firestore,
  params: ReserveReferIdParams
): Promise<ReserveReferIdResult> {
  const { uid, displayName, email, preferredCode } = params;
  const cleanName = (displayName || email?.split('@')[0] || 'Agent').trim();
  const resolvedCandidateId = (params.candidateId || buildCleanAgentId()).trim().toUpperCase();
  const nowIso = new Date().toISOString();

  let chosenCode = '';

  if (preferredCode && preferredCode.trim()) {
    const normalized = normalizeCustomReferId(preferredCode);
    const check = validateReferId(normalized);
    if (!check.valid) {
      return { ok: false, error: check.error };
    }
    const existingSnap = await getDoc(doc(db, 'referral_codes', normalized));
    if (
      existingSnap.exists() &&
      existingSnap.data()?.candidateUid &&
      existingSnap.data()?.candidateUid !== uid
    ) {
      return {
        ok: false,
        error: `Refer ID "${normalized}" पहले से किसी दूसरे यूज़र के पास है। कृपया कोई और कोड डालें।`,
      };
    }
    chosenCode = normalized;
  } else {
    try {
      chosenCode = await allocateSequentialJcpReferralId(db);
    } catch {
      for (let attempt = 0; attempt < 8; attempt++) {
        const candidate = `JCP${Math.floor(10001 + Math.random() * 89999)}`;
        const snap = await getDoc(doc(db, 'referral_codes', candidate));
        if (!snap.exists() || snap.data()?.candidateUid === uid) {
          chosenCode = candidate;
          break;
        }
      }
      if (!chosenCode) {
        chosenCode = `JCP-${uid.slice(0, 6).toUpperCase()}`;
      }
    }
  }

  // Register primary Refer ID + secondary Agent ID + UID lookup in `referral_codes`
  const lookupCodes = Array.from(
    new Set([chosenCode, resolvedCandidateId, uid, uid.toUpperCase()].filter(Boolean))
  );

  await Promise.all(
    lookupCodes.map((code) =>
      setDoc(
        doc(db, 'referral_codes', code),
        {
          code,
          candidateUid: uid,
          candidateName: cleanName,
          candidateId: resolvedCandidateId,
          referralId: chosenCode,
          active: true,
          updatedAt: nowIso,
        },
        { merge: true }
      )
    )
  );

  await setDoc(
    doc(db, 'candidates', uid),
    {
      candidateId: resolvedCandidateId,
      referralId: chosenCode,
      referIdSyncStatus: 'Success',
      referIdLastSyncedAt: nowIso,
      updatedAt: nowIso,
    },
    { merge: true }
  );

  await syncWorkerDocument(db, {
    uid,
    referralId: chosenCode,
    candidateId: resolvedCandidateId,
    name: cleanName,
  });

  return {
    ok: true,
    referId: chosenCode,
    candidateId: resolvedCandidateId,
  };
}

/**
 * Ensures `workers/{uid}` exists and reflects the worker's active `referral_id`
 * without ever modifying webhook-managed `total_joined` / `total_verified` counters.
 */
export async function syncWorkerDocument(
  db: Firestore,
  params: {
    uid: string;
    referralId: string;
    candidateId?: string;
    name?: string;
  }
): Promise<void> {
  const { uid, referralId, candidateId, name } = params;
  const cleanRef = referralId.trim().toUpperCase();
  if (!uid || cleanRef.length < 3) return;

  const workerRef = doc(db, 'workers', uid);
  const nowIso = new Date().toISOString();
  try {
    const existingSnap = await getDoc(workerRef);
    if (!existingSnap.exists()) {
      await setDoc(workerRef, {
        workerId: uid,
        uid,
        referral_id: cleanRef,
        ...(candidateId ? { candidateId: candidateId.trim().slice(0, 64) } : {}),
        ...(name ? { name: name.trim().slice(0, 160) } : {}),
        total_joined: 0,
        total_verified: 0,
        updatedAt: nowIso,
      });
    } else {
      const current = existingSnap.data();
      const nextCand = candidateId ? candidateId.trim().slice(0, 64) : current.candidateId;
      const nextName = name ? name.trim().slice(0, 160) : current.name;
      if (
        current.referral_id !== cleanRef ||
        (nextCand && current.candidateId !== nextCand) ||
        (nextName && current.name !== nextName)
      ) {
        await setDoc(
          workerRef,
          {
            referral_id: cleanRef,
            ...(nextCand ? { candidateId: nextCand } : {}),
            ...(nextName ? { name: nextName } : {}),
            updatedAt: nowIso,
          },
          { merge: true }
        );
      }
    }
  } catch (err) {
    console.warn('Worker doc sync skipped:', err);
  }
}

/**
 * Ensures an account always has both a clean `candidateId` and collision-free `referralId`.
 */
export async function ensureAccountIds(
  db: Firestore,
  params: {
    uid: string;
    displayName?: string | null;
    email?: string | null;
    existingCandidateId?: string | null;
    existingReferralId?: string | null;
  }
): Promise<{ candidateId: string; referralId: string }> {
  const candidateId = (params.existingCandidateId || buildCleanAgentId()).trim().toUpperCase();
  const existingRef = (params.existingReferralId || '').trim().toUpperCase();

  if (existingRef && existingRef.length >= 4) {
    const nowIso = new Date().toISOString();
    const cleanName = (params.displayName || params.email?.split('@')[0] || 'Agent').trim();
    const codes = Array.from(
      new Set([existingRef, candidateId, params.uid, params.uid.toUpperCase()].filter(Boolean))
    );
    await Promise.all(
      codes.map((code) =>
        setDoc(
          doc(db, 'referral_codes', code),
          {
            code,
            candidateUid: params.uid,
            candidateName: cleanName,
            candidateId,
            referralId: existingRef,
            active: true,
            updatedAt: nowIso,
          },
          { merge: true }
        ).catch(() => {})
      )
    );
    await syncWorkerDocument(db, {
      uid: params.uid,
      referralId: existingRef,
      candidateId,
      name: cleanName,
    });
    return { candidateId, referralId: existingRef };
  }

  const res = await reserveUniqueReferId(db, {
    uid: params.uid,
    displayName: params.displayName,
    email: params.email,
    candidateId,
  });

  return {
    candidateId: res.candidateId || candidateId,
    referralId: res.referId || buildCleanReferId(params.displayName, params.email),
  };
}
