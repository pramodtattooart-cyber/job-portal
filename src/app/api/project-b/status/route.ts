import { NextResponse } from 'next/server';
import { getSecondaryAdmin } from '@/lib/firebase-admin';
import { verifyServerRequestAuth } from '@/lib/server-auth';

/**
 * Admin-only Secure Bridge API for Project B connectivity checks.
 * Enforces strict server-side RBAC so Agents/Vendors cannot invoke Admin bridge endpoints.
 */
export async function GET(request: Request) {
  try {
    const authResult = await verifyServerRequestAuth(request, { requireAdmin: true });
    if (!authResult.ok) {
      return NextResponse.json(
        { success: false, error: authResult.error },
        { status: authResult.status }
      );
    }

    const secondaryDb = getSecondaryAdmin().firestore();
    const systemSnap = await secondaryDb.collection('system').doc('status').get();

    return NextResponse.json({
      success: true,
      bridge: 'Active',
      linkedAdmin: authResult.uid,
      role: authResult.role,
      projectBStatus: 'Connected',
      data: systemSnap.exists ? systemSnap.data() : { message: 'Node online, no specific data found.' },
    });
  } catch (error: any) {
    console.error('Bridge Fault:', error);
    return NextResponse.json(
      {
        success: false,
        error: 'Bridge connection check failed.',
      },
      { status: 500 }
    );
  }
}
