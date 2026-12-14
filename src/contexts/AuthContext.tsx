'use client';

import React, { createContext, useState, useEffect, useCallback } from 'react';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';
import { useAuth as useFirebaseAuth, useFirestore } from '@/firebase';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  GoogleAuthProvider,
  signInWithPopup,
  updatePassword,
  updateProfile,
  sendPasswordResetEmail,
} from 'firebase/auth';
import { doc, setDoc, getDoc } from 'firebase/firestore';
import {
  ADMIN_EMAILS,
  isAdminEmail,
  resolveAuthoritativeRole,
  type PlatformRole,
} from '@/lib/rbac';
import {
  buildCleanAgentId,
  ensureAccountIds,
  reserveUniqueReferId,
} from '@/lib/id-generator';

export { ADMIN_EMAILS, isAdminEmail };

const SETTINGS_UNLOCKED_KEY = 'dukaango-settings-unlocked';

interface AuthErrorState {
  code?: string;
  message: string;
}

interface AuthContextType {
  currentUser: any | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<boolean>;
  signup: (data: any) => Promise<boolean>;
  signInWithGoogle: () => Promise<boolean>;
  resetPassword: (email: string) => Promise<boolean>;
  logout: () => void;
  updateCurrentUser: (updatedData: Partial<any>, showToast?: boolean) => void;
  domainError: string | null;
  authError: AuthErrorState | null;
  clearAuthError: () => void;
}

