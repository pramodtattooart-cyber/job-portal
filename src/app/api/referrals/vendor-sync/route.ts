import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { z } from 'zod';
import { doc, getDoc, increment, setDoc, writeBatch } from 'firebase/firestore';
import { getBridgeFirestore, buildExternalCorsHeaders } from '@/lib/firestore-bridge';

const CODE_REGEX = /^[A-Za-z0-9_-]{3,64}$/;

function sanitizeSafeHttpUrl(raw?: string): string {
  if (!raw) return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  try {
    const withProto = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    const parsed = new URL(withProto);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.href.slice(0, 500);
    }
    return '';
  } catch {
    return '';
  }
}

function timingSafeMatch(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

const syncPayloadSchema = z.object({
  referralId: z.string().trim().min(3).max(64),
  vendorName: z.string().trim().max(120).optional().default(''),
  shopName: z.string().trim().max(150).optional().default(''),
  mobile: z.string().trim().max(30).optional().default(''),
  email: z.string().trim().max(150).optional().default(''),
  category: z.string().trim().max(80).optional().default('External Vendor'),
  address: z.string().trim().max(300).optional().default(''),
  landmark: z.string().trim().max(150).optional().default(''),
  city: z.string().trim().max(100).optional().default(''),
  district: z.string().trim().max(100).optional().default(''),
  state: z.string().trim().max(100).optional().default(''),
  pincode: z.string().trim().max(20).optional().default(''),
  gps: z.string().trim().max(120).optional().default(''),
  website: z.string().trim().max(300).optional().default(''),
  photoUrl: z.string().trim().max(500).optional().default(''),
  gstNumber: z.string().trim().max(40).optional().default(''),
  panNumber: z.string().trim().max(25).optional().default(''),
  externalVendorId: z.string().trim().max(100).optional().default(''),
  planName: z.string().trim().max(100).optional().default(''),
  notes: z.string().trim().max(500).optional().default(''),
  status: z.enum(['Pending', 'Verified', 'Active', 'Rejected']).optional().default('Verified'),
  commission: z.coerce.number().finite().min(0).max(100000).optional().default(250),
});

export async function OPTIONS(request: Request) {
  return new NextResponse(null, {
    status: 204,
    headers: buildExternalCorsHeaders(request),
  });
}

export async function POST(request: Request) {
  const corsHeaders = buildExternalCorsHeaders(request);

  try {
    let rawBody: Record<string, any>;
    try {
      rawBody = await request.json();
    } catch {
      return NextResponse.json(
        { success: false, error: 'Invalid JSON request body.' },
        { status: 400, headers: corsHeaders }
      );
    }

    if (!rawBody || typeof rawBody !== 'object' || Array.isArray(rawBody)) {
      return NextResponse.json(
        { success: false, error: 'Request body must be a JSON object.' },
        { status: 400, headers: corsHeaders }
      );
    }

    const headerSecret =
      request.headers.get('x-webhook-secret')?.trim() ||
      request.headers.get('x-api-key')?.trim() ||
      '';
    const authHeader = request.headers.get('authorization')?.trim() || '';
    const bearerSecret = authHeader.toLowerCase().startsWith('bearer ')
      ? authHeader.slice(7).trim()
      : '';
    const bodySecret = typeof rawBody.secret === 'string' ? rawBody.secret.trim() : '';
    const providedSecret = headerSecret || bearerSecret || bodySecret;

    if (!providedSecret || providedSecret.length < 12) {
      return NextResponse.json(
        {
          success: false,
          error: 'Missing or invalid webhook secret. Pass x-webhook-secret header from Admin > Website Referral Bridge.',
        },
        { status: 401, headers: corsHeaders }
      );
    }

    const envSecret = process.env.REFERRAL_WEBHOOK_SECRET?.trim();
    if (envSecret && !timingSafeMatch(providedSecret, envSecret)) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized webhook secret.' },
        { status: 403, headers: corsHeaders }
      );
    }

    const rawReferralOrVendorId = String(
      rawBody.referralId ??
        rawBody.referId ??
        rawBody.refCode ??
        rawBody.referralCode ??
        rawBody.agentId ??
        rawBody.agentVendorId ??
        rawBody.myVendorId ??
        rawBody.referredBy ??
        rawBody.vendorRefId ??
        ''
    ).trim();

    const normalizedInput = {
      referralId: rawReferralOrVendorId,
      vendorName: String(rawBody.vendorName ?? rawBody.ownerName ?? rawBody.fullName ?? rawBody.name ?? '').trim(),
      shopName: String(rawBody.shopName ?? rawBody.businessName ?? rawBody.storeName ?? '').trim(),
      mobile: String(rawBody.mobile ?? rawBody.phone ?? rawBody.contactNumber ?? '').trim(),
      email: String(rawBody.email ?? rawBody.vendorEmail ?? '').trim(),
      category: String(rawBody.category ?? rawBody.businessType ?? 'External Vendor').trim() || 'External Vendor',
      address: String(rawBody.address ?? rawBody.fullAddress ?? '').trim(),
      landmark: String(rawBody.landmark ?? '').trim(),
      city: String(rawBody.city ?? rawBody.town ?? '').trim(),
      district: String(rawBody.district ?? '').trim(),
      state: String(rawBody.state ?? '').trim(),
      pincode: String(rawBody.pincode ?? rawBody.zip ?? '').trim(),
      gps: String(rawBody.gps ?? rawBody.location ?? '').trim(),
      website: String(rawBody.website ?? rawBody.sourceWebsite ?? request.headers.get('origin') ?? '').trim(),
      photoUrl: String(rawBody.photoUrl ?? rawBody.logoUrl ?? rawBody.avatar ?? '').trim(),
      gstNumber: String(rawBody.gstNumber ?? rawBody.gst ?? '').trim().toUpperCase(),
      panNumber: String(rawBody.panNumber ?? rawBody.pan ?? '').trim().toUpperCase(),
      externalVendorId: String(rawBody.externalVendorId ?? rawBody.vendorId ?? rawBody.id ?? '').trim(),
      planName: String(rawBody.planName ?? rawBody.plan ?? '').trim(),
      notes: String(rawBody.notes ?? rawBody.remarks ?? '').trim(),
      status: rawBody.status || 'Verified',
      commission: rawBody.commission ?? rawBody.rewardAmount ?? 250,
    };

    const parsed = syncPayloadSchema.safeParse(normalizedInput);
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: 'Validation failed. Please check referralId and vendor fields.',
          issues: parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`),
        },
        { status: 400, headers: corsHeaders }
      );
    }

    const data = parsed.data;
    if (!CODE_REGEX.test(data.referralId)) {
      return NextResponse.json(
        { success: false, error: 'Invalid Referral/Vendor ID format.' },
        { status: 400, headers: corsHeaders }
      );
    }

    if (!data.vendorName && !data.shopName) {
      return NextResponse.json(
        { success: false, error: 'Either vendorName or shopName is required.' },
        { status: 400, headers: corsHeaders }
      );
    }

    const db = getBridgeFirestore();

    // Look up uppercase code first, then exact case (supports REF-..., JC-..., SUP-..., and UID/Vendor ID)
    const upperCode = data.referralId.toUpperCase();
    let matchedCode = upperCode;
    let refSnap = await getDoc(doc(db, 'referral_codes', upperCode));
    if (!refSnap.exists() && data.referralId !== upperCode) {
      matchedCode = data.referralId;
      refSnap = await getDoc(doc(db, 'referral_codes', data.referralId));
    }

    if (!refSnap.exists() || refSnap.data()?.active === false) {
      return NextResponse.json(
        {
          success: false,
          error: `Referral/Vendor ID "${data.referralId}" was not found. Ensure the agent has logged in so their ID is registered.`,
        },
        { status: 404, headers: corsHeaders }
      );
    }

    const refData = refSnap.data();
    const candidateUid = String(refData.candidateUid || '').trim();
    const candidateName = String(refData.candidateName || 'Partner').trim();
    const candidateId = String(refData.candidateId || matchedCode).trim();

    if (!candidateUid) {
      return NextResponse.json(
        { success: false, error: 'Referral ID is not linked to an active agent account.' },
        { status: 404, headers: corsHeaders }
      );
    }

    const vendorDocId = `EXT_${Date.now()}_${crypto.randomBytes(6).toString('hex')}`;
    const syncSignature = crypto
      .createHash('sha256')
      .update(`${providedSecret}:${vendorDocId}`, 'utf8')
      .digest('hex')
      .toUpperCase();

    const safeWebsite = sanitizeSafeHttpUrl(data.website);
    const safePhoto = sanitizeSafeHttpUrl(data.photoUrl);
    const fullFormattedAddress = [
      data.address,
      data.landmark ? `Near ${data.landmark}` : '',
      data.city,
      data.district,
      data.state,
      data.pincode ? `PIN - ${data.pincode}` : '',
    ]
      .filter(Boolean)
      .join(', ');

    const nowIso = new Date().toISOString();

    const vendorPayload = {
      id: vendorDocId,
      name: data.shopName || data.vendorName,
      shopName: data.shopName || data.vendorName,
      ownerName: data.vendorName || data.shopName,
      mobile: data.mobile,
      email: data.email,
      category: data.category,
      address: data.address,
      landmark: data.landmark,
      city: data.city,
      district: data.district,
      state: data.state,
      pincode: data.pincode,
      fullFormattedAddress,
      gps: data.gps,
      photoUrl: safePhoto,
      gstNumber: data.gstNumber,
      panNumber: data.panNumber,
      sourceWebsite:
        safeWebsite ||
        (data.website ? data.website.replace(/[^a-zA-Z0-9._:/-]/g, '').slice(0, 120) : 'External Website'),
      externalVendorId: data.externalVendorId || vendorDocId,
      planName: data.planName,
      notes: data.notes,
      status: data.status,
      commission: data.commission,
      candidateUid,
      referredByCode: matchedCode,
      referredByWorkerId: candidateId,
      referredByName: candidateName,
      syncedFromExternal: true,
      syncSignature,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    await setDoc(doc(db, 'vendors', vendorDocId), vendorPayload);

    // Also mirror into workers/{candidateUid}/referred_vendors so the matched Agent's Dashboard
    // live metric cards (Total Vendors Joined / Verified) and Referred Vendors List update immediately.
    try {
      const cleanWorkerId = candidateUid.replace(/[^a-zA-Z0-9_-]/g, '');
      const cleanVendorId = (data.externalVendorId || vendorDocId)
        .replace(/[^a-zA-Z0-9_-]/g, '_')
        .slice(0, 120);
      if (cleanWorkerId && cleanVendorId) {
        const trackSig = crypto
          .createHash('sha256')
          .update(`${providedSecret}:${cleanWorkerId}:${cleanVendorId}`, 'utf8')
          .digest('hex')
          .toUpperCase();
        const normalizedStatus: 'joined' | 'verified' =
          data.status === 'Verified' || data.status === 'Active' ? 'verified' : 'joined';

        const workerBatch = writeBatch(db);
        const workerRef = doc(db, 'workers', cleanWorkerId);
        const referredVendorRef = doc(db, 'workers', cleanWorkerId, 'referred_vendors', cleanVendorId);

        workerBatch.set(referredVendorRef, {
          vendor_id: cleanVendorId,
          workerId: cleanWorkerId,
          referral_id: matchedCode,
          vendor_name: (vendorPayload.ownerName || vendorPayload.shopName || 'Vendor').slice(0, 160),
          business_name: (vendorPayload.shopName || vendorPayload.ownerName || 'Shop').slice(0, 200),
          phone: (vendorPayload.mobile || 'N/A').slice(0, 32),
          status: normalizedStatus,
          timestamp: nowIso,
          joinedAt: nowIso,
          ...(normalizedStatus === 'verified' ? { verifiedAt: nowIso } : {}),
          updatedAt: nowIso,
          syncSignature: trackSig,
        });

        workerBatch.set(
          workerRef,
          {
            workerId: cleanWorkerId,
            uid: cleanWorkerId,
            referral_id: matchedCode,
            ...(candidateId ? { candidateId: candidateId.slice(0, 64) } : {}),
            ...(candidateName ? { name: candidateName.slice(0, 160) } : {}),
            total_joined: increment(1),
            total_verified: increment(normalizedStatus === 'verified' ? 1 : 0),
            lastVendorId: cleanVendorId,
            syncSignature: trackSig,
            updatedAt: nowIso,
          },
          { merge: true }
        );

        await workerBatch.commit();
      }
    } catch {
      // Non-blocking mirror (e.g., if externalVendorId already synced previously)
    }

    return NextResponse.json(
      {
        success: true,
        vendorId: vendorDocId,
        referralId: matchedCode,
        referredBy: candidateName,
        shopName: vendorPayload.shopName,
        ownerName: vendorPayload.ownerName,
        status: vendorPayload.status,
        syncedAt: nowIso,
      },
      { status: 201, headers: corsHeaders }
    );
  } catch (error: any) {
    console.error('External vendor referral sync error:', error);
    if (error?.code === 'permission-denied') {
      return NextResponse.json(
        {
          success: false,
          error:
            'Webhook authorization rejected. Verify the Webhook Secret matches Admin > Website Referral Bridge and that External Sync is enabled.',
        },
        { status: 403, headers: corsHeaders }
      );
    }
    return NextResponse.json(
      { success: false, error: 'Failed to sync external vendor referral.' },
      { status: 500, headers: corsHeaders }
    );
  }
}
