'use client';

import { useState, useEffect, Suspense, useRef, useMemo } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  CheckCircle2,
  ChevronRight,
  Upload,
  MapPin,
  User,
  Briefcase,
  ShieldCheck,
  Loader2,
  Zap,
  Camera,
  Smartphone,
  Bike,
  Landmark,
  Clock,
  PlayCircle,
  Play,
  BadgeCheck,
  X,
  CreditCard,
  QrCode,
  Sparkles,
  CheckSquare,
  Shield,
  UserCheck,
  IndianRupee,
  FileText,
  Building2,
  CalendarClock,
  AlertCircle,
  RefreshCw,
  Copy,
  Check,
  ArrowLeft
} from 'lucide-react';
import Image from 'next/image';
import { cn } from '@/lib/utils';
import { useFirestore, useUser, useStorage, useDoc, useCollection } from '@/firebase';
import { doc, setDoc, getDoc, addDoc, collection, query, where, getDocs, limit } from 'firebase/firestore';
import { uploadMediaFile } from '@/lib/upload-media';
import { useToast } from '@/hooks/use-toast';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';
import type { Job } from '@/lib/types';

const ACTIVE_APPLY_STORAGE_KEY = 'jobconnect-active-application';
const AUTO_APPROVAL_DELAY_MS = 30 * 60 * 1000; // 30 minutes automatic approval

const formSchema = z.object({
  fullName: z.string().optional(),
  fatherName: z.string().optional(),
  motherName: z.string().optional(),
  dob: z.string().optional(),
  gender: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().optional(),
  hometown: z.string().optional(),
  gps: z.string().optional(),
  address: z.string().optional(),
  landmark: z.string().optional(),
  city: z.string().optional(),
  district: z.string().optional(),
  state: z.string().optional(),
  pincode: z.string().optional(),
  highestQual: z.string().optional(),
  vehicleType: z.string().optional(),
  vehicleModel: z.string().optional(),
  vehicleReg: z.string().optional(),
  mobileBrand: z.string().optional(),
  mobileModel: z.string().optional(),
  mobileRam: z.string().optional(),
  // Step 3: Documents & Job Proof Details
  aadharNumber: z.string().optional(),
  panNumber: z.string().optional(),
  previousCompany: z.string().optional(),
  jobExperienceDuration: z.string().optional(),
  previousJobRole: z.string().optional(),
  extraSkills: z.string().optional(),
  trainingDeclaration: z.string().optional(),
});

type FormValues = z.infer<typeof formSchema>;

const STEPS = [
  { id: 1, name: 'IDENTITY', icon: User },
  { id: 2, name: 'JOB INFO', icon: Briefcase },
  { id: 3, name: 'DOCS & PROOF', icon: FileText },
  { id: 4, name: 'TRAINING FEE', icon: QrCode },
  { id: 5, name: 'TRAINING', icon: PlayCircle },
  { id: 6, name: 'VERIFIED', icon: CheckCircle2 },
];

const TRAINING_MODULES = [
  {
    id: 1,
    title: 'Module 01: Partner Code of Conduct & Field Safety',
    duration: '04:15',
    desc: 'Learn professional merchant greeting etiquette, digital ID verification protocols, and field safety guidelines.',
  },
  {
    id: 2,
    title: 'Module 02: Merchant KYC & Document Verification Standards',
    duration: '06:30',
    desc: 'Step-by-step guide to capturing clear Aadhaar, PAN, and shop storefront photos for zero-rejection approval.',
  },
  {
    id: 3,
    title: 'Module 03: Digital QR & POS Terminal Activation',
    duration: '05:45',
    desc: 'How to link merchant bank accounts, test ₹1 UPI settlement, and activate soundbox/QR kits.',
  },
  {
    id: 4,
    title: 'Module 04: Commission Payouts, Wallet & Referral Growth',
    duration: '03:50',
    desc: 'Understand instant ₹250 per verified vendor payouts, referral bonuses, and bank withdrawal cycles.',
  },
];