export const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const auth = useFirebaseAuth();
  const db = useFirestore();
  const [currentUser, setCurrentUser] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [domainError, setDomainError] = useState<string | null>(null);
  const [authError, setAuthError] = useState<AuthErrorState | null>(null);
  const { toast } = useToast();
  const router = useRouter();

  const clearAuthError = useCallback(() => {
    setAuthError(null);
  }, []);

  // Real Firebase Auth listener — no guest/local bypasses
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(
      auth,
      async (firebaseUser) => {
        try {
          if (firebaseUser) {
            let hasAdminClaim = false;
            try {
              const tokenRes = await firebaseUser.getIdTokenResult();
              hasAdminClaim = Boolean(tokenRes?.claims?.admin === true);
            } catch {
              hasAdminClaim = false;
            }

            const verifiedRole: PlatformRole = resolveAuthoritativeRole({
              email: firebaseUser.email,
              hasAdminClaim,
            });

            if (db) {
              const docRef = doc(db, 'candidates', firebaseUser.uid);
              const docSnap = await getDoc(docRef);

              if (docSnap.exists()) {
                const firestoreData = docSnap.data();
                const displayName = firestoreData.name || firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'User';

                const ensured = await ensureAccountIds(db, {
                  uid: firebaseUser.uid,
                  displayName,
                  email: firebaseUser.email,
                  existingCandidateId: firestoreData.candidateId,
                  existingReferralId: firestoreData.referralId,
                });

                setCurrentUser({
                  uid: firebaseUser.uid,
                  id: firebaseUser.uid,
                  role: verifiedRole,
                  ownerName: displayName,
                  businessName: firestoreData.businessName || '',
                  email: firebaseUser.email || '',
                  status: 'Active',
                  myVendorId: firebaseUser.uid,
                  referralId: ensured.referralId,
                  candidateId: ensured.candidateId,
                });
              } else {
                const displayName = firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'User';
                const ensured = await ensureAccountIds(db, {
                  uid: firebaseUser.uid,
                  displayName,
                  email: firebaseUser.email,
                });
                await setDoc(
                  docRef,
                  {
                    uid: firebaseUser.uid,
                    role: verifiedRole,
                    name: displayName,
                    email: firebaseUser.email || '',
                    candidateId: ensured.candidateId,
                    referralId: ensured.referralId,
                    walletBalance: 0,
                    totalEarnings: 0,
                    trainingProgress: 0,
                    kycStatus: 'Not Started',
                    createdAt: new Date().toISOString(),
                  },
                  { merge: true }
                ).catch(() => {});

                setCurrentUser({
                  uid: firebaseUser.uid,
                  id: firebaseUser.uid,
                  role: verifiedRole,
                  ownerName: displayName,
                  email: firebaseUser.email || '',
                  status: 'Active',
                  myVendorId: firebaseUser.uid,
                  referralId: ensured.referralId,
                  candidateId: ensured.candidateId,
                });
              }
            } else {
              setCurrentUser({
                uid: firebaseUser.uid,
                id: firebaseUser.uid,
                role: verifiedRole,
                ownerName: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'User',
                email: firebaseUser.email || '',
                status: 'Active',
                myVendorId: firebaseUser.uid,
              });
            }
          } else {
            if (typeof window !== 'undefined') {
              sessionStorage.removeItem(SETTINGS_UNLOCKED_KEY);
            }
            setCurrentUser(null);
          }
        } catch (error) {
          console.error('Auth state synchronization error:', error);
        } finally {
          setLoading(false);
        }
      },
      (error) => {
        console.error('Auth state listener error:', error);
        setLoading(false);
      }
    );
    return () => unsubscribe();
  }, [auth, db]);

  const signup = useCallback(
    async (data: any): Promise<boolean> => {
      if (!db) return false;
      setAuthError(null);
      const normalizedEmail = (data.email || '').trim().toLowerCase();
      try {
        const userCredential = await createUserWithEmailAndPassword(auth, normalizedEmail, data.password);
        const user = userCredential.user;

        const cleanName = (data.ownerName || '').trim() || normalizedEmail.split('@')[0];
        await updateProfile(user, { displayName: cleanName });

        // Role is strictly derived from verified admin allowlist — never self-escalated
        const role: PlatformRole = resolveAuthoritativeRole({ email: normalizedEmail });

        const generatedCandId = buildCleanAgentId();
        const nowIso = new Date().toISOString();

        const profileData = {
          uid: user.uid,
          role,
          candidateId: generatedCandId,
          referralId: '',
          name: cleanName,
          businessName: (data.businessName || '').trim(),
          email: normalizedEmail,
          phone: (data.phone || '').trim(),
          walletBalance: 0,
          totalEarnings: 0,
          trainingProgress: 0,
          kycStatus: 'Not Started',
          createdAt: nowIso,
        };

        await setDoc(doc(db, 'candidates', user.uid), profileData);

        const reserved = await reserveUniqueReferId(db, {
          uid: user.uid,
          displayName: cleanName,
          email: normalizedEmail,
          candidateId: generatedCandId,
        });
        const generatedRefId = reserved.referId || `DG-${user.uid.slice(0, 6).toUpperCase()}`;

        setCurrentUser({
          uid: user.uid,
          id: user.uid,
          role,
          ownerName: cleanName,
          businessName: profileData.businessName,
          email: normalizedEmail,
          status: 'Active',
          myVendorId: user.uid,
          referralId: generatedRefId,
          candidateId: generatedCandId,
        });

        toast({
          title: `Account Created! ID: ${generatedRefId}`,
          description: `आपका अकाउंट और Refer ID (${generatedRefId}) सफलतापूर्वक बन गया है।`,
        });
        return true;
      } catch (error: any) {
        const code = error?.code as string | undefined;
        let errorMsg = 'Could not create account. Please try again.';

        if (code === 'auth/email-already-in-use') {
          errorMsg = 'यह ईमेल पहले से रजिस्टर्ड है। कृपया Sign In करें।';
        } else if (code === 'auth/invalid-email') {
          errorMsg = 'कृपया सही ईमेल पता दर्ज करें।';
        } else if (code === 'auth/weak-password') {
          errorMsg = 'पासवर्ड कम से कम 6 अक्षरों का होना चाहिए।';
        } else if (code === 'auth/operation-not-allowed') {
          errorMsg = 'Email/Password sign-up is disabled in Firebase Console. Please enable Email/Password sign-in provider.';
        } else if (error?.message) {
          errorMsg = error.message;
        }

        setAuthError({ code, message: errorMsg });
        toast({
          title: code === 'auth/email-already-in-use' ? 'Account Already Exists' : 'Registration Failed',
          description: errorMsg,
          variant: 'destructive',
        });
        return false;
      }
    },
    [auth, db, toast]
  );

  const login = useCallback(
    async (email: string, password: string): Promise<boolean> => {
      setAuthError(null);
      const normalizedEmail = (email || '').trim().toLowerCase();
      try {
        const credential = await signInWithEmailAndPassword(auth, normalizedEmail, password);
        if (db && credential.user) {
          const docRef = doc(db, 'candidates', credential.user.uid);
          const docSnap = await getDoc(docRef);
          if (!docSnap.exists()) {
            const role: PlatformRole = resolveAuthoritativeRole({ email: normalizedEmail });
            const displayName = credential.user.displayName || normalizedEmail.split('@')[0];
            const cleanCandId = buildCleanAgentId();
            await setDoc(docRef, {
              uid: credential.user.uid,
              role,
              candidateId: cleanCandId,
              name: displayName,
              email: normalizedEmail,
              walletBalance: 0,
              totalEarnings: 0,
              trainingProgress: 0,
              kycStatus: 'Not Started',
              createdAt: new Date().toISOString(),
            });
            await reserveUniqueReferId(db, {
              uid: credential.user.uid,
              displayName,
              email: normalizedEmail,
              candidateId: cleanCandId,
            }).catch(() => {});
          }
        }
        toast({ title: 'Login Successful!', description: 'आपका अकाउंट लॉगिन हो गया है।' });
        return true;
      } catch (error: any) {
        const code = error?.code as string | undefined;
        let errorMsg = 'गलत ईमेल या पासवर्ड। कृपया सही जानकारी डालें या नया अकाउंट बनाएं।';
        if (code === 'auth/too-many-requests') {
          errorMsg = 'बहुत अधिक गलत प्रयास हुए हैं। कृपया थोड़ी देर बाद कोशिश करें।';
        } else if (code === 'auth/invalid-email') {
          errorMsg = 'कृपया सही ईमेल पता दर्ज करें।';
        }

        setAuthError({ code, message: errorMsg });
        toast({ title: 'Login Failed', description: errorMsg, variant: 'destructive' });
        return false;
      }
    },
    [auth, db, toast]
  );

  const resetPassword = useCallback(
    async (email: string): Promise<boolean> => {
      const normalizedEmail = (email || '').trim().toLowerCase();
      if (!normalizedEmail) {
        setAuthError({ code: 'auth/missing-email', message: 'पासवर्ड रीसेट करने के लिए पहले ईमेल पता लिखें।' });
        return false;
      }
      setAuthError(null);
      try {
        await sendPasswordResetEmail(auth, normalizedEmail);
        toast({
          title: 'Reset Link Sent',
          description: `पासवर्ड रीसेट लिंक ${normalizedEmail} पर भेज दिया गया है।`,
        });
        return true;
      } catch (error: any) {
        const code = error?.code as string | undefined;
        const msg =
          code === 'auth/invalid-email'
            ? 'कृपया सही ईमेल पता दर्ज करें।'
            : 'पासवर्ड रीसेट ईमेल नहीं भेजा जा सका। कृपया ईमेल जांचें।';
        setAuthError({ code, message: msg });
        toast({ title: 'Reset Failed', description: msg, variant: 'destructive' });
        return false;
      }
    },
    [auth, toast]
  );

  const signInWithGoogle = useCallback(async (): Promise<boolean> => {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    setDomainError(null);
    setAuthError(null);

    try {
      const result = await signInWithPopup(auth, provider);
      if (db && result.user) {
        const docRef = doc(db, 'candidates', result.user.uid);
        const docSnap = await getDoc(docRef);
        if (!docSnap.exists()) {
          const role: PlatformRole = resolveAuthoritativeRole({ email: result.user.email });
          const displayName = result.user.displayName || result.user.email?.split('@')[0] || 'User';
          const cleanCandId = buildCleanAgentId();
          await setDoc(docRef, {
            uid: result.user.uid,
            role,
            name: displayName,
            email: result.user.email || '',
            candidateId: cleanCandId,
            kycStatus: 'Not Started',
            walletBalance: 0,
            totalEarnings: 0,
            trainingProgress: 0,
            createdAt: new Date().toISOString(),
          });
          await reserveUniqueReferId(db, {
            uid: result.user.uid,
            displayName,
            email: result.user.email,
            candidateId: cleanCandId,
          }).catch(() => {});
        }
      }

      toast({ title: 'Signed In with Google', description: `Welcome, ${result.user.displayName || 'User'}` });
      return true;
    } catch (error: any) {
      const code = error?.code as string | undefined;
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        return false;
      }
      if (code === 'auth/unauthorized-domain') {
        const currentDomain = typeof window !== 'undefined' ? window.location.hostname : 'this domain';
        setDomainError(currentDomain);
        const msg =
          'इस डिफ़ॉल्ट डोमेन पर Google पॉपअप की जगह ऊपर दिया गया Email और Password साइन-अप / लॉगिन इस्तेमाल करें (बिना डोमेन सेटअप के तुरंत चलता है)।';
        setAuthError({ code, message: msg });
        toast({ title: 'Email & Password Login Use Karein', description: msg, variant: 'destructive' });
      } else {
        setAuthError({ code, message: 'Google sign-in failed. Please use Email & Password sign-in above.' });
        toast({ title: 'Google Sign-In Failed', description: 'Please use Email & Password above.', variant: 'destructive' });
      }
      return false;
    }
  }, [auth, db, toast]);

  const logout = useCallback(async () => {
    try {
      if (typeof window !== 'undefined') {
        sessionStorage.removeItem(SETTINGS_UNLOCKED_KEY);
      }
      if (auth.currentUser) {
        await signOut(auth);
      }
      setCurrentUser(null);
      setAuthError(null);
      router.push('/login');
    } catch (error) {
      console.error('Logout error:', error);
      toast({ title: 'Logout Failed', variant: 'destructive' });
    }
  }, [auth, router, toast]);

  const updateCurrentUser = useCallback(
    (updatedData: Partial<any>, showToast: boolean = true) => {
      if (!currentUser?.uid) return;

      if (updatedData.password && auth.currentUser) {
        updatePassword(auth.currentUser, updatedData.password).catch((error) => {
          console.error('Error updating password:', error);
          toast({
            title: 'Password Update Failed',
            description: error.message || 'Could not update password.',
            variant: 'destructive',
          });
        });
      }

      // Never allow client-side role self-escalation
      const { password, role: _ignoredRole, ...rest } = updatedData;
      const finalUser = { ...currentUser, ...rest };
      setCurrentUser(finalUser);

      if (db && auth.currentUser) {
        setDoc(doc(db, 'candidates', currentUser.uid), { ...rest }, { merge: true }).catch((error) => {
          console.error('Error updating candidate profile:', error);
          toast({ title: 'Sync Error', description: 'Could not save user data.', variant: 'destructive' });
        });
      }

      if (showToast) toast({ title: 'Profile Updated' });
    },
    [currentUser, auth, db, toast]
  );

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        loading,
        login,
        signup,
        signInWithGoogle,
        resetPassword,
        logout,
        updateCurrentUser,
        domainError,
        authError,
        clearAuthError,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
