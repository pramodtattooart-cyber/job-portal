
import { NextResponse } from 'next/server';
import { getSecondaryAdmin, primaryAuth } from '@/lib/firebase-admin';

/**
 * @fileOverview Secure Bridge API for Project B.
 * Authenticates user from Project A and performs operations on Project B.
 */

export async function GET(request: Request) {
  try {
    // 1. Extract the session token from Project A login
    const authHeader = request.headers.get('Authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Authorization Signal Required' }, { status: 401 });
    }

    const idToken = authHeader.split('Bearer ')[1];

    // 2. Verify identity using Primary Auth Node (Project A)
    // This ensures only logged-in Dukaango users can cross the bridge
    const decodedToken = await primaryAuth().verifyIdToken(idToken);
    const userId = decodedToken.uid;

    // 3. Connect to Secondary Node (Project B)
    const secondaryDb = getSecondaryAdmin().firestore();
    
    // Example: Fetch global config or specific data from Project B
    // We check connectivity by trying to read a dummy system doc
    const systemSnap = await secondaryDb.collection('system').doc('status').get();
    
    return NextResponse.json({
      success: true,
      bridge: 'Active',
      linkedUser: userId,
      projectBStatus: 'Connected',
      data: systemSnap.exists ? systemSnap.data() : { message: 'Node online, no specific data found.' }
    });

  } catch (error: any) {
    console.error('Bridge Fault:', error);
    
    if (error.code === 'auth/id-token-expired') {
      return NextResponse.json({ error: 'Session Expired' }, { status: 401 });
    }

    return NextResponse.json({ 
      success: false, 
      error: 'Signal Interrupted',
      details: error.message 
    }, { status: 500 });
  }
}