function ApplyFormContent() {
  const [currentStep, setCurrentStep] = useState(1);
  const [maxUnlockedStep, setMaxUnlockedStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [checkingApproval, setCheckingApproval] = useState(false);
  const [detectingLocation, setDetectingLocation] = useState(false);
  const [uploadingField, setUploadingField] = useState<string | null>(null);
  const [adminApproved, setAdminApproved] = useState(false);
  const [adminRejected, setAdminRejected] = useState(false);
  const [feePaid, setFeePaid] = useState(false);
  const [watchedVideos, setWatchedVideos] = useState<number[]>([]);
  const [activeVideoIdx, setActiveVideoIdx] = useState<number | null>(null);
  const [workerId, setWorkerId] = useState('SUP-2026-8841');
  const [referralId] = useState('REF-SUP884');
  const [paymentMethod, setPaymentMethod] = useState('upi_direct');
  const [paymentUtr, setPaymentUtr] = useState('');
  const [copiedUpiId, setCopiedUpiId] = useState(false);
  const [activeCandidateDocId, setActiveCandidateDocId] = useState<string | null>(null);
  const [activeApplicationId, setActiveApplicationId] = useState<string | null>(null);
  const [submittedAtMs, setSubmittedAtMs] = useState<number | null>(null);
  const [autoApproveRemainingMs, setAutoApproveRemainingMs] = useState<number | null>(null);

  const router = useRouter();
  const searchParams = useSearchParams();
  const jobId = searchParams.get('jobId') || 'general';

  const db = useFirestore();
  const storage = useStorage();
  const { user: authUser, loading: authLoading } = useUser();
  const { toast } = useToast();

  // Live Admin Payment Settings & Active Gateways
  const paymentConfigRef = useMemo(() => (db ? doc(db, 'site_settings', 'payment_config') : null), [db]);
  const { data: livePaymentConfig } = useDoc<any>(paymentConfigRef);

  const liveGatewaysRef = useMemo(() => (db ? collection(db, 'payment_gateways') : null), [db]);
  const { data: rawPaymentGateways } = useCollection<any>(liveGatewaysRef);

  const activeLiveGateways = useMemo(() => {
    const enabled = (rawPaymentGateways || []).filter((g: any) => Boolean(g.enabled));
    if (enabled.length > 0) return enabled;
    return [
      {
        id: 'upi_direct',
        name: 'UPI / QR',
        enabled: true,
        upiId: livePaymentConfig?.upiId || '',
        qrUrl: livePaymentConfig?.upiQrUrl || '',
        merchantId: livePaymentConfig?.upiMerchantName || 'JobConnect Pro AI',
        instructions: livePaymentConfig?.paymentInstructions || '',
      },
    ];
  }, [rawPaymentGateways, livePaymentConfig]);

  useEffect(() => {
    if (activeLiveGateways.length > 0 && !activeLiveGateways.some((g: any) => (g.id || g.name) === paymentMethod)) {
      setPaymentMethod(activeLiveGateways[0].id || activeLiveGateways[0].name);
    }
  }, [activeLiveGateways, paymentMethod]);

  const selectedLiveGateway = useMemo(
    () => activeLiveGateways.find((g: any) => (g.id || g.name) === paymentMethod) || activeLiveGateways[0] || null,
    [activeLiveGateways, paymentMethod]
  );

  const jobDocRef = useMemo(
    () => (db && jobId && jobId !== 'general' ? doc(db, 'jobs', jobId) : null),
    [db, jobId]
  );
  const { data: explicitJob } = useDoc<Job & { photoUrl?: string; trainingFee?: number }>(jobDocRef);
  const [fallbackPublishedJob, setFallbackPublishedJob] = useState<(Job & { photoUrl?: string; trainingFee?: number }) | null>(null);

  useEffect(() => {
    if (!db || (jobId && jobId !== 'general')) {
      setFallbackPublishedJob(null);
      return;
    }
    let active = true;
    getDocs(query(collection(db, 'jobs'), where('status', '==', 'Published'), limit(10)))
      .then((snap) => {
        if (!active || snap.empty) return;
        const sorted = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<Job, 'id'>) }))
          .sort((a, b) => Date.parse(String(b.createdAt || '')) - Date.parse(String(a.createdAt || '')));
        if (sorted[0]) {
          setFallbackPublishedJob(sorted[0] as Job & { photoUrl?: string; trainingFee?: number });
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [db, jobId]);

  const selectedJob = explicitJob || fallbackPublishedJob;

  const trainingFeeAmount = useMemo(() => {
    const jobFee = Number(selectedJob?.trainingFee);
    if (Number.isFinite(jobFee) && jobFee > 0) return jobFee;
    const globalFee = Number(livePaymentConfig?.defaultTrainingFee);
    if (Number.isFinite(globalFee) && globalFee > 0) return globalFee;
    return 1000;
  }, [selectedJob, livePaymentConfig]);

  // Restore pending application if the candidate returns while waiting for Admin Approval
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const savedRaw = localStorage.getItem(ACTIVE_APPLY_STORAGE_KEY);
      if (savedRaw) {
        const saved = JSON.parse(savedRaw);
        if (saved?.candidateDocId) {
          setActiveCandidateDocId(saved.candidateDocId);
          setActiveApplicationId(saved.applicationId || null);
          if (saved.workerId) setWorkerId(saved.workerId);
          if (typeof saved.submittedAtMs === 'number' && Number.isFinite(saved.submittedAtMs)) {
            setSubmittedAtMs(saved.submittedAtMs);
          }
          if (saved.step && saved.step >= 4) {
            setCurrentStep(saved.step);
            setMaxUnlockedStep(saved.step);
          }
        }
      }
    } catch {
      // Ignore malformed local storage
    }
  }, []);

  // Also bind to signed-in candidate doc if already submitted
  useEffect(() => {
    if (authUser?.uid && !activeCandidateDocId) {
      setActiveCandidateDocId(authUser.uid);
    }
  }, [authUser, activeCandidateDocId]);

  // Real-time Firestore listener for Admin Approval -> unlocks Training Fee Payment automatically!
  const candidateDocRef = useMemo(
    () => (db && activeCandidateDocId ? doc(db, 'candidates', activeCandidateDocId) : null),
    [db, activeCandidateDocId]
  );
  const { data: liveCandidate } = useDoc<any>(candidateDocRef);

  useEffect(() => {
    if (!liveCandidate) return;
    const appStatus = liveCandidate.applicationStatus;
    const kycStatus = liveCandidate.kycStatus;

    if (appStatus === 'Rejected' || kycStatus === 'Rejected') {
      setAdminRejected(true);
      setAdminApproved(false);
      return;
    }

    const isNowApproved =
      appStatus === 'Approved' ||
      appStatus === 'Verified' ||
      kycStatus === 'Approved' ||
      kycStatus === 'Verified';

    if (isNowApproved) {
      setAdminRejected(false);
      setAdminApproved(true);
    }

    if (liveCandidate.feePaid) {
      setFeePaid(true);
      setMaxUnlockedStep((prev) => Math.max(prev, 5));
    }

    if (!submittedAtMs) {
      const parsedTime = Date.parse(liveCandidate.submittedAt || liveCandidate.kycSubmittedAt || '');
      if (Number.isFinite(parsedTime)) {
        setSubmittedAtMs(parsedTime);
      }
    }
  }, [liveCandidate, submittedAtMs]);

  // Automatic approval after 30 minutes even if Admin does not manually approve
  useEffect(() => {
    if (currentStep !== 4 || adminApproved || adminRejected) {
      return;
    }

    const effectiveStart =
      submittedAtMs ||
      (liveCandidate?.submittedAt ? Date.parse(liveCandidate.submittedAt) : NaN);

    if (!Number.isFinite(effectiveStart)) {
      const now = Date.now();
      setSubmittedAtMs(now);
      return;
    }

    const checkAndTick = () => {
      const remaining = Math.max(0, effectiveStart + AUTO_APPROVAL_DELAY_MS - Date.now());
      setAutoApproveRemainingMs(remaining);

      if (remaining === 0) {
        setAdminRejected(false);
        setAdminApproved(true);
        if (db && activeCandidateDocId && authUser?.uid === activeCandidateDocId) {
          setDoc(
            doc(db, 'candidates', activeCandidateDocId),
            {
              applicationStatus: 'Approved',
              kycStatus: 'Approved',
              autoApproved: true,
              adminApprovedAt: new Date().toISOString(),
            },
            { merge: true }
          ).catch(() => {});
        }
        toast({
          title: '30 मिनट पूरे • ऑटो-अप्रूवल हो गया!',
          description: 'अब आप ट्रेनिंग फीस पेमेंट पूरा कर सकते हैं।',
        });
      }
    };

    checkAndTick();
    const interval = setInterval(checkAndTick, 1000);
    return () => clearInterval(interval);
  }, [currentStep, adminApproved, adminRejected, submittedAtMs, liveCandidate, db, activeCandidateDocId, authUser, toast]);

  // Auto-open User Dashboard once Step 6 (Verified) is reached
  useEffect(() => {
    if (currentStep !== 6) return;
    const timer = setTimeout(() => {
      router.push('/candidate/dashboard');
    }, 2500);
    return () => clearTimeout(timer);
  }, [currentStep, router]);

  const [kycUrls, setKycUrls] = useState<any>({
    photoUrl: '',
    aadharFrontUrl: '',
    aadharBackUrl: '',
    panUrl: '',
    schoolCert: '',
    jobProofUrl: '',
  });

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      fullName: '',
      fatherName: '',
      motherName: '',
      phone: '',
      email: '',
      dob: '',
      gender: '',
      hometown: '',
      gps: '',
      address: '',
      landmark: '',
      city: '',
      district: '',
      state: '',
      pincode: '',
      highestQual: 'Graduate (B.A / B.Com / B.Sc)',
      vehicleType: 'Motorcycle / Bike',
      vehicleModel: '',
      vehicleReg: '',
      mobileBrand: '',
      mobileModel: '',
      mobileRam: '8 GB',
      aadharNumber: '',
      panNumber: '',
      previousCompany: '',
      jobExperienceDuration: '',
      previousJobRole: '',
      extraSkills: '',
      trainingDeclaration: '',
    },
  });

  const handleDetectLocation = () => {
    if (typeof window === 'undefined' || !navigator.geolocation) {
      toast({
        title: 'Location Not Supported',
        description: 'कृपया अपना लोकेशन या एरिया मैन्युअली लिखें।',
        variant: 'destructive',
      });
      return;
    }
    setDetectingLocation(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = `${pos.coords.latitude.toFixed(6)}, ${pos.coords.longitude.toFixed(6)}`;
        form.setValue('gps', coords, { shouldDirty: true });
        setDetectingLocation(false);
        toast({
          title: 'Live Location Captured!',
          description: `GPS Coordinates saved: ${coords}`,
        });
      },
      () => {
        setDetectingLocation(false);
        toast({
          title: 'Location Permission Blocked',
          description: 'ब्राउज़र से लोकेशन परमिशन दें या अपना पूरा लोकेशन हाथ से लिखें।',
          variant: 'destructive',
        });
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>, fieldName: string) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingField(fieldName);
    try {
      const storageOwnerPath = authUser?.uid || 'applicant';
      const url = await uploadMediaFile(storage, `kyc/${storageOwnerPath}/${Date.now()}_${file.name}`, file, {
        maxDimension: 800,
        quality: 0.72,
      });
      setKycUrls((prev: any) => ({ ...prev, [fieldName]: url }));
      toast({ title: 'Document Uploaded', description: 'Document safely saved in Cloud Storage and ready for Admin approval.' });
    } catch (err) {
      console.error('Apply form document upload error:', err);
      toast({
        title: 'Upload Fault',
        description: err instanceof Error ? err.message : 'Could not process the selected document.',
        variant: 'destructive',
      });
    } finally {
      setUploadingField(null);
      e.target.value = '';
    }
  };

  const [validationError, setValidationError] = useState<string | null>(null);
  const [copiedAppId, setCopiedAppId] = useState(false);

  const validateCurrentStep = (step: number): string | null => {
    const v = form.getValues();
    if (step === 1) {
      if (!(v.fullName || '').trim() || (v.fullName || '').trim().length < 2) {
        return 'कृपया अपना पूरा नाम (Full Name) सही से दर्ज करें।';
      }
      if (!(v.fatherName || '').trim()) {
        return 'कृपया पिता का नाम (Father Name) दर्ज करें।';
      }
      const digits = (v.phone || '').replace(/\D/g, '');
      if (digits.length < 10) {
        return 'कृपया सही 10 अंकों का मोबाइल नंबर (Mobile Number) दर्ज करें।';
      }
      if (!(v.email || '').trim() || !(v.email || '').includes('@')) {
        return 'कृपया सही ईमेल पता (Valid Email Address) दर्ज करें।';
      }
      if (!(v.address || '').trim() || !(v.city || '').trim() || !(v.state || '').trim()) {
        return 'कृपया पूरा पता, शहर और राज्य (Address, City & State) दर्ज करें।';
      }
      const pinDigits = (v.pincode || '').replace(/\D/g, '');
      if (pinDigits.length !== 6) {
        return 'कृपया सही 6 अंकों का PIN Code दर्ज करें।';
      }
    }
    if (step === 3) {
      const aadharDigits = (v.aadharNumber || '').replace(/\D/g, '');
      if (aadharDigits.length !== 12) {
        return 'कृपया सही 12 अंकों का आधार कार्ड नंबर (Aadhaar Number) दर्ज करें।';
      }
      const panClean = (v.panNumber || '').trim().toUpperCase();
      if (!/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(panClean)) {
        return 'कृपया सही PAN Card नंबर दर्ज करें (उदाहरण: ABCDE1234F)।';
      }
      if (!kycUrls.aadharFrontUrl) {
        return 'कृपया आधार कार्ड फ्रंट (Aadhaar Front) अपलोड करें।';
      }
      if (!kycUrls.panUrl) {
        return 'कृपया पैन कार्ड (PAN Card) अपलोड करें।';
      }
    }
    return null;
  };

  const submitDocumentsToAdmin = async () => {
    setValidationError(null);
    if (!authUser?.uid) {
      toast({
        title: 'Login Required',
        description: 'कृपया जॉब अप्लाई करने के लिए पहले अपना अकाउंट बनाएं या लॉगिन करें।',
        variant: 'destructive',
      });
      router.push('/login');
      return;
    }

    const step1Err = validateCurrentStep(1);
    if (step1Err) {
      setValidationError(step1Err);
      setCurrentStep(1);
      toast({ title: 'Validation Error', description: step1Err, variant: 'destructive' });
      return;
    }
    const step3Err = validateCurrentStep(3);
    if (step3Err) {
      setValidationError(step3Err);
      toast({ title: 'Validation Error', description: step3Err, variant: 'destructive' });
      return;
    }

    setIsSubmitting(true);
    const values = form.getValues();
    const targetCandidateUid = authUser.uid;

    // Duplicate Application Prevention: check if this user already has an active application for this job
    if (db && !activeApplicationId) {
      try {
        const dupQuery = query(
          collection(db, 'applications'),
          where('candidateUid', '==', targetCandidateUid)
        );
        const dupSnap = await getDocs(dupQuery);
        const existing = dupSnap.docs.find((d) => {
          const data = d.data();
          return (
            String(data.jobId || '') === String(jobId || '') &&
            String(data.status || '') !== 'Rejected'
          );
        });
        if (existing) {
          const existingData = existing.data();
          const existingAppId = existing.id;
          const existingWorkerId = existingData.candidateId || workerId;
          setActiveApplicationId(existingAppId);
          setWorkerId(existingWorkerId);
          setActiveCandidateDocId(targetCandidateUid);
          if (existingData.status === 'Approved' || existingData.status === 'Verified') {
            setAdminApproved(true);
          }
          setCurrentStep(4);
          setMaxUnlockedStep(4);
          setIsSubmitting(false);
          toast({
            title: 'Duplicate Submission Prevented',
            description: `आप इस जॉब के लिए पहले ही आवेदन कर चुके हैं। Application ID: ${existingAppId}`,
          });
          return;
        }
      } catch (dupErr) {
        console.warn('Duplicate check skipped:', dupErr);
      }
    }

    const randomNum = Math.floor(1000 + Math.random() * 9000);
    const generatedWorkerId = `SUP-2026-${randomNum}`;
    const generatedAppId = activeApplicationId || `APP_${Date.now()}_${randomNum}`;
    const nowIso = new Date().toISOString();

    const cleanName = (values.fullName || '').trim() || 'Applicant';
    const cleanPan = (values.panNumber || '').trim().toUpperCase();
    const fullFormattedAddress = [
      values.address,
      values.landmark ? `Near ${values.landmark}` : '',
      values.city,
      values.district,
      values.state,
      values.pincode ? `PIN - ${values.pincode}` : '',
    ]
      .map((s) => (s || '').trim())
      .filter(Boolean)
      .join(', ');

    const applicationPayload = {
      id: generatedAppId,
      jobId,
      jobTitle: selectedJob?.title || 'Field Partner Position',
      candidateUid: targetCandidateUid,
      candidateId: generatedWorkerId,
      referralId,
      status: 'Pending',
      personalInfo: {
        ...values,
        fullName: cleanName,
        panNumber: cleanPan,
        fullFormattedAddress,
      },
      addressDetails: {
        address: (values.address || '').trim(),
        landmark: (values.landmark || '').trim(),
        city: (values.city || '').trim(),
        district: (values.district || '').trim(),
        state: (values.state || '').trim(),
        pincode: (values.pincode || '').trim(),
        hometown: (values.hometown || '').trim(),
        gps: (values.gps || '').trim(),
        fullFormattedAddress,
      },
      vehicleDetails: {
        vehicleType: values.vehicleType || '',
        vehicleModel: (values.vehicleModel || '').trim(),
        vehicleReg: (values.vehicleReg || '').trim().toUpperCase(),
      },
      mobileDetails: {
        mobileBrand: (values.mobileBrand || '').trim(),
        mobileModel: (values.mobileModel || '').trim(),
        mobileRam: values.mobileRam || '',
      },
      kycDocs: { ...kycUrls },
      jobProof: {
        previousCompany: (values.previousCompany || '').trim() || 'Not Provided',
        jobExperienceDuration: (values.jobExperienceDuration || '').trim() || 'Not Provided',
        previousJobRole: (values.previousJobRole || '').trim(),
        jobProofUrl: kycUrls.jobProofUrl || '',
      },
      trainingFeeAmount,
      submittedAt: nowIso,
    };

    const candidatePayload = {
      uid: targetCandidateUid,
      candidateId: generatedWorkerId,
      referralId,
      jobId,
      jobTitle: selectedJob?.title || 'Field Partner Position',
      applicationId: generatedAppId,
      name: cleanName,
      fatherName: (values.fatherName || '').trim(),
      motherName: (values.motherName || '').trim(),
      dob: (values.dob || '').trim(),
      gender: (values.gender || '').trim(),
      phone: (values.phone || '').trim(),
      email: (values.email || '').trim(),
      hometown: (values.hometown || '').trim(),
      address: (values.address || '').trim(),
      landmark: (values.landmark || '').trim(),
      city: (values.city || '').trim(),
      district: (values.district || '').trim(),
      state: (values.state || '').trim(),
      pincode: (values.pincode || '').trim(),
      gps: (values.gps || '').trim(),
      fullFormattedAddress,
      highestQual: values.highestQual || '',
      vehicleType: values.vehicleType || '',
      vehicleModel: (values.vehicleModel || '').trim(),
      vehicleReg: (values.vehicleReg || '').trim().toUpperCase(),
      mobileBrand: (values.mobileBrand || '').trim(),
      mobileModel: (values.mobileModel || '').trim(),
      mobileRam: values.mobileRam || '',
      extraSkills: (values.extraSkills || '').trim(),
      aadharNumber: (values.aadharNumber || '').trim(),
      panNumber: cleanPan,
      previousCompany: (values.previousCompany || '').trim() || 'Not Provided',
      jobExperienceDuration: (values.jobExperienceDuration || '').trim() || 'Not Provided',
      previousJobRole: (values.previousJobRole || '').trim(),
      selfieUrl: kycUrls.photoUrl || '',
      aadharFrontUrl: kycUrls.aadharFrontUrl || '',
      aadharBackUrl: kycUrls.aadharBackUrl || '',
      panUrl: kycUrls.panUrl || '',
      schoolCert: kycUrls.schoolCert || '',
      jobProofUrl: kycUrls.jobProofUrl || '',
      kycDocs: { ...kycUrls },
      jobProof: {
        previousCompany: (values.previousCompany || '').trim() || 'Not Provided',
        jobExperienceDuration: (values.jobExperienceDuration || '').trim() || 'Not Provided',
        previousJobRole: (values.previousJobRole || '').trim(),
        jobProofUrl: kycUrls.jobProofUrl || '',
      },
      applicationStatus: 'Pending',
      kycStatus: 'Pending',
      feePaid: false,
      trainingCompleted: false,
      kycSubmittedAt: nowIso,
      submittedAt: nowIso,
      updatedAt: nowIso,
    };

    try {
      if (db) {
        await setDoc(doc(db, 'applications', generatedAppId), applicationPayload);
        await setDoc(doc(db, 'candidates', targetCandidateUid), candidatePayload, { merge: true });
      }

      const submittedTimestamp = Date.now();
      setWorkerId(generatedWorkerId);
      setActiveCandidateDocId(targetCandidateUid);
      setActiveApplicationId(generatedAppId);
      setSubmittedAtMs(submittedTimestamp);
      setAutoApproveRemainingMs(AUTO_APPROVAL_DELAY_MS);
      setAdminApproved(false);
      setAdminRejected(false);

      if (typeof window !== 'undefined') {
        localStorage.setItem(
          ACTIVE_APPLY_STORAGE_KEY,
          JSON.stringify({
            applicationId: generatedAppId,
            candidateDocId: targetCandidateUid,
            workerId: generatedWorkerId,
            jobId,
            step: 4,
            submittedAtMs: submittedTimestamp,
          })
        );
      }

      setCurrentStep(4);
      setMaxUnlockedStep(4);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      toast({
        title: 'Documents Sent to Admin!',
        description: 'आपकी जानकारी और डॉक्यूमेंट एडमिन अप्रूवल के लिए भेज दिए गए हैं।',
      });
    } catch (err) {
      console.error('Document submission error:', err);
      errorEmitter.emit('permission-error', new FirestorePermissionError({ path: 'applications', operation: 'create' }));
      toast({
        title: 'Submission Failed',
        description: 'Could not send documents to Admin. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleNext = async () => {
    const errMsg = validateCurrentStep(currentStep);
    if (errMsg) {
      setValidationError(errMsg);
      toast({ title: 'कृपया सही जानकारी भरें', description: errMsg, variant: 'destructive' });
      return;
    }
    setValidationError(null);

    if (currentStep === 3) {
      await submitDocumentsToAdmin();
      return;
    }

    setCurrentStep((prev) => prev + 1);
    setMaxUnlockedStep((prev) => Math.max(prev, currentStep + 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const copyApplicationId = () => {
    const idToCopy = activeApplicationId || workerId;
    if (!idToCopy || typeof navigator === 'undefined') return;
    navigator.clipboard?.writeText(idToCopy).then(() => {
      setCopiedAppId(true);
      toast({ title: 'Application ID Copied', description: idToCopy });
      setTimeout(() => setCopiedAppId(false), 2000);
    });
  };

  const handleCheckApproval = async () => {
    // Auto-approve immediately if 30 minutes have elapsed since submission
    if (submittedAtMs && Date.now() - submittedAtMs >= AUTO_APPROVAL_DELAY_MS) {
      setAdminApproved(true);
      setAdminRejected(false);
      toast({
        title: 'ऑटो-अप्रूवल पूरा हुआ!',
        description: '30 मिनट पूरे हो गए हैं — अब आप ट्रेनिंग फीस पेमेंट पूरा कर सकते हैं।',
      });
      return;
    }

    if (!db || !activeCandidateDocId) return;
    setCheckingApproval(true);
    try {
      const snap = await getDoc(doc(db, 'candidates', activeCandidateDocId));
      const data = snap.data();
      const status = data?.applicationStatus || data?.kycStatus;
      const docSubmittedMs = Date.parse(data?.submittedAt || data?.kycSubmittedAt || '');
      const hasTimedOut = Number.isFinite(docSubmittedMs) && Date.now() - docSubmittedMs >= AUTO_APPROVAL_DELAY_MS;

      if (status === 'Approved' || status === 'Verified' || hasTimedOut) {
        setAdminApproved(true);
        setAdminRejected(false);
        toast({
          title: hasTimedOut ? 'ऑटो-अप्रूवल पूरा हुआ!' : 'Admin Approval मिल गया!',
          description: 'अब आप ट्रेनिंग फीस पेमेंट पूरा कर सकते हैं।',
        });
      } else if (status === 'Rejected') {
        setAdminRejected(true);
        setAdminApproved(false);
        toast({
          title: 'Application Rejected',
          description: 'एडमिन ने आपके डॉक्यूमेंट रिजेक्ट किए हैं। कृपया दोबारा अपलोड करें।',
          variant: 'destructive',
        });
      } else {
        toast({
          title: 'अभी एडमिन अप्रूवल पेंडिंग है',
          description: 'यदि एडमिन पहले अप्रूव न करें तो 30 मिनट बाद अपने आप अप्रूव होकर ट्रेनिंग फीस पेमेंट खुल जाएगा।',
        });
      }
    } catch (err) {
      console.error('Error checking admin approval status:', err);
      toast({ title: 'Status Check Failed', variant: 'destructive' });
    } finally {
      setCheckingApproval(false);
    }
  };

  const handlePayTrainingFee = async () => {
    const gwLabel = selectedLiveGateway?.name || paymentMethod || 'UPI';
    const hasLiveUpiOrLink = Boolean(
      selectedLiveGateway?.upiId ||
        selectedLiveGateway?.qrUrl ||
        selectedLiveGateway?.checkoutUrl ||
        livePaymentConfig?.upiId ||
        livePaymentConfig?.upiQrUrl
    );
    const cleanUtr = paymentUtr.trim();

    if (hasLiveUpiOrLink && !cleanUtr) {
      toast({
        title: 'UTR / Payment Reference डालें',
        description: 'कृपया पेमेंट करने के बाद अपना UTR या Transaction Reference ID दर्ज करें।',
        variant: 'destructive',
      });
      return;
    }

    setIsSubmitting(true);
    const nowIso = new Date().toISOString();
    const txnRef = cleanUtr || `TRN_${Date.now().toString(36).toUpperCase()}`;

    try {
      if (db && authUser) {
        if (activeCandidateDocId && authUser.uid === activeCandidateDocId) {
          await setDoc(
            doc(db, 'candidates', activeCandidateDocId),
            {
              feePaid: true,
              trainingFeeAmount,
              paymentMethod: gwLabel,
              paymentTransactionId: txnRef,
              feePaidAt: nowIso,
            },
            { merge: true }
          );
        }

        // Write live financial transaction record visible immediately in Admin > Payments
        await addDoc(collection(db, 'transactions'), {
          userId: authUser.uid,
          userName: form.getValues('fullName') || authUser.displayName || authUser.email || 'Applicant',
          type: 'training_fee',
          title: `Training Fee • ${selectedJob?.title || 'Job Onboarding'}`,
          amount: trainingFeeAmount,
          gateway: gwLabel,
          utrNumber: txnRef,
          transactionId: txnRef,
          jobId,
          status: 'Success',
          createdAt: nowIso,
        });
      }

      if (typeof window !== 'undefined') {
        localStorage.setItem(
          ACTIVE_APPLY_STORAGE_KEY,
          JSON.stringify({
            applicationId: activeApplicationId,
            candidateDocId: activeCandidateDocId,
            workerId,
            jobId,
            step: 5,
          })
        );
      }

      setFeePaid(true);
      setCurrentStep(5);
      setMaxUnlockedStep(5);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      toast({
        title: 'ट्रेनिंग फीस पेमेंट सफल!',
        description: 'पेमेंट लाइव सेव हो गया है — अब सभी ट्रेनिंग मॉड्यूल खुल गए हैं।',
      });
    } catch (err) {
      console.error('Training fee payment update error:', err);
      toast({ title: 'Payment Sync Error', description: 'Please try again.', variant: 'destructive' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVideoWatch = (id: number) => {
    if (watchedVideos.includes(id)) return;
    setWatchedVideos((prev) => [...prev, id]);
    setActiveVideoIdx(null);
    toast({ title: `Module ${id} Verified!`, description: 'Training progress recorded.' });
  };

  const finalizeEnrollment = async () => {
    if (watchedVideos.length < 4) {
      toast({ title: 'Training Incomplete', description: 'कृपया सभी 4 ट्रेनिंग मॉड्यूल पूरे देखें।', variant: 'destructive' });
      return;
    }
    const declarationText = (form.getValues('trainingDeclaration') || '').trim();
    if (!declarationText) {
      toast({
        title: 'Declaration Required',
        description: 'कृपया शॉर्ट में कुछ भी लिखें (जैसे: Done, OK, Complete या पूरा हो गया)।',
        variant: 'destructive',
      });
      return;
    }

    setIsSubmitting(true);
    const finalUid = authUser?.uid || activeCandidateDocId || `CAND_${workerId}`;
    const nowIso = new Date().toISOString();

    try {
      if (db && (!authUser || authUser.uid === finalUid)) {
        await setDoc(
          doc(db, 'candidates', finalUid),
          {
            uid: finalUid,
            jobId,
            candidateId: workerId,
            referralId,
            status: 'CandidateAccepted',
            applicationStatus: 'Verified',
            kycStatus: 'Verified',
            trainingCompleted: true,
            trainingProgress: 100,
            trainingDeclaration: declarationText,
            feePaid: true,
            walletBalance: 250,
            totalEarnings: 250,
            verifiedAt: nowIso,
            updatedAt: nowIso,
          },
          { merge: true }
        );
      }

      if (typeof window !== 'undefined') {
        localStorage.removeItem(ACTIVE_APPLY_STORAGE_KEY);
      }

      setCurrentStep(6);
      setMaxUnlockedStep(6);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      toast({
        title: 'ट्रेनिंग कंप्लीट & वेरिफाइड!',
        description: 'आपका यूजर डैशबोर्ड अब खुल रहा है...',
      });
    } catch (err) {
      console.error('Enrollment finalization error:', err);
      // Still let verified user proceed to Step 6 & Dashboard cleanly if guest update is blocked by rules
      if (!authUser) {
        if (typeof window !== 'undefined') {
          localStorage.removeItem(ACTIVE_APPLY_STORAGE_KEY);
        }
        setCurrentStep(6);
        setMaxUnlockedStep(6);
      } else {
        errorEmitter.emit('permission-error', new FirestorePermissionError({ path: 'candidates', operation: 'write' }));
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetActiveApplication = () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem(ACTIVE_APPLY_STORAGE_KEY);
    }
    setActiveApplicationId(null);
    setSubmittedAtMs(null);
    setAutoApproveRemainingMs(null);
    setAdminApproved(false);
    setAdminRejected(false);
    setFeePaid(false);
    setCurrentStep(3);
  };

  const quickDemoAutoFill = () => {
    form.reset({
      ...form.getValues(),
      fullName: 'Rajesh Kumar Verma',
      fatherName: 'Suresh Prasad Verma',
      motherName: 'Sunita Devi Verma',
      dob: '1997-08-14',
      gender: 'Male',
      phone: '+91 98204 77190',
      email: 'rajesh.verma@jobconnect.in',
      hometown: 'Patna, Bihar',
      address: 'Flat 302, Sai Krupa Residency, Andheri East',
      landmark: 'Near Metro Station Gate 2',
      city: 'Mumbai',
      district: 'Mumbai Suburban',
      state: 'Maharashtra',
      pincode: '400093',
      gps: '19.113645, 72.869734 (Andheri East, Mumbai)',
      vehicleModel: 'Hero Splendor Plus',
      vehicleReg: 'MH 02 DZ 8492',
      mobileBrand: 'Samsung',
      mobileModel: 'Galaxy M34 5G',
      mobileRam: '8 GB',
      extraSkills: 'Field Sales, Merchant QR Setup, Hindi & English Communication',
      aadharNumber: '4582 9103 7741',
      panNumber: 'ABCDE1234F',
      previousCompany: 'Flipkart Logistics Pvt Ltd',
      jobExperienceDuration: '1 Year 6 Months (540 Days)',
      previousJobRole: 'Field Sales & Merchant Onboarding Executive',
    });
    setKycUrls({
      photoUrl: 'https://picsum.photos/seed/p1/200/200',
      aadharFrontUrl: 'https://picsum.photos/seed/a1/600/400',
      aadharBackUrl: 'https://picsum.photos/seed/a2/600/400',
      panUrl: 'https://picsum.photos/seed/pa1/600/400',
      schoolCert: 'https://picsum.photos/seed/s1/600/400',
      jobProofUrl: 'https://picsum.photos/seed/jp1/600/400',
    });
    toast({ title: 'Demo Data Filled', description: 'Ready to submit for Admin approval.' });
  };

  const getStepMeta = (step: number) => {
    const metas: Record<number, any> = {
      1: { title: 'IDENTITY MATRIX', subtitle: 'STAGE 01 • PERSONAL PROFILE', icon: UserCheck },
      2: { title: 'JOB & HARDWARE SPECS', subtitle: 'STAGE 02 • VEHICLE & MOBILE', icon: Briefcase },
      3: { title: 'DOCUMENTS & JOB PROOF', subtitle: 'STAGE 03 • AADHAAR, PAN, CERTIFICATE & EXPERIENCE', icon: Shield },
      4: {
        title: adminApproved ? 'ट्रेनिंग फीस पेमेंट' : 'एडमिन अप्रूवल पेंडिंग',
        subtitle: adminApproved
          ? 'STAGE 04 • TRAINING FEE PAYMENT'
          : 'STAGE 04 • DOCUMENTS SENT TO ADMIN FOR APPROVAL',
        icon: adminApproved ? QrCode : Clock,
      },
      5: { title: 'MANDATORY VIDEO TRAINING', subtitle: 'STAGE 05 • COMPLETE ALL 4 MODULES', icon: PlayCircle },
      6: { title: 'VERIFICATION COMPLETE', subtitle: 'STAGE 06 • OPENING USER DASHBOARD', icon: BadgeCheck },
    };
    return metas[step] || metas[1];
  };

  const meta = getStepMeta(currentStep);

  if (authLoading) {
    return (
      <div className="min-h-[100dvh] w-full bg-gradient-to-br from-sky-50 via-white to-indigo-50 text-slate-900 flex flex-col items-center justify-center gap-4">
        <div className="w-16 h-16 rounded-3xl bg-gradient-to-br from-sky-500 to-indigo-600 flex items-center justify-center shadow-xl border-2 border-white">
          <Loader2 className="h-8 w-8 animate-spin text-white" />
        </div>
        <p className="text-xs font-black uppercase tracking-widest text-sky-800">Loading Full-Screen Application...</p>
      </div>
    );
  }

  if (!authUser) {
    return (
      <div className="min-h-[100dvh] w-full bg-gradient-to-br from-sky-50 via-white to-indigo-50 text-slate-900 flex items-center justify-center p-6">
        <div className="w-full max-w-lg rounded-[36px] box-3d-sky p-8 sm:p-10 text-center space-y-6">
          <div className="h-16 w-16 rounded-2xl bg-gradient-to-br from-sky-500 to-indigo-600 border-2 border-white text-white flex items-center justify-center mx-auto shadow-lg">
            <ShieldCheck className="h-8 w-8" />
          </div>
          <div className="space-y-2">
            <h1 className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-slate-950">अकाउंट लॉगिन ज़रूरी है</h1>
            <p className="text-sm sm:text-base font-bold text-slate-700 leading-relaxed">
              जॉब अप्लाई करने और अपना डैशबोर्ड ओपन करने के लिए पहले नया अकाउंट बनाएं (Sign Up) या लॉगिन (Login) करें।
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            <Link
              href="/signup"
              className="w-full h-13 rounded-2xl btn-3d-primary text-white font-black uppercase text-xs tracking-wider flex items-center justify-center transition"
            >
              नया अकाउंट बनाएं (Sign Up)
            </Link>
            <Link
              href="/login"
              className="w-full h-13 rounded-2xl bg-white hover:bg-sky-50 border-2 border-sky-300 text-sky-900 font-black uppercase text-xs tracking-wider flex items-center justify-center transition shadow-sm"
            >
              लॉगिन करें (Sign In)
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[100dvh] w-full overflow-x-hidden bg-gradient-to-br from-sky-50 via-white to-indigo-50 text-slate-900 flex flex-col font-sans antialiased">
      {/* Full-Screen Bright Light 3D Top Bar */}
      <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b-2 border-sky-200 px-4 sm:px-8 py-3.5 shadow-md">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              href="/apply"
              className="w-10 h-10 rounded-xl bg-sky-100 hover:bg-sky-200 border-2 border-sky-200 flex items-center justify-center text-sky-800 shrink-0 transition"
              aria-label="Back to Jobs"
            >
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-sky-500 via-blue-600 to-indigo-600 flex items-center justify-center text-white shadow-md border-2 border-white shrink-0">
              <Zap className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-sm sm:text-base font-black tracking-wide uppercase text-slate-950 truncate">
                FULL-SCREEN JOB APPLICATION <span className="text-sky-600 hidden sm:inline">• JOBCONNECT PRO AI</span>
              </div>
              <div className="text-[11px] font-bold tracking-wider uppercase text-slate-600 truncate">
                Step {currentStep} of 6 • User, Agent &amp; Vendor Recruitment Portal
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Link
              href="/candidate/dashboard"
              className="hidden sm:inline-flex h-10 px-4 rounded-xl bg-indigo-50 hover:bg-indigo-100 border-2 border-indigo-200 text-indigo-800 text-xs font-black uppercase items-center gap-1.5"
            >
              My Dashboard
            </Link>
            <button
              type="button"
              onClick={quickDemoAutoFill}
              className="btn-3d-emerald px-3.5 sm:px-4 py-2 rounded-xl text-white text-[11px] sm:text-xs font-black transition flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Auto Fill</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-7xl mx-auto px-3 sm:px-6 lg:px-10 py-6 sm:py-8 flex flex-col gap-6">
        {/* Selected Job Banner in Vibrant Light 3D */}
        {selectedJob && (
          <div className="w-full box-3d-sky rounded-[28px] overflow-hidden">
            <div className="grid grid-cols-1 md:grid-cols-12 items-center">
              <div className="md:col-span-4 relative h-48 md:h-full min-h-[190px] bg-white">
                {selectedJob.posterUrl || selectedJob.photoUrl || selectedJob.bannerUrl ? (
                  <img
                    src={selectedJob.posterUrl || selectedJob.photoUrl || selectedJob.bannerUrl}
                    alt={selectedJob.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="h-full w-full bg-gradient-to-br from-sky-200 via-indigo-100 to-emerald-100 flex flex-col items-center justify-center p-6 text-center gap-2">
                    <Briefcase className="h-12 w-12 text-sky-700" />
                    <span className="text-xs font-black uppercase tracking-wider text-sky-900">
                      Official Job Poster
                    </span>
                  </div>
                )}
              </div>
              <div className="md:col-span-8 p-5 sm:p-7 space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge className="bg-emerald-600 text-white border-2 border-white text-[10px] font-black uppercase tracking-widest shadow-sm">
                    Applying Now
                  </Badge>
                  <Badge className="bg-white text-indigo-700 border-2 border-indigo-200 text-[10px] font-black uppercase tracking-widest">
                    {selectedJob.companyName}
                  </Badge>
                </div>
                <h2 className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-slate-950 leading-tight">
                  {selectedJob.title}
                </h2>
                <div className="flex flex-wrap gap-3 pt-1">
                  <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white border-2 border-emerald-200 text-xs sm:text-sm font-black text-emerald-700">
                    <IndianRupee className="h-4 w-4 shrink-0" />
                    ₹{Number(selectedJob.salaryMin || 0).toLocaleString()} – ₹{Number(selectedJob.salaryMax || 0).toLocaleString()} / {selectedJob.salaryPeriod || 'Monthly'}
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white border-2 border-sky-200 text-xs sm:text-sm font-black text-sky-800">
                    <MapPin className="h-4 w-4 shrink-0" />
                    {selectedJob.location}
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white border-2 border-violet-200 text-xs sm:text-sm font-black text-violet-800">
                    <Briefcase className="h-4 w-4 shrink-0" />
                    {selectedJob.jobType}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Full-Screen 3D Multi-Step Form Shell */}
        <div className="w-full box-3d-global rounded-[32px] overflow-hidden">
          {/* Bright Stepper Header */}
          <div className="bg-gradient-to-r from-sky-50 via-white to-indigo-50 border-b-2 border-sky-200 px-4 sm:px-8 pt-6 pb-6">
            <div className="flex items-center justify-center gap-2.5 mb-5">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-sky-500 to-indigo-600 flex items-center justify-center text-white shadow-md">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <h1 className="font-black text-lg sm:text-2xl tracking-tight uppercase text-slate-950 text-center">
                JOB APPLICATION &amp; VERIFICATION FORM
              </h1>
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-6 gap-3 max-w-5xl mx-auto">
              {STEPS.map((s) => {
                const Icon = s.icon;
                const isDone =
                  currentStep > s.id ||
                  (s.id === 4 && feePaid) ||
                  (s.id === 5 && watchedVideos.length === 4);
                const isActive = currentStep === s.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => s.id <= maxUnlockedStep && setCurrentStep(s.id)}
                    className="flex flex-col items-center gap-1.5 group cursor-pointer"
                  >
                    <div
                      className={cn(
                        'w-11 h-11 sm:w-12 sm:h-12 rounded-2xl flex items-center justify-center border-2 transition',
                        isDone
                          ? 'orb-3d-done border-emerald-200 text-white'
                          : isActive
                          ? 'orb-3d-active border-sky-200 text-white'
                          : 'orb-3d-idle'
                      )}
                    >
                      {isDone ? <CheckCircle2 className="w-5 h-5 text-white" /> : <Icon className="w-5 h-5" />}
                    </div>
                    <span
                      className={cn(
                        'text-[10px] sm:text-xs font-black tracking-wide uppercase text-center',
                        isDone ? 'text-emerald-700' : isActive ? 'text-sky-700' : 'text-slate-500'
                      )}
                    >
                      {s.name}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="max-w-5xl mx-auto mt-5 h-2.5 bg-sky-100 rounded-full overflow-hidden border border-sky-200">
              <div
                className="h-full bg-gradient-to-r from-sky-500 via-indigo-500 to-emerald-500 transition-all duration-500 rounded-full"
                style={{ width: `${(currentStep / 6) * 100}%` }}
              />
            </div>
          </div>

          <div className="p-4 sm:p-8 lg:p-10 bg-white">
            {/* Step Banner */}
            <div className="matrix-banner-3d px-6 py-6 rounded-[24px] text-center text-white mb-6">
              <div className="w-12 h-12 mx-auto mb-2.5 rounded-2xl bg-white/20 backdrop-blur-sm border-2 border-white/50 flex items-center justify-center text-white shadow-lg">
                <meta.icon className="w-6 h-6" />
              </div>
              <h2 className="font-black text-xl sm:text-3xl uppercase tracking-wide">
                {meta.title}
              </h2>
              <p className="text-xs font-bold tracking-[0.2em] uppercase text-sky-100 mt-1">
                {meta.subtitle}
              </p>
            </div>

            {/* Clear Validation Error Banner */}
            {validationError && (
              <div className="mb-6 p-4 sm:p-5 rounded-2xl bg-rose-50 border-2 border-rose-300 text-rose-900 flex items-start gap-3 shadow-sm">
                <AlertCircle className="w-6 h-6 text-rose-600 shrink-0 mt-0.5" />
                <div className="flex-1">
                  <p className="text-xs font-black uppercase tracking-wider text-rose-700">Validation Error • कृपया सुधार करें</p>
                  <p className="text-sm sm:text-base font-bold mt-0.5">{validationError}</p>
                </div>
                <button type="button" onClick={() => setValidationError(null)} className="text-rose-600 hover:text-rose-800 p-1">
                  <X className="w-5 h-5" />
                </button>
              </div>
            )}

            <div className="w-full">
              {/* STEP 1: IDENTITY */}
              {currentStep === 1 && (
                <div className="space-y-8 animate-in slide-in-from-right-4 duration-300">
                  <div className="flex flex-col sm:flex-row items-center gap-5 bg-gradient-to-r from-sky-50 via-blue-50 to-indigo-50 p-5 sm:p-6 rounded-[24px] border-2 border-sky-200 shadow-sm">
                    <div className="relative w-24 h-24 rounded-3xl bg-white border-4 border-sky-300 flex items-center justify-center overflow-hidden shrink-0 shadow-md">
                      {kycUrls.photoUrl ? (
                        <Image src={kycUrls.photoUrl} alt="Preview" fill className="object-cover" unoptimized />
                      ) : (
                        <Camera className="w-9 h-9 text-sky-500" />
                      )}
                    </div>
                    <div className="text-center sm:text-left flex-1">
                      <div className="text-base sm:text-lg font-black text-slate-950">
                        Live Passport Photograph (पासपोर्ट फोटो) <span className="text-rose-600">*</span>
                      </div>
                      <p className="text-xs sm:text-sm font-bold text-slate-600 mt-1">
                        अपनी साफ पासपोर्ट साइज फोटो अपलोड करें (ID कार्ड और प्रोफाइल के लिए)
                      </p>
                      <div className="mt-3 flex justify-center sm:justify-start gap-2.5">
                        <input
                          type="file"
                          id="photo-up"
                          className="hidden"
                          accept="image/*"
                          onChange={(e) => handlePhotoUpload(e, 'photoUrl')}
                        />
                        <button
                          type="button"
                          disabled={uploadingField === 'photoUrl'}
                          onClick={() => document.getElementById('photo-up')?.click()}
                          className="btn-3d-primary px-5 py-2.5 rounded-xl text-white text-xs sm:text-sm font-black flex items-center gap-2"
                        >
                          {uploadingField === 'photoUrl' ? (
                            <>
                              <Loader2 className="w-4 h-4 animate-spin" />
                              <span>Uploading...</span>
                            </>
                          ) : (
                            <>
                              <Upload className="w-4 h-4" />
                              <span>{kycUrls.photoUrl ? 'Change Photo' : 'Upload Photo'}</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                    <FormInput label="Full Name (पूरा नाम) *" name="fullName" placeholder="e.g. Rajesh Verma" form={form} />
                    <FormInput label="Father's Name (पिता का नाम) *" name="fatherName" placeholder="e.g. Suresh Verma" form={form} />
                    <FormInput label="Mother's Name (माता का नाम)" name="motherName" placeholder="e.g. Sunita Devi" form={form} />
                    <FormInput label="Date of Birth (जन्म तिथि)" name="dob" type="date" placeholder="YYYY-MM-DD" form={form} />
                    <FormSelect label="Gender (लिंग)" name="gender" options={['Male', 'Female', 'Other']} form={form} />
                    <FormInput label="Mobile Number (मोबाइल नंबर) *" name="phone" placeholder="+91 98xxx xxxxx" form={form} />
                    <FormInput label="Email Address (ईमेल पता) *" name="email" placeholder="name@domain.com" form={form} />
                    <div className="space-y-1.5">
                      <Label className="text-xs font-black uppercase tracking-wider text-slate-800 ml-1">
                        Highest Qualification (शिक्षा)
                      </Label>
                      <Select value={form.watch('highestQual')} onValueChange={(v) => form.setValue('highestQual', v)}>
                        <SelectTrigger className="input-3d-light h-14 text-base font-extrabold text-slate-900 rounded-2xl">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="bg-white text-slate-900 font-bold border-2 border-sky-200 rounded-2xl shadow-xl">
                          <SelectItem value="10th Pass" className="font-bold">10th Pass</SelectItem>
                          <SelectItem value="12th Pass" className="font-bold">12th Pass</SelectItem>
                          <SelectItem value="Graduate (B.A / B.Com / B.Sc)" className="font-bold">Graduate</SelectItem>
                          <SelectItem value="Post Graduate" className="font-bold">Post Graduate</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  {/* COMPLETE ADDRESS & LOCATION BLOCK */}
                  <div className="bg-gradient-to-br from-indigo-50/80 via-white to-sky-50/80 p-5 sm:p-7 rounded-[24px] border-2 border-indigo-200 space-y-5 shadow-sm">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2 text-sm font-black text-indigo-800 uppercase tracking-wider">
                        <MapPin className="w-5 h-5 text-indigo-600" />
                        <span>पूरा पता और लोकेशन (Complete Address &amp; Location) *</span>
                      </div>
                      <button
                        type="button"
                        onClick={handleDetectLocation}
                        disabled={detectingLocation}
                        className="btn-3d-emerald px-4 py-2 rounded-xl text-white text-xs font-black uppercase tracking-wider flex items-center gap-2 cursor-pointer"
                      >
                        {detectingLocation ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <MapPin className="w-4 h-4" />
                        )}
                        <span>{detectingLocation ? 'Detecting...' : 'Detect Live GPS'}</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                      <FormInput
                        label="Hometown / Where From (कहां से हैं) *"
                        name="hometown"
                        placeholder="e.g. Patna, Bihar"
                        form={form}
                      />
                      <FormInput
                        label="Live Location / GPS (करंट लोकेशन)"
                        name="gps"
                        placeholder="Area name or click Detect Live GPS"
                        form={form}
                      />
                    </div>

                    <FormInput
                      label="House No. / Street / Mohalla (मकान नंबर / गली / पूरा पता) *"
                      name="address"
                      placeholder="House No, Building, Street, Mohalla / Colony"
                      form={form}
                    />

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                      <FormInput label="Nearby Landmark (नजदीकी लैंडमार्क)" name="landmark" placeholder="Near School / Chowk" form={form} />
                      <FormInput label="Village / City / Town (गांव / शहर) *" name="city" placeholder="City or Village Name" form={form} />
                      <FormInput label="District (जिला) *" name="district" placeholder="District Name" form={form} />
                      <FormInput label="State (राज्य) *" name="state" placeholder="e.g. Bihar, Maharashtra, UP" form={form} />
                      <FormInput label="PIN Code (6-Digit पिन कोड) *" name="pincode" placeholder="e.g. 800001" form={form} />
                    </div>
                  </div>

                  <div className="flex justify-end pt-2">
                    <button
                      type="button"
                      onClick={handleNext}
                      className="btn-3d-primary px-10 py-4 rounded-2xl text-white text-sm font-black uppercase tracking-widest flex items-center gap-2"
                    >
                      <span>Continue to Job Info</span> <ChevronRight className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              )}

              {/* STEP 2: JOB & HARDWARE INFO */}
              {currentStep === 2 && (
                <div className="space-y-6 animate-in slide-in-from-right-4 duration-300">
                  <div className="bg-sky-50/80 p-6 rounded-[24px] border-2 border-sky-200 space-y-5">
                    <div className="flex items-center gap-2 text-sm font-black text-sky-800 uppercase tracking-wider">
                      <Bike className="w-5 h-5 text-sky-600" /> <span>Vehicle Details (गाड़ी की जानकारी) *</span>
                    </div>
                    <div className="grid sm:grid-cols-3 gap-4">
                      <FormSelect
                        label="Vehicle Type (गाड़ी का प्रकार)"
                        name="vehicleType"
                        options={['Motorcycle / Bike', 'Scooter / Activa', 'Electric', 'Car', 'Auto / Tempo', 'Cycle', 'No Vehicle']}
                        form={form}
                      />
                      <FormInput label="Vehicle Model (मॉडल)" name="vehicleModel" placeholder="e.g. Hero Splendor" form={form} />
                      <FormInput label="Reg Number (गाड़ी नंबर)" name="vehicleReg" placeholder="MH 01 XX 0000" form={form} />
                    </div>
                  </div>

                  <div className="bg-emerald-50/80 p-6 rounded-[24px] border-2 border-emerald-200 space-y-5">
                    <div className="flex items-center gap-2 text-sm font-black text-emerald-800 uppercase tracking-wider">
                      <Smartphone className="w-5 h-5 text-emerald-600" /> <span>Mobile Device (मोबाइल जानकारी) *</span>
                    </div>
                    <div className="grid sm:grid-cols-3 gap-4">
                      <FormInput label="Mobile Brand" name="mobileBrand" placeholder="e.g. Samsung" form={form} />
                      <FormInput label="Model Name" name="mobileModel" placeholder="e.g. Galaxy M34" form={form} />
                      <FormSelect label="RAM" name="mobileRam" options={['4 GB', '6 GB', '8 GB', '12 GB']} form={form} />
                    </div>
                  </div>

                  <div className="bg-violet-50/80 p-6 rounded-[24px] border-2 border-violet-200 space-y-3">
                    <FormInput
                      label="Extra Skills / Additional Details (अन्य जानकारी / हुनर)"
                      name="extraSkills"
                      placeholder="e.g. Field Sales, Delivery, Computer Knowledge, Languages..."
                      form={form}
                    />
                  </div>

                  <div className="flex flex-col-reverse sm:flex-row justify-between gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => setCurrentStep(1)}
                      className="px-7 py-3.5 rounded-2xl bg-slate-100 hover:bg-slate-200 border-2 border-slate-300 text-slate-900 text-xs font-black uppercase tracking-wider"
                    >
                      ← Back
                    </button>
                    <button
                      type="button"
                      onClick={handleNext}
                      className="btn-3d-primary px-10 py-4 rounded-2xl text-white text-sm font-black uppercase tracking-wider flex items-center justify-center gap-2"
                    >
                      <span>Continue to KYC &amp; Documents</span> <ChevronRight className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              )}

              {/* STEP 3: FULL DOCUMENTS & JOB PROOF */}
              {currentStep === 3 && (
                <div className="space-y-6 animate-in slide-in-from-right-4 duration-300">
                  <div className="bg-sky-50/80 p-6 sm:p-7 rounded-[24px] border-2 border-sky-200 space-y-5">
                    <div className="text-sm font-black uppercase tracking-wider text-sky-900 flex items-center gap-2">
                      <FileText className="w-5 h-5 text-sky-600" />
                      <span>KYC &amp; Document Upload (आधार, पैन और सर्टिफिकेट) *</span>
                    </div>
                    <div className="grid sm:grid-cols-2 gap-5">
                      <FormInput label="आधार कार्ड नंबर (12-Digit Aadhaar) *" name="aadharNumber" placeholder="XXXX XXXX XXXX" form={form} />
                      <FormInput label="पैन कार्ड नंबर (PAN Number) *" name="panNumber" placeholder="ABCDE1234F" form={form} />
                    </div>
                    <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2">
                      <DocUp
                        label="आधार कार्ड फ्रंट (Aadhaar Front) *"
                        field="aadharFrontUrl"
                        url={kycUrls.aadharFrontUrl}
                        uploading={uploadingField === 'aadharFrontUrl'}
                        onUp={handlePhotoUpload}
                      />
                      <DocUp
                        label="आधार कार्ड बैक (Aadhaar Back)"
                        field="aadharBackUrl"
                        url={kycUrls.aadharBackUrl}
                        uploading={uploadingField === 'aadharBackUrl'}
                        onUp={handlePhotoUpload}
                      />
                      <DocUp
                        label="पैन कार्ड (PAN Card) *"
                        field="panUrl"
                        url={kycUrls.panUrl}
                        uploading={uploadingField === 'panUrl'}
                        onUp={handlePhotoUpload}
                      />
                      <DocUp
                        label="शिक्षा / स्किल सर्टिफिकेट (Cert)"
                        field="schoolCert"
                        url={kycUrls.schoolCert}
                        uploading={uploadingField === 'schoolCert'}
                        onUp={handlePhotoUpload}
                      />
                    </div>
                  </div>

                  <div className="bg-emerald-50/80 p-6 sm:p-7 rounded-[24px] border-2 border-emerald-200 space-y-5">
                    <div className="text-sm font-black uppercase tracking-wider text-emerald-900 flex items-center gap-2">
                      <Building2 className="w-5 h-5 text-emerald-600" />
                      <span>जॉब प्रूफ और अनुभव (Work Experience &amp; Job Proof)</span>
                    </div>
                    <div className="grid sm:grid-cols-3 gap-4">
                      <FormInput label="कंपनी का नाम (Company Name)" name="previousCompany" placeholder="e.g. Flipkart / Fresher" form={form} />
                      <FormInput label="अनुभव (Experience)" name="jobExperienceDuration" placeholder="e.g. 6 Months / 1 Year" form={form} />
                      <FormInput label="पिछला पद (Role / Designation)" name="previousJobRole" placeholder="e.g. Field Executive" form={form} />
                    </div>
                    <DocUp
                      label="जॉब प्रूफ अपलोड करें (Offer Letter / ID Card / Salary Slip)"
                      field="jobProofUrl"
                      url={kycUrls.jobProofUrl}
                      uploading={uploadingField === 'jobProofUrl'}
                      onUp={handlePhotoUpload}
                    />
                  </div>

                  <div className="bg-amber-50 p-5 rounded-2xl border-2 border-amber-200 flex items-start gap-3">
                    <Landmark className="w-6 h-6 text-amber-600 shrink-0 mt-0.5" />
                    <p className="text-xs sm:text-sm font-bold text-amber-950 leading-relaxed">
                      बैंक अकाउंट की जानकारी यहां नहीं देनी है — आवेदन और ट्रेनिंग पूरी होने के बाद आप अपने{' '}
                      <span className="underline font-black">Dashboard</span> में बैंक अकाउंट सुरक्षित जोड़ सकते हैं। सभी KYC दस्तावेज़ Google Cloud Storage में सुरक्षित रहते हैं।
                    </p>
                  </div>

                  <div className="flex flex-col-reverse sm:flex-row justify-between gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => setCurrentStep(2)}
                      className="px-7 py-3.5 rounded-2xl bg-slate-100 hover:bg-slate-200 border-2 border-slate-300 text-slate-900 text-xs font-black uppercase tracking-wider"
                    >
                      ← Back
                    </button>
                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={handleNext}
                      className="btn-3d-emerald px-8 sm:px-10 py-4 rounded-2xl text-white text-sm font-black uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer"
                    >
                      {isSubmitting ? (
                        <>
                          <Loader2 className="w-5 h-5 animate-spin" />
                          <span>Submitting Application...</span>
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="w-5 h-5" />
                          <span>Submit Application for Approval</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}

              {/* STEP 4: SUCCESS CONFIRMATION WITH APPLICATION ID + ADMIN APPROVAL / TRAINING FEE */}
              {currentStep === 4 && (
                <div className="space-y-6 animate-in fade-in duration-300">
                  {/* Prominent Bright Success Banner with Copyable Application ID */}
                  <div className="box-3d-emerald rounded-[28px] p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-5">
                    <div className="flex items-start gap-4">
                      <div className="w-14 h-14 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shadow-lg shrink-0 border-2 border-white">
                        <CheckCircle2 className="w-8 h-8" />
                      </div>
                      <div className="space-y-1">
                        <Badge className="bg-emerald-600 text-white border-none font-black uppercase text-[10px] tracking-widest">
                          APPLICATION SUBMITTED SUCCESSFULLY
                        </Badge>
                        <h3 className="text-xl sm:text-2xl font-black text-emerald-950">
                          आपका आवेदन सफलतापूर्वक जमा हो गया है!
                        </h3>
                        <p className="text-xs sm:text-sm font-bold text-slate-700">
                          नीचे दिया गया आपका Application ID सुरक्षित रखें।
                        </p>
                      </div>
                    </div>
                    <div className="bg-white rounded-2xl border-2 border-emerald-300 p-4 flex items-center justify-between gap-4 shadow-sm min-w-[260px]">
                      <div>
                        <p className="text-[10px] font-black uppercase tracking-wider text-slate-500">Application ID</p>
                        <p className="text-base sm:text-lg font-mono font-black text-emerald-700">
                          {activeApplicationId || workerId}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={copyApplicationId}
                        className="h-10 px-3.5 rounded-xl bg-emerald-100 hover:bg-emerald-200 text-emerald-800 font-black text-xs flex items-center gap-1.5"
                      >
                        {copiedAppId ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                        <span>{copiedAppId ? 'Copied' : 'Copy'}</span>
                      </button>
                    </div>
                  </div>

                  {adminRejected ? (
                    <div className="box-3d-rose rounded-[28px] p-8 text-center space-y-5">
                      <div className="w-16 h-16 mx-auto rounded-2xl bg-rose-600 text-white flex items-center justify-center shadow-lg">
                        <AlertCircle className="w-9 h-9" />
                      </div>
                      <div className="space-y-2">
                        <Badge className="bg-rose-600 text-white font-black uppercase text-[10px] tracking-widest">
                          DOCUMENTS REJECTED BY ADMIN
                        </Badge>
                        <h3 className="text-2xl font-black text-rose-950">आपके डॉक्यूमेंट रिजेक्ट हो गए हैं</h3>
                        <p className="text-sm font-bold text-slate-700 max-w-md mx-auto">
                          कृपया अपने आधार कार्ड, पैन कार्ड, सर्टिफिकेट और जॉब प्रूफ सही से दोबारा अपलोड करके सबमिट करें।
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={resetActiveApplication}
                        className="btn-3d-primary px-8 py-4 rounded-2xl text-white text-xs font-black uppercase tracking-widest"
                      >
                        Re-Upload Documents
                      </button>
                    </div>
                  ) : !adminApproved ? (
                    <div className="rounded-[28px] p-6 sm:p-10 text-center space-y-6 bg-gradient-to-br from-sky-100 via-blue-50 to-pink-100 border-2 border-sky-200/90 shadow-[0_14px_34px_-10px_rgba(56,189,248,0.28),0_7px_0_0_rgba(147,197,253,0.45),inset_0_2px_4px_rgba(255,255,255,0.95)]">
                      {(() => {
                        const remainingMs = Math.max(0, autoApproveRemainingMs ?? AUTO_APPROVAL_DELAY_MS);
                        const totalSec = Math.ceil(remainingMs / 1000);
                        const minsNum = Math.floor(totalSec / 60);
                        const secsNum = totalSec % 60;
                        const mins = String(minsNum).padStart(2, '0');
                        const secs = String(secsNum).padStart(2, '0');

                        const elapsedMs = Math.max(0, AUTO_APPROVAL_DELAY_MS - remainingMs);
                        const progressRatio = Math.min(1, Math.max(0, elapsedMs / AUTO_APPROVAL_DELAY_MS));
                        const progressPct = Math.round(progressRatio * 100);

                        const radius = 104;
                        const circumference = 2 * Math.PI * radius;
                        const dashOffset = circumference * (1 - progressRatio);

                        // Live sweeping hands: second hand ticks 6 deg clockwise every second; minute hand sweeps 360 deg over 30 mins
                        const elapsedTotalSec = Math.floor(elapsedMs / 1000);
                        const secondHandDeg = elapsedTotalSec * 6;
                        const minuteHandDeg = progressRatio * 360;

                        return (
                          <div className="flex flex-col items-center gap-4">
                            {/* BIG LIVE TICKING 3D CLOCK & CIRCULAR METER */}
                            <div className="relative w-64 h-64 sm:w-72 sm:h-72 mx-auto rounded-full bg-gradient-to-br from-white via-sky-50 to-pink-100 p-3 shadow-[0_14px_34px_-8px_rgba(56,189,248,0.35),0_8px_0_0_rgba(186,230,253,0.65),inset_0_2px_6px_rgba(255,255,255,0.95)] border-4 border-white flex items-center justify-center">
                              <svg
                                viewBox="0 0 240 240"
                                className="w-full h-full drop-shadow-sm"
                                role="img"
                                aria-label={`Auto approval live clock meter ${mins}:${secs} remaining`}
                              >
                                <defs>
                                  <linearGradient id="approvalMeterGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                                    <stop offset="0%" stopColor="#0284c7" />
                                    <stop offset="50%" stopColor="#6366f1" />
                                    <stop offset="100%" stopColor="#ec4899" />
                                  </linearGradient>
                                  <radialGradient id="clockFaceGrad" cx="50%" cy="35%" r="65%">
                                    <stop offset="0%" stopColor="#ffffff" />
                                    <stop offset="100%" stopColor="#f0f9ff" />
                                  </radialGradient>
                                </defs>

                                {/* Clock Face Background */}
                                <circle cx="120" cy="120" r="108" fill="url(#clockFaceGrad)" stroke="#bae6fd" strokeWidth="3" />

                                {/* Outer Meter Track */}
                                <circle
                                  cx="120"
                                  cy="120"
                                  r={radius}
                                  fill="none"
                                  stroke="#e0f2fe"
                                  strokeWidth="12"
                                />

                                {/* Live Filling Progress Meter Arc */}
                                <circle
                                  cx="120"
                                  cy="120"
                                  r={radius}
                                  fill="none"
                                  stroke="url(#approvalMeterGrad)"
                                  strokeWidth="12"
                                  strokeLinecap="round"
                                  strokeDasharray={circumference}
                                  strokeDashoffset={dashOffset}
                                  transform="rotate(-90 120 120)"
                                  style={{ transition: 'stroke-dashoffset 0.6s ease-out' }}
                                />

                                {/* 60 Minute/Second Dial Tick Marks */}
                                {Array.from({ length: 60 }).map((_, idx) => {
                                  const isMajor = idx % 5 === 0;
                                  const angle = idx * 6;
                                  return (
                                    <line
                                      key={idx}
                                      x1="120"
                                      y1={isMajor ? '24' : '27'}
                                      x2="120"
                                      y2={isMajor ? '35' : '32'}
                                      stroke={isMajor ? '#0284c7' : '#cbd5e1'}
                                      strokeWidth={isMajor ? '3' : '1.5'}
                                      strokeLinecap="round"
                                      transform={`rotate(${angle} 120 120)`}
                                    />
                                  );
                                })}

                                {/* Dial Numerals 12, 3, 6, 9 */}
                                <text x="120" y="51" textAnchor="middle" className="fill-slate-800 text-[15px] font-black">12</text>
                                <text x="193" y="125" textAnchor="middle" className="fill-slate-800 text-[15px] font-black">3</text>
                                <text x="120" y="199" textAnchor="middle" className="fill-slate-800 text-[15px] font-black">6</text>
                                <text x="47" y="125" textAnchor="middle" className="fill-slate-800 text-[15px] font-black">9</text>

                                {/* Progress Hand (30-min sweep) */}
                                <line
                                  x1="120"
                                  y1="120"
                                  x2="120"
                                  y2="62"
                                  stroke="#1e3a8a"
                                  strokeWidth="6"
                                  strokeLinecap="round"
                                  transform={`rotate(${minuteHandDeg} 120 120)`}
                                  style={{ transition: 'transform 0.6s ease-out' }}
                                />

                                {/* Live Running Second Hand */}
                                <g
                                  transform={`rotate(${secondHandDeg} 120 120)`}
                                  style={{ transition: 'transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)' }}
                                >
                                  <line
                                    x1="120"
                                    y1="138"
                                    x2="120"
                                    y2="40"
                                    stroke="#ec4899"
                                    strokeWidth="3.2"
                                    strokeLinecap="round"
                                  />
                                  <circle cx="120" cy="40" r="3.5" fill="#ec4899" />
                                </g>

                                {/* Center Pivot Cap */}
                                <circle cx="120" cy="120" r="8" fill="#0f172a" stroke="#ffffff" strokeWidth="3" />
                              </svg>

                              {/* Bold Digital Countdown Meter Overlay */}
                              <div className="absolute bottom-7 left-1/2 -translate-x-1/2 bg-white/95 border-2 border-sky-300 rounded-2xl px-4 py-1.5 shadow-md">
                                <p className="text-xl sm:text-2xl font-mono font-black tracking-wider text-sky-700 tabular-nums leading-none">
                                  {mins}:{secs}
                                </p>
                              </div>
                            </div>

                            {/* Live Horizontal Meter Progress Readout */}
                            <div className="w-full max-w-md bg-white/90 rounded-2xl border-2 border-sky-200 p-4 shadow-sm space-y-2">
                              <div className="flex items-center justify-between text-xs font-black">
                                <span className="text-sky-800 uppercase tracking-wider">Auto-Approval Live Meter</span>
                                <span className="text-pink-600 font-mono tabular-nums">{progressPct}% Complete</span>
                              </div>
                              <div className="h-3.5 w-full rounded-full bg-sky-100 overflow-hidden border border-sky-200">
                                <div
                                  className="h-full rounded-full bg-gradient-to-r from-sky-500 via-blue-500 to-pink-500 transition-all duration-700"
                                  style={{ width: `${Math.max(4, progressPct)}%` }}
                                />
                              </div>
                            </div>
                          </div>
                        );
                      })()}
                      <div className="space-y-2">
                        <Badge className="bg-gradient-to-r from-sky-600 to-pink-500 text-white font-black uppercase text-[10px] tracking-widest border-none shadow-sm">
                          SENT TO ADMIN • WAITING FOR APPROVAL
                        </Badge>
                        <h3 className="text-2xl sm:text-3xl font-black text-slate-900">
                          एडमिन अप्रूवल का इंतजार है
                        </h3>
                        <p className="text-sm sm:text-base font-bold text-slate-700 mt-2 leading-relaxed max-w-xl mx-auto">
                          आपके डॉक्यूमेंट और जॉब प्रूफ एडमिन के पास भेज दिए गए हैं। यदि एडमिन पहले अप्रूव न भी करें, तो{' '}
                          <strong className="text-sky-700">30 मिनट बाद अपने आप अप्रूवल</strong> होकर ट्रेनिंग खुल जाएगी।
                        </p>
                        <div className="flex flex-wrap items-center justify-center gap-3 mt-4">
                          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border-2 border-sky-200 text-xs sm:text-sm font-mono font-black text-sky-800 shadow-sm">
                            <span>Worker ID: {workerId}</span>
                          </div>
                          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border-2 border-pink-200 text-xs sm:text-sm font-mono font-black text-pink-700 shadow-sm tabular-nums">
                            <Clock className="w-4 h-4" />
                            <span>
                              ऑटो-अप्रूवल:{' '}
                              {(() => {
                                const totalSec = Math.ceil((autoApproveRemainingMs ?? AUTO_APPROVAL_DELAY_MS) / 1000);
                                const mins = String(Math.floor(totalSec / 60)).padStart(2, '0');
                                const secs = String(totalSec % 60).padStart(2, '0');
                                return `${mins}:${secs}`;
                              })()}
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center justify-center gap-3 max-w-xl mx-auto">
                        <button
                          type="button"
                          onClick={handleCheckApproval}
                          disabled={checkingApproval}
                          className="btn-3d-primary flex-1 min-w-[220px] py-4 px-6 rounded-2xl text-white text-xs sm:text-sm font-black uppercase tracking-wider flex items-center justify-center gap-2"
                        >
                          {checkingApproval ? (
                            <Loader2 className="animate-spin w-5 h-5" />
                          ) : (
                            <>
                              <RefreshCw className="w-4 h-4" />
                              <span>Check Approval Status</span>
                            </>
                          )}
                        </button>
                        <Link
                          href="/candidate/training"
                          className="btn-3d-violet px-6 py-4 rounded-2xl text-white text-xs sm:text-sm font-black uppercase tracking-wider flex items-center justify-center gap-2"
                        >
                          <PlayCircle className="w-4 h-4" />
                          <span>Open Training Center</span>
                        </Link>
                      </div>
                      <button
                        type="button"
                        onClick={resetActiveApplication}
                        className="text-xs font-black text-orange-800 hover:underline uppercase"
                      >
                        Edit Submitted Documents
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-6">
                      <div className="flex items-center justify-center gap-2 bg-emerald-100 border-2 border-emerald-300 px-5 py-3.5 rounded-2xl text-emerald-900 text-sm font-black uppercase">
                        <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                        <span>Admin Approved! अब ट्रेनिंग फीस पेमेंट पूरा करें</span>
                      </div>

                      <div className="box-3d-sky rounded-[28px] p-8 text-center space-y-3">
                        <Badge className="bg-sky-600 text-white font-black uppercase text-[10px] tracking-widest">
                          LIVE TRAINING FEE PAYMENT
                        </Badge>
                        <h3 className="text-5xl sm:text-6xl font-black text-slate-950">
                          ₹{trainingFeeAmount.toLocaleString()}
                        </h3>
                        <p className="text-sm text-sky-900 font-bold">
                          ट्रेनिंग फीस पेमेंट करते ही ट्रेनिंग मॉड्यूल तुरंत ओपन हो जाएंगे
                        </p>
                      </div>

                      {/* Live Admin-Enabled Payment Gateways */}
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                        {activeLiveGateways.map((gw: any) => {
                          const gwId = gw.id || gw.name;
                          const isUpi = String(gwId).toLowerCase().includes('upi');
                          return (
                            <PayBtn
                              key={gwId}
                              icon={isUpi ? QrCode : CreditCard}
                              label={gw.name || gwId}
                              active={paymentMethod === gwId}
                              onClick={() => setPaymentMethod(gwId)}
                            />
                          );
                        })}
                      </div>

                      {/* Live UPI QR / Payment Link / UTR Confirmation Box */}
                      {(() => {
                        const liveUpi = selectedLiveGateway?.upiId || selectedJob?.upiId || livePaymentConfig?.upiId || '';
                        const liveQr = selectedLiveGateway?.qrUrl || livePaymentConfig?.upiQrUrl || '';
                        const liveMerchant =
                          selectedLiveGateway?.merchantId || livePaymentConfig?.upiMerchantName || 'JobConnect Pro AI';
                        const liveLink = selectedLiveGateway?.checkoutUrl || '';
                        const liveInstr =
                          selectedLiveGateway?.instructions || livePaymentConfig?.paymentInstructions || '';

                        return (
                          <div className="p-6 rounded-[24px] bg-gradient-to-br from-emerald-50 via-white to-sky-50 border-2 border-emerald-200 space-y-4">
                            {(liveUpi || liveQr) && (
                              <div className="flex flex-col sm:flex-row items-center gap-5">
                                {liveQr && (
                                  <img
                                    src={liveQr}
                                    alt="Official Payment QR"
                                    referrerPolicy="no-referrer"
                                    className="h-36 w-36 rounded-2xl object-contain bg-white p-2 border-2 border-emerald-200 shadow-sm shrink-0"
                                  />
                                )}
                                <div className="space-y-2.5 flex-1 w-full">
                                  <p className="text-xs font-black uppercase text-emerald-800">
                                    Official Live UPI ({liveMerchant})
                                  </p>
                                  {liveUpi && (
                                    <div className="flex items-center justify-between gap-2 p-3 rounded-xl bg-white border-2 border-emerald-200">
                                      <span className="font-mono font-black text-sm text-slate-950 truncate">
                                        {liveUpi}
                                      </span>
                                      <button
                                        type="button"
                                        onClick={async () => {
                                          try {
                                            await navigator.clipboard.writeText(liveUpi);
                                            setCopiedUpiId(true);
                                            setTimeout(() => setCopiedUpiId(false), 2000);
                                            toast({ title: 'UPI ID Copied!', description: liveUpi });
                                          } catch {
                                            toast({ title: 'UPI ID', description: liveUpi });
                                          }
                                        }}
                                        className="px-3 py-1.5 rounded-lg bg-emerald-100 text-emerald-900 font-black text-xs flex items-center gap-1 cursor-pointer"
                                      >
                                        {copiedUpiId ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                                        <span>{copiedUpiId ? 'Copied' : 'Copy'}</span>
                                      </button>
                                    </div>
                                  )}
                                  {liveUpi && (
                                    <a
                                      href={`upi://pay?pa=${encodeURIComponent(liveUpi)}&pn=${encodeURIComponent(liveMerchant)}&am=${trainingFeeAmount}&cu=INR&tn=${encodeURIComponent('Training Fee')}`}
                                      className="btn-3d-primary inline-flex items-center justify-center w-full py-2.5 px-4 rounded-xl text-white font-black text-xs uppercase"
                                    >
                                      Pay ₹{trainingFeeAmount.toLocaleString()} via UPI App
                                    </a>
                                  )}
                                </div>
                              </div>
                            )}

                            {liveLink && (
                              <a
                                href={liveLink}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="btn-3d-primary inline-flex items-center justify-center w-full py-3 px-4 rounded-xl text-white font-black text-xs uppercase"
                              >
                                Pay via {selectedLiveGateway?.name || 'Gateway'} Live Link →
                              </a>
                            )}

                            {liveInstr && (
                              <p className="text-xs font-bold text-slate-700 bg-white/80 p-3 rounded-xl border border-slate-200">
                                {liveInstr}
                              </p>
                            )}

                            <div className="space-y-1.5">
                              <Label className="text-xs font-black uppercase text-slate-800">
                                UTR / Transaction Reference ID {(liveUpi || liveQr || liveLink) ? '*' : '(Optional)'}
                              </Label>
                              <Input
                                value={paymentUtr}
                                onChange={(e) => setPaymentUtr(e.target.value)}
                                placeholder="पेमेंट के बाद 12-अंकों का UTR / Ref Number लिखें"
                                className="h-12 rounded-xl border-2 border-emerald-300 bg-white font-mono font-black text-slate-950"
                              />
                            </div>
                          </div>
                        );
                      })()}

                      <button
                        type="button"
                        onClick={handlePayTrainingFee}
                        disabled={isSubmitting}
                        className="btn-3d-emerald w-full py-4 px-6 rounded-2xl text-white text-sm font-black uppercase tracking-wider cursor-pointer"
                      >
                        {isSubmitting ? (
                          <Loader2 className="animate-spin h-5 w-5 mx-auto" />
                        ) : (
                          `ट्रेनिंग फीस कन्फर्म करें (₹${trainingFeeAmount.toLocaleString()}) & ट्रेनिंग खोलें`
                        )}
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* STEP 5: MANDATORY VIDEO TRAINING */}
              {currentStep === 5 && (
                <div className="space-y-6 animate-in slide-in-from-right-4 duration-300">
                  <div className="flex flex-wrap justify-between items-center gap-3 bg-emerald-50 border-2 border-emerald-300 px-5 py-4 rounded-2xl">
                    <div className="text-xs sm:text-sm font-black text-emerald-900 uppercase">
                      ✅ ट्रेनिंग फीस पेमेंट सफल • सभी ट्रेनिंग मॉड्यूल अनलॉक हो गए हैं
                    </div>
                    <span className="text-xs font-black text-white bg-emerald-600 px-4 py-1.5 rounded-full shadow-sm">
                      {watchedVideos.length} / 4 Done
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {TRAINING_MODULES.map((m, idx) => {
                      const isUnlocked = idx === 0 || watchedVideos.includes(TRAINING_MODULES[idx - 1].id);
                      const isDone = watchedVideos.includes(m.id);
                      return (
                        <div
                          key={m.id}
                          className={cn(
                            'p-5 rounded-2xl border-2 flex items-center justify-between gap-4 transition shadow-sm',
                            isDone
                              ? 'bg-emerald-50 border-emerald-300'
                              : isUnlocked
                              ? 'bg-sky-50 border-sky-200'
                              : 'bg-slate-50 border-slate-200 opacity-65'
                          )}
                        >
                          <div className="flex items-center gap-3.5 min-w-0">
                            <div
                              className={cn(
                                'w-11 h-11 rounded-xl flex items-center justify-center font-black text-xs shrink-0',
                                isDone ? 'orb-3d-done text-white' : 'bg-sky-600 text-white'
                              )}
                            >
                              {isDone ? '✓' : `0${m.id}`}
                            </div>
                            <div className="min-w-0">
                              <p className="text-sm font-black text-slate-950 leading-tight">{m.title}</p>
                              <p className="text-xs font-bold text-slate-600 mt-1 uppercase">{m.duration}</p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => isUnlocked && setActiveVideoIdx(idx)}
                            className={cn(
                              'px-4 py-2.5 rounded-xl text-xs font-black uppercase transition shrink-0',
                              isDone
                                ? 'bg-emerald-600 text-white'
                                : isUnlocked
                                ? 'btn-3d-primary text-white'
                                : 'bg-slate-200 text-slate-500'
                            )}
                          >
                            {isDone ? 'Replay' : 'Watch'}
                          </button>
                        </div>
                      );
                    })}
                  </div>

                  <div
                    className={cn(
                      'bg-violet-50 p-6 rounded-2xl border-2 border-violet-200 space-y-4 transition',
                      watchedVideos.length < 4 && 'opacity-50 pointer-events-none'
                    )}
                  >
                    <div className="flex flex-wrap justify-between items-center gap-2">
                      <Label className="text-violet-950 font-black text-sm uppercase">Training Declaration *</Label>
                      <div className="flex flex-wrap gap-2">
                        {['Done', 'Training Complete', 'ट्रेनिंग पूरा हो गया'].map((preset) => (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => form.setValue('trainingDeclaration', preset, { shouldDirty: true })}
                            className="px-3 py-1.5 rounded-xl bg-white hover:bg-violet-100 border-2 border-violet-300 text-xs font-black text-violet-800 transition cursor-pointer"
                          >
                            {preset}
                          </button>
                        ))}
                      </div>
                    </div>
                    <Input
                      {...form.register('trainingDeclaration')}
                      placeholder="शॉर्ट में लिखें (जैसे: Done / Complete / पूरा हो गया)..."
                      className="input-3d-light h-14 text-base font-extrabold rounded-2xl"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={finalizeEnrollment}
                    disabled={isSubmitting || watchedVideos.length < 4}
                    className="btn-3d-emerald w-full py-4 rounded-2xl text-white text-sm font-black uppercase tracking-widest flex items-center justify-center"
                  >
                    {isSubmitting ? <Loader2 className="animate-spin h-6 w-6" /> : 'Complete Training & Open Dashboard'}
                  </button>
                </div>
              )}

              {/* STEP 6: VERIFIED & AUTO-OPEN DASHBOARD */}
              {currentStep === 6 && (
                <div className="text-center space-y-6 animate-in zoom-in-95 duration-500 p-4 sm:p-8">
                  <div className="w-20 h-20 mx-auto rounded-3xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shadow-xl border-2 border-white">
                    <BadgeCheck className="w-12 h-12" />
                  </div>
                  <div className="space-y-2">
                    <Badge className="bg-emerald-600 text-white border-none uppercase text-xs font-black tracking-widest px-4 py-1">
                      VERIFIED • TRAINING COMPLETED
                    </Badge>
                    <h2 className="text-3xl sm:text-4xl font-black text-slate-950">
                      बधाई हो! आपका अकाउंट वेरीफाई हो गया है
                    </h2>
                    <p className="text-sm sm:text-base font-bold text-slate-600">
                      आप कभी भी Training Center में जाकर सभी ट्रेनिंग वीडियो दोबारा (Replay) देख सकते हैं।
                    </p>
                  </div>
                  <div className="box-3d-emerald rounded-[28px] p-6 max-w-md mx-auto text-left space-y-3">
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-600 font-bold">Partner Name:</span>
                      <span className="font-black text-slate-950 uppercase">
                        {form.getValues('fullName') || liveCandidate?.name || 'Verified Partner'}
                      </span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-600 font-bold">Application ID:</span>
                      <span className="font-mono font-black text-emerald-700">{activeApplicationId || workerId}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-600 font-bold">Worker ID:</span>
                      <span className="font-mono font-black text-sky-700">{workerId}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-600 font-bold">Status:</span>
                      <span className="font-black text-emerald-700">Verified &amp; Active</span>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-4 max-w-lg mx-auto">
                    <button
                      type="button"
                      onClick={() => router.push('/candidate/dashboard')}
                      className="btn-3d-primary flex-1 min-w-[200px] py-4 px-6 rounded-2xl text-white text-sm font-black uppercase tracking-wider"
                    >
                      Open My Dashboard
                    </button>
                    <button
                      type="button"
                      onClick={() => router.push('/candidate/training')}
                      className="btn-3d-violet flex-1 min-w-[200px] py-4 px-6 rounded-2xl text-white text-sm font-black uppercase tracking-wider"
                    >
                      Training Center
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      {activeVideoIdx !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="box-3d-global max-w-2xl w-full rounded-[32px] overflow-hidden text-slate-900">
            <div className="px-6 py-4 border-b-2 border-sky-100 flex justify-between items-center bg-gradient-to-r from-sky-50 to-indigo-50">
              <div>
                <p className="text-xs font-black text-sky-700 uppercase tracking-widest">
                  MODULE 0{activeVideoIdx + 1}
                </p>
                <h3 className="text-base font-black text-slate-950 uppercase">{TRAINING_MODULES[activeVideoIdx].title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveVideoIdx(null)}
                className="p-2 rounded-xl bg-white border border-slate-200 hover:bg-rose-50 transition-colors"
              >
                <X className="w-5 h-5 text-slate-700" />
              </button>
            </div>
            <div className="p-6 space-y-6 bg-white">
              <div className="aspect-video bg-gradient-to-br from-sky-100 via-indigo-50 to-emerald-50 rounded-2xl flex flex-col items-center justify-center text-center p-8 border-2 border-sky-200 shadow-inner">
                <div className="w-16 h-16 rounded-full orb-3d-active flex items-center justify-center text-white mb-4">
                  <Play className="w-8 h-8 fill-current ml-1" />
                </div>
                <p className="text-sm font-bold text-slate-800 leading-relaxed max-w-md">
                  {TRAINING_MODULES[activeVideoIdx].desc}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleVideoWatch(TRAINING_MODULES[activeVideoIdx].id)}
                className="btn-3d-emerald w-full py-4 rounded-2xl text-white text-sm font-black uppercase tracking-wider flex items-center justify-center gap-2"
              >
                <CheckSquare className="w-5 h-5" />
                <span>मैंने यह वीडियो देख लिया है (Mark as Watched)</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function FormInput({ label, name, form, type = 'text', placeholder }: any) {
  const errorMessage = form?.formState?.errors?.[name]?.message;
  return (
    <div className="space-y-1.5">
      <Label className="text-xs font-black uppercase tracking-wider text-slate-800 ml-1">{label}</Label>
      <Input
        {...form.register(name)}
        type={type}
        placeholder={placeholder}
        className={cn(
          'h-14 input-3d-light text-base font-extrabold tracking-wide rounded-2xl px-4',
          errorMessage && 'ring-2 ring-rose-500'
        )}
      />
      {errorMessage ? (
        <p className="text-xs font-bold text-rose-600 ml-1">{String(errorMessage)}</p>
      ) : null}
    </div>
  );
}

function FormSelect({ label, name, options, form }: any) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs font-black uppercase tracking-wider text-slate-800 ml-1">{label}</Label>
      <Select value={form.watch(name)} onValueChange={(v) => form.setValue(name, v)}>
        <SelectTrigger className="input-3d-light h-14 text-base font-extrabold rounded-2xl px-4">
          <SelectValue />
        </SelectTrigger>
        <SelectContent className="bg-white text-slate-900 font-bold border-2 border-sky-200 rounded-2xl shadow-xl">
          {options.map((o: any) => (
            <SelectItem key={o} value={o} className="font-bold">
              {o}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

function DocUp({ label, field, url, uploading, onUp }: any) {
  const inputRef = useRef<HTMLInputElement>(null);
  const isPdf = typeof url === 'string' && url.startsWith('data:application/pdf');
  return (
    <div
      onClick={() => !uploading && inputRef.current?.click()}
      className={cn(
        'p-5 rounded-2xl border-2 border-dashed flex flex-col items-center justify-center text-center gap-2.5 cursor-pointer transition relative overflow-hidden h-40 shadow-sm',
        url
          ? 'bg-emerald-50 border-emerald-400'
          : 'bg-white border-sky-300 hover:border-sky-500 hover:bg-sky-50/70'
      )}
    >
      {url ? (
        <>
          {!isPdf && <Image src={url} alt={label} fill className="object-cover opacity-35" unoptimized />}
          <div className="w-11 h-11 rounded-2xl bg-emerald-600 text-white flex items-center justify-center relative z-10 shadow-md">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <p className="text-xs font-black text-emerald-950 uppercase relative z-10 px-2 bg-white/85 rounded-lg py-0.5">
            {isPdf ? 'PDF Uploaded ✓' : `${label} ✓`}
          </p>
        </>
      ) : uploading ? (
        <div className="flex flex-col items-center gap-2">
          <Loader2 className="w-8 h-8 animate-spin text-sky-600" />
          <p className="text-xs font-black text-sky-800 uppercase">Uploading...</p>
        </div>
      ) : (
        <>
          <div className="w-12 h-12 rounded-2xl bg-sky-100 text-sky-600 flex items-center justify-center border border-sky-200">
            <Upload className="w-6 h-6" />
          </div>
          <p className="text-xs font-black text-slate-800 uppercase px-2 leading-snug">{label}</p>
          <p className="text-[10px] font-bold text-slate-500">Click to Upload (JPG, PNG, PDF)</p>
        </>
      )}
      <input type="file" ref={inputRef} className="hidden" accept="image/*,.pdf" onChange={(e) => onUp(e, field)} />
    </div>
  );
}

function PayBtn({ icon: Icon, label, active = false, onClick }: any) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'p-4 rounded-2xl border-2 flex flex-col items-center gap-1.5 transition font-black',
        active
          ? 'bg-sky-100 border-sky-500 text-sky-900 shadow-md'
          : 'bg-white border-slate-200 text-slate-600 hover:border-sky-300'
      )}
    >
      <Icon className="w-6 h-6" />
      <span className="text-xs uppercase">{label}</span>
    </button>
  );
}

export default function ApplyFormPage() {
  return (
    <Suspense>
      <ApplyFormContent />
    </Suspense>
  );
}
