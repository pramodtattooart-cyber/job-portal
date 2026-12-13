
'use client';

import React, { createContext, useState, useEffect, useCallback } from 'react';
import { useLocalStorage } from '@/hooks/useLocalStorage';
import type { Vendor, CandidateProfile } from '@/lib/types';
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
  sendPasswordResetEmail
} from 'firebase/auth';
import { doc, setDoc, getDoc } from 'firebase/firestore';

const VENDORS_STORAGE_KEY = 'dukaango-vendors';
const SETTINGS_UNLOCKED_KEY = 'dukaango-settings-unlocked';
const GUEST_SESSION_KEY = 'jobconnect-guest-session';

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
  continueAsGuest: (role?: 'candidate' | 'admin') => Promise<boolean>;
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
  const [vendors, setVendors] = useLocalStorage<any[]>(VENDORS_STORAGE_KEY, []);
  const [currentUser, setCurrentUser] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [domainError, setDomainError] = useState<string | null>(null);
  const [authError, setAuthError] = useState<AuthErrorState | null>(null);
  const { toast } = useToast();
  const router = useRouter();

  const clearAuthError = useCallback(() => {
    setAuthError(null);
  }, []);

  // Handle Auth State Changes
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(
      auth,
      async (firebaseUser) => {
        try {
          if (firebaseUser) {
            if (typeof window !== 'undefined') {
              sessionStorage.removeItem(GUEST_SESSION_KEY);
            }
            if (db) {
              const docRef = doc(db, 'candidates', firebaseUser.uid);
              const docSnap = await getDoc(docRef);

              if (docSnap.exists()) {
                const firestoreData = docSnap.data();
                const userData = {
                  uid: firebaseUser.uid,
                  id: firebaseUser.uid,
                  role: firestoreData.role || (firebaseUser.email === 'admin@jobconnect.pro' ? 'admin' : 'candidate'),
                  ownerName: firestoreData.name || firebaseUser.displayName || 'User',
                  businessName: firestoreData.businessName || '',
                  email: firebaseUser.email || '',
                  status: 'Active',
                  isGuest: Boolean(firestoreData.isGuest || firebaseUser.email?.endsWith('@guest.jobconnect.pro')),
                  myVendorId: firebaseUser.uid
                };
                setCurrentUser(userData);
              } else {
                // Fallback for new social or auth users without a Firestore doc yet
                const isGuestEmail = Boolean(firebaseUser.email?.endsWith('@guest.jobconnect.pro'));
                const role = firebaseUser.email === 'admin@jobconnect.pro' ? 'admin' : 'candidate';
                const userData = {
                  uid: firebaseUser.uid,
                  id: firebaseUser.uid,
                  role,
                  ownerName: firebaseUser.displayName || (isGuestEmail ? 'Guest User' : 'Partner User'),
                  email: firebaseUser.email || '',
                  status: 'Active',
                  isGuest: isGuestEmail,
                  myVendorId: firebaseUser.uid
                };
                setCurrentUser(userData);
              }
            }
          } else {
            let restoredGuest: any = null;
            if (typeof window !== 'undefined') {
              const rawGuest = sessionStorage.getItem(GUEST_SESSION_KEY);
              if (rawGuest) {
                try {
                  restoredGuest = JSON.parse(rawGuest);
                } catch (parseErr) {
                  console.error('Error parsing guest session:', parseErr);
                  sessionStorage.removeItem(GUEST_SESSION_KEY);
                }
              }
              if (!restoredGuest) {
                sessionStorage.removeItem(SETTINGS_UNLOCKED_KEY);
              }
            }
            setCurrentUser(restoredGuest);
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

  const signup = useCallback(async (data: any): Promise<boolean> => {
    if (!db) return false;
    setAuthError(null);
    const normalizedEmail = (data.email || '').trim().toLowerCase();
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, normalizedEmail, data.password);
      const user = userCredential.user;
      
      await updateProfile(user, { displayName: data.ownerName });

      // Identify role
      const role = data.role || (normalizedEmail === 'admin@jobconnect.pro' ? 'admin' : 'candidate');

      // Create profile in Firestore (Master Record)
      const profileData: any = {
        uid: user.uid,
        role: role,
        candidateId: 'JC-' + Math.random().toString(36).substr(2, 4).toUpperCase(),
        name: data.ownerName,
        businessName: data.businessName || '',
        email: normalizedEmail,
        phone: data.phone || '',
        walletBalance: 0,
        totalEarnings: 0,
        trainingProgress: 0,
        kycStatus: 'Not Started',
        isGuest: Boolean(data.isGuest),
        createdAt: new Date().toISOString()
      };

      await setDoc(doc(db, 'candidates', user.uid), profileData);
      setCurrentUser({
        uid: user.uid,
        id: user.uid,
        role,
        ownerName: data.ownerName || 'User',
        businessName: data.businessName || '',
        email: normalizedEmail,
        status: 'Active',
        isGuest: Boolean(data.isGuest),
        myVendorId: user.uid
      });
      
      toast({ title: 'Registration Successful', description: `Your ${role} account is now active.` });
      return true;
    } catch (error: any) {
      const code = error?.code as string | undefined;
      let errorMsg = 'Could not initialize account. Please try again.';

      if (code === 'auth/email-already-in-use') {
        errorMsg = 'This email is already registered. Please sign in instead.';
      } else if (code === 'auth/invalid-email') {
        errorMsg = 'Please enter a valid email address.';
      } else if (code === 'auth/weak-password') {
        errorMsg = 'Password is too weak. Please use at least 6 characters.';
      } else if (code === 'auth/operation-not-allowed') {
        errorMsg = 'Email/password registration is currently unavailable.';
      } else if (error?.message) {
        errorMsg = error.message;
      }

      const isExpectedUserError =
        code === 'auth/email-already-in-use' ||
        code === 'auth/invalid-email' ||
        code === 'auth/weak-password';

      if (isExpectedUserError) {
        console.warn('Signup validation notice:', code);
      } else {
        console.error('Signup error:', error);
      }

      setAuthError({ code, message: errorMsg });
      toast({
        title: code === 'auth/email-already-in-use' ? 'Account Already Exists' : 'Registration Failed',
        description: errorMsg,
        variant: 'destructive'
      });
      return false;
    }
  }, [auth, db, toast]);

  const login = useCallback(async (email: string, password: string): Promise<boolean> => {
    setAuthError(null);
    const normalizedEmail = (email || '').trim().toLowerCase();
    try {
      const credential = await signInWithEmailAndPassword(auth, normalizedEmail, password);
      if (db && credential.user) {
        const docRef = doc(db, 'candidates', credential.user.uid);
        const docSnap = await getDoc(docRef);
        if (!docSnap.exists()) {
          const role = normalizedEmail === 'admin@jobconnect.pro' ? 'admin' : 'candidate';
          await setDoc(docRef, {
            uid: credential.user.uid,
            role,
            candidateId: 'JC-' + Math.random().toString(36).substr(2, 4).toUpperCase(),
            name: credential.user.displayName || normalizedEmail.split('@')[0],
            email: normalizedEmail,
            walletBalance: 0,
            totalEarnings: 0,
            trainingProgress: 0,
            kycStatus: 'Not Started',
            createdAt: new Date().toISOString()
          });
        }
      }
      toast({ title: 'Welcome Back!', description: 'Signed in successfully.' });
      return true;
    } catch (error: any) {
      const code = error?.code as string | undefined;
      const isDemoEmail = normalizedEmail === 'admin@jobconnect.pro' || normalizedEmail === 'candidate@jobconnect.pro';

      if ((code === 'auth/user-not-found' || code === 'auth/invalid-credential') && isDemoEmail && password === 'password123') {
        try {
          toast({ title: 'Initializing Demo Account...', description: 'Setting up testing environment in cloud.' });
          const created = await signup({
            email: normalizedEmail,
            password,
            ownerName: normalizedEmail.split('@')[0].toUpperCase(),
            businessName: normalizedEmail.includes('admin') ? 'JobForce Pro Admin' : '',
            phone: '9876543210',
            role: normalizedEmail.includes('admin') ? 'admin' : 'candidate'
          });
          if (created) return true;
        } catch (demoError) {
          console.error('Demo account initialization error:', demoError);
        }
      }

      let errorMsg = 'Invalid email or password. Please check your credentials and try again.';
      if (code === 'auth/too-many-requests') {
        errorMsg = 'Too many failed sign-in attempts. Please wait a moment and try again.';
      } else if (code === 'auth/invalid-email') {
        errorMsg = 'Please enter a valid email address.';
      }

      const isExpectedUserError =
        code === 'auth/invalid-credential' ||
        code === 'auth/wrong-password' ||
        code === 'auth/user-not-found' ||
        code === 'auth/invalid-email' ||
        code === 'auth/too-many-requests';

      if (isExpectedUserError) {
        console.warn('Login authentication notice:', code);
      } else {
        console.error('Login error:', error);
      }

      setAuthError({ code, message: errorMsg });
      toast({ title: 'Access Denied', description: errorMsg, variant: 'destructive' });
      return false;
    }
  }, [auth, db, toast, signup]);

  const continueAsGuest = useCallback(async (role: 'candidate' | 'admin' = 'candidate'): Promise<boolean> => {
    setAuthError(null);
    const isGuestAdmin = role === 'admin';
    const randomTag = Math.random().toString(36).substring(2, 7).toUpperCase();
    const guestEmail = `guest.${role}.${Date.now()}.${randomTag.toLowerCase()}@guest.jobconnect.pro`;
    const guestPassword = `Guest@${Date.now()}${randomTag}`;

    try {
      let firebaseUser = null;

      // For Guest Admin, try the demo admin credentials first so admin Firestore write rules work if available
      if (isGuestAdmin) {
        try {
          const demoCred = await signInWithEmailAndPassword(auth, 'admin@jobconnect.pro', 'password123');
          firebaseUser = demoCred.user;
        } catch {
          try {
            const newAdminCred = await createUserWithEmailAndPassword(auth, 'admin@jobconnect.pro', 'password123');
            firebaseUser = newAdminCred.user;
          } catch {
            // Fall through to creating a unique guest admin account
          }
        }
      }

      if (!firebaseUser) {
        const guestCred = await createUserWithEmailAndPassword(auth, guestEmail, guestPassword);
        firebaseUser = guestCred.user;
      }

      const displayName = isGuestAdmin ? 'Guest Admin' : `Guest User ${randomTag}`;
      try {
        await updateProfile(firebaseUser, { displayName });
      } catch (profileErr) {
        console.error('Guest profile displayName update error:', profileErr);
      }

      const guestProfile = {
        uid: firebaseUser.uid,
        role,
        candidateId: `GUEST-${randomTag}`,
        name: displayName,
        businessName: isGuestAdmin ? 'JobConnect Pro Demo Agency' : '',
        email: firebaseUser.email || guestEmail,
        phone: '9876543210',
        hometown: 'Mumbai, India',
        upiId: 'guest@upi',
        walletBalance: 1250,
        totalEarnings: 2500,
        trainingProgress: 100,
        kycStatus: 'Verified',
        isGuest: true,
        createdAt: new Date().toISOString()
      };

      if (db) {
        await setDoc(doc(db, 'candidates', firebaseUser.uid), guestProfile, { merge: true });
      }

      setCurrentUser({
        uid: firebaseUser.uid,
        id: firebaseUser.uid,
        role,
        ownerName: displayName,
        businessName: guestProfile.businessName,
        email: guestProfile.email,
        status: 'Active',
        isGuest: true,
        myVendorId: firebaseUser.uid
      });

      toast({
        title: isGuestAdmin ? 'Guest Admin Active' : 'Guest Account Active',
        description: `Exploring as ${displayName}. You can test all sections now.`
      });
      return true;
    } catch (error) {
      console.error('Guest account creation error, falling back to local guest mode:', error);
      // Fallback to local guest session so user is never blocked from checking the app
      const localGuest = {
        uid: `local-guest-${randomTag}`,
        id: `local-guest-${randomTag}`,
        role,
        ownerName: isGuestAdmin ? 'Guest Admin' : 'Guest User',
        businessName: isGuestAdmin ? 'JobConnect Pro Demo' : '',
        email: guestEmail,
        status: 'Active',
        isGuest: true,
        myVendorId: `local-guest-${randomTag}`
      };
      if (typeof window !== 'undefined') {
        sessionStorage.setItem(GUEST_SESSION_KEY, JSON.stringify(localGuest));
      }
      setCurrentUser(localGuest);
      toast({
        title: 'Guest Preview Ready',
        description: `Entered as ${localGuest.ownerName}.`
      });
      return true;
    }
  }, [auth, db, toast]);

  const resetPassword = useCallback(async (email: string): Promise<boolean> => {
    const normalizedEmail = (email || '').trim().toLowerCase();
    if (!normalizedEmail) {
      setAuthError({ code: 'auth/missing-email', message: 'Please enter your email address first to reset your password.' });
      return false;
    }
    setAuthError(null);
    try {
      await sendPasswordResetEmail(auth, normalizedEmail);
      toast({
        title: 'Reset Link Sent',
        description: `Password reset instructions have been sent to ${normalizedEmail}.`
      });
      return true;
    } catch (error: any) {
      const code = error?.code as string | undefined;
      if (code === 'auth/invalid-email' || code === 'auth/user-not-found') {
        console.warn('Password reset notice:', code);
      } else {
        console.error('Password reset error:', error);
      }
      const msg =
        code === 'auth/invalid-email'
          ? 'Please enter a valid email address.'
          : 'Could not send reset email. Please check the email address and try again.';
      setAuthError({ code, message: msg });
      toast({ title: 'Reset Failed', description: msg, variant: 'destructive' });
      return false;
    }
  }, [auth, toast]);

  const signInWithGoogle = useCallback(async (): Promise<boolean> => {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    setDomainError(null);
    setAuthError(null);

    try {
      const result = await signInWithPopup(auth, provider);
      
      if (db) {
          const docRef = doc(db, 'candidates', result.user.uid);
          const docSnap = await getDoc(docRef);
          if (!docSnap.exists()) {
              const role = result.user.email === 'admin@jobconnect.pro' ? 'admin' : 'candidate';
              await setDoc(docRef, {
                  uid: result.user.uid,
                  role: role,
                  name: result.user.displayName,
                  email: result.user.email,
                  candidateId: 'JC-G' + Math.random().toString(36).substr(2, 3).toUpperCase(),
                  kycStatus: 'Not Started',
                  walletBalance: 0,
                  trainingProgress: 0,
                  createdAt: new Date().toISOString()
              });
          }
      }

      toast({ title: 'Google Identity Verified', description: `Connected as ${result.user.displayName}` });
      return true;
    } catch (error: any) {
      const code = error?.code as string | undefined;
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        console.warn('Google sign-in popup dismissed by user:', code);
        return false;
      }
      if (code === 'auth/unauthorized-domain') {
        console.warn('Google sign-in unauthorized domain:', code);
        const currentDomain = typeof window !== 'undefined' ? window.location.hostname : 'this domain';
        setDomainError(currentDomain);
        toast({ title: "Domain Authorization Required", description: "Use email login or guest mode below.", variant: "destructive" });
      } else {
        console.error('Google sign-in error:', error);
        setAuthError({ code, message: 'Could not complete Google sign-in. Please try again.' });
        toast({ title: "Auth Protocol Error", description: "Could not authorize Google signal.", variant: "destructive" });
      }
      return false;
    }
  }, [auth, db, toast]);

  const logout = useCallback(async () => {
    try {
      if (typeof window !== 'undefined') {
        sessionStorage.removeItem(GUEST_SESSION_KEY);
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
      toast({ title: 'Node Disconnect Failed', variant: 'destructive' });
    }
  }, [auth, router, toast]);
  
  const updateCurrentUser = useCallback((updatedData: Partial<any>, showToast: boolean = true) => {
    if (!currentUser?.uid) return;
    
    if (updatedData.password && auth.currentUser) {
      updatePassword(auth.currentUser, updatedData.password).catch((error) => {
        console.error('Error updating password:', error);
        toast({ title: 'Password Update Failed', description: error.message || 'Could not update password.', variant: 'destructive' });
      });
    }

    const { password, ...rest } = updatedData;
    const finalUser = { ...currentUser, ...rest };
    setCurrentUser(finalUser);
    
    if (db && auth.currentUser) {
        setDoc(doc(db, 'candidates', currentUser.uid), { ...rest }, { merge: true }).catch((error) => {
          console.error('Error updating candidate profile:', error);
          toast({ title: 'Sync Error', description: 'Could not save user data.', variant: 'destructive' });
        });
    }
    
    if (showToast) toast({ title: 'Node Data Synchronized' });
  }, [currentUser, auth, db, toast]);

  return (
    <AuthContext.Provider value={{ currentUser, loading, login, signup, signInWithGoogle, continueAsGuest, resetPassword, logout, updateCurrentUser, domainError, authError, clearAuthError }}>
      {children}
    </AuthContext.Provider>
  );
}
