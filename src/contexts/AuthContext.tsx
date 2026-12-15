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
  EmailAuthProvider,
  linkWithCredential,
  signInWithPopup,
  updatePassword,
  updateProfile,
  sendPasswordResetEmail,
  sendEmailVerification,
} from 'firebase/auth';
import { doc, setDoc, getDoc } from 'firebase/firestore';
import {
  ADMIN_EMAILS,
  isAdminEmail,
  isAdminRole,
  resolveAuthoritativeRole,
  type PlatformRole,
} from '@/lib/rbac';
import {
  buildCleanAgentId,
  ensureAccountIds,
  reserveUniqueReferId,
} from '@/lib/id-generator';
import {
  clearStoredPendingReferralCode,
  getStoredPendingReferralCode,
  normalizeReferralCode,
  registerCandidateReferralRelationship,
} from '@/lib/referral-system';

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
  signInWithGoogle: (options?: { requireAdmin?: boolean }) => Promise<boolean>;
  resetPassword: (email: string) => Promise<boolean>;
  sendVerificationEmail: () => Promise<boolean>;
  refreshSession: () => Promise<boolean>;
  setAdminPassword: (newPassword: string) => Promise<{ ok: boolean; message: string }>;
  logout: (redirectTo?: string | null) => Promise<void>;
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
              emailVerified: Boolean(firebaseUser.emailVerified),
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
                  emailVerified: Boolean(firebaseUser.emailVerified),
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
                  emailVerified: Boolean(firebaseUser.emailVerified),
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
                emailVerified: Boolean(firebaseUser.emailVerified),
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
        const role: PlatformRole = resolveAuthoritativeRole({
          email: normalizedEmail,
          emailVerified: Boolean(user.emailVerified),
        });

        if (isAdminEmail(normalizedEmail) && !user.emailVerified) {
          await sendEmailVerification(user).catch(() => {});
        }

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
        const generatedRefId = reserved.referId || `JCP${Math.floor(10001 + Math.random() * 89000)}`;

        const incomingRefCode = normalizeReferralCode(data.referralCode || getStoredPendingReferralCode());
        if (incomingRefCode && incomingRefCode !== generatedRefId) {
          await registerCandidateReferralRelationship(db, {
            referredUid: user.uid,
            referredName: cleanName,
            referredEmail: normalizedEmail,
            referredPhone: (data.phone || '').trim(),
            referralCode: incomingRefCode,
            registrationCompleted: true,
            profileVerified: false,
            paymentApproved: false,
          }).catch(() => {});
          clearStoredPendingReferralCode();
        }

        setCurrentUser({
          uid: user.uid,
          id: user.uid,
          role,
          emailVerified: Boolean(user.emailVerified),
          ownerName: cleanName,
          businessName: profileData.businessName,
          email: normalizedEmail,
          status: 'Active',
          myVendorId: user.uid,
          referralId: generatedRefId,
          candidateId: generatedCandId,
        });

        toast({
          title: isAdminEmail(normalizedEmail)
            ? 'Verification Link Sent to Admin Gmail!'
            : `Account Created! ID: ${generatedRefId}`,
          description: isAdminEmail(normalizedEmail)
            ? 'कृपया अपने Gmail इनबॉक्स में भेजा गया वेरिफिकेशन लिंक क्लिक करें ताकि एडमिन पैनल अनलॉक हो सके।'
            : `आपका अकाउंट और Refer ID (${generatedRefId}) सफलतापूर्वक बन गया है।`,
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
            const role: PlatformRole = resolveAuthoritativeRole({
              email: normalizedEmail,
              emailVerified: Boolean(credential.user.emailVerified),
            });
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

  const sendVerificationEmail = useCallback(async (): Promise<boolean> => {
    const user = auth.currentUser;
    if (!user) return false;
    try {
      await sendEmailVerification(user);
      toast({
        title: 'Verification Email Sent',
        description: `वेरिफिकेशन लिंक ${user.email} पर भेज दिया गया है। इनबॉक्स या स्पैम फ़ोल्डर चेक करें।`,
      });
      return true;
    } catch (error: any) {
      const msg =
        error?.code === 'auth/too-many-requests'
          ? 'कृपया थोड़ी देर प्रतीक्षा करें — वेरिफिकेशन ईमेल पहले ही भेजा जा चुका है।'
          : 'वेरिफिकेशन ईमेल नहीं भेजा जा सका। कृपया थोड़ी देर बाद कोशिश करें।';
      setAuthError({ code: error?.code, message: msg });
      toast({ title: 'Verification Failed', description: msg, variant: 'destructive' });
      return false;
    }
  }, [auth, toast]);

  const refreshSession = useCallback(async (): Promise<boolean> => {
    const user = auth.currentUser;
    if (!user) return false;
    try {
      await user.reload();
      const tokenRes = await user.getIdTokenResult(true);
      const hasAdminClaim = Boolean(tokenRes?.claims?.admin === true);
      const verifiedRole = resolveAuthoritativeRole({
        email: user.email,
        emailVerified: Boolean(user.emailVerified),
        hasAdminClaim,
      });
      setCurrentUser((prev: any) =>
        prev
          ? {
              ...prev,
              role: verifiedRole,
              emailVerified: Boolean(user.emailVerified),
            }
          : prev
      );
      return isAdminRole(verifiedRole);
    } catch (error) {
      console.error('Failed to refresh session:', error);
      return false;
    }
  }, [auth]);

  const setAdminPassword = useCallback(
    async (newPassword: string): Promise<{ ok: boolean; message: string }> => {
      const user = auth.currentUser;
      if (!user || !user.email) {
        return { ok: false, message: 'Please sign in as Admin first.' };
      }
      if (newPassword.length < 8) {
        return { ok: false, message: 'पासवर्ड कम से कम 8 अक्षरों का होना चाहिए।' };
      }
      try {
        const hasPasswordProvider = user.providerData.some((p) => p.providerId === 'password');
        if (hasPasswordProvider) {
          await updatePassword(user, newPassword);
        } else {
          const cred = EmailAuthProvider.credential(user.email, newPassword);
          await linkWithCredential(user, cred);
        }
        toast({
          title: 'Admin Password Saved!',
          description: 'अब आप अपने Admin Email और इस नए पासवर्ड से कभी भी लॉगिन कर सकते हैं।',
        });
        return { ok: true, message: 'Admin password updated successfully.' };
      } catch (error: any) {
        const code = error?.code as string | undefined;
        let message = 'पासवर्ड सेव नहीं हो सका। कृपया दोबारा प्रयास करें।';
        if (code === 'auth/requires-recent-login') {
          message =
            'सुरक्षा के लिए कृपया एक बार Sign Out करके दोबारा Sign In करें, फिर नया पासवर्ड सेट करें।';
        } else if (code === 'auth/weak-password') {
          message = 'कृपया मजबूत पासवर्ड चुनें (कम से कम 8 अक्षर, अंक और सिंबल)।';
        } else if (code === 'auth/provider-already-linked') {
          try {
            await updatePassword(user, newPassword);
            toast({
              title: 'Admin Password Updated!',
              description: 'आपका नया एडमिन पासवर्ड सफलतापूर्वक अपडेट हो गया है।',
            });
            return { ok: true, message: 'Admin password updated successfully.' };
          } catch {
            message = 'कृपया दोबारा लॉगिन करके पासवर्ड अपडेट करें।';
          }
        }
        toast({ title: 'Password Update Failed', description: message, variant: 'destructive' });
        return { ok: false, message };
      }
    },
    [auth, toast]
  );

  const signInWithGoogle = useCallback(
    async (options?: { requireAdmin?: boolean }): Promise<boolean> => {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      setDomainError(null);
      setAuthError(null);

      try {
        const result = await signInWithPopup(auth, provider);
        const signedEmail = (result.user.email || '').trim().toLowerCase();

        if (options?.requireAdmin && !isAdminEmail(signedEmail)) {
          await signOut(auth).catch(() => {});
          setCurrentUser(null);
          const deniedMsg =
            'एक्सेस अस्वीकृत! केवल अधिकृत एडमिन अकाउंट ही एडमिन पैनल ओपन कर सकता है।';
          setAuthError({ code: 'auth/admin-denied', message: deniedMsg });
          toast({ title: 'Admin Access Denied', description: deniedMsg, variant: 'destructive' });
          return false;
        }

        if (db && result.user) {
          const docRef = doc(db, 'candidates', result.user.uid);
          const docSnap = await getDoc(docRef);
          if (!docSnap.exists()) {
            const role: PlatformRole = resolveAuthoritativeRole({
              email: result.user.email,
              emailVerified: Boolean(result.user.emailVerified),
            });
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
            const reservedGoogle = await reserveUniqueReferId(db, {
              uid: result.user.uid,
              displayName,
              email: result.user.email,
              candidateId: cleanCandId,
            }).catch(() => ({ ok: false, referId: '' }));
            const googleRefCode = getStoredPendingReferralCode();
            if (googleRefCode && googleRefCode !== reservedGoogle?.referId) {
              await registerCandidateReferralRelationship(db, {
                referredUid: result.user.uid,
                referredName: displayName,
                referredEmail: result.user.email || '',
                referralCode: googleRefCode,
                registrationCompleted: true,
                profileVerified: false,
                paymentApproved: false,
              }).catch(() => {});
              clearStoredPendingReferralCode();
            }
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
            'इस डोमेन पर Google पॉपअप की जगह ऊपर दिया गया Email और Password लॉगिन इस्तेमाल करें।';
          setAuthError({ code, message: msg });
          toast({ title: 'Email & Password Login Use Karein', description: msg, variant: 'destructive' });
        } else {
          setAuthError({ code, message: 'Google sign-in failed. Please use Email & Password sign-in above.' });
          toast({ title: 'Google Sign-In Failed', description: 'Please use Email & Password above.', variant: 'destructive' });
        }
        return false;
      }
    },
    [auth, db, toast]
  );

  const logout = useCallback(
    async (redirectTo: string | null = '/login') => {
      try {
        if (typeof window !== 'undefined') {
          sessionStorage.removeItem(SETTINGS_UNLOCKED_KEY);
        }
        if (auth.currentUser) {
          await signOut(auth);
        }
        setCurrentUser(null);
        setAuthError(null);
        if (redirectTo) {
          router.push(redirectTo);
        }
      } catch (error) {
        console.error('Logout error:', error);
        toast({ title: 'Logout Failed', variant: 'destructive' });
      }
    },
    [auth, router, toast]
  );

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
        sendVerificationEmail,
        refreshSession,
        setAdminPassword,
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
