'use client';

import { useState, useEffect, Suspense, useRef, useMemo } from 'react';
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
  RefreshCw
} from 'lucide-react';
import Image from 'next/image';
import { cn } from '@/lib/utils';
import { useFirestore, useUser, useStorage, useDoc } from '@/firebase';
import { doc, setDoc, getDoc } from 'firebase/firestore';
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
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [activeCandidateDocId, setActiveCandidateDocId] = useState<string | null>(null);
  const [activeApplicationId, setActiveApplicationId] = useState<string | null>(null);
  const [submittedAtMs, setSubmittedAtMs] = useState<number | null>(null);
  const [autoApproveRemainingMs, setAutoApproveRemainingMs] = useState<number | null>(null);

  const router = useRouter();
  const searchParams = useSearchParams();
  const jobId = searchParams.get('jobId') || 'general';

  const db = useFirestore();
  const storage = useStorage();
  const { user: authUser } = useUser();
  const { toast } = useToast();

  const jobDocRef = useMemo(
    () => (db && jobId && jobId !== 'general' ? doc(db, 'jobs', jobId) : null),
    [db, jobId]
  );
  const { data: selectedJob } = useDoc<Job & { photoUrl?: string; trainingFee?: number }>(jobDocRef);

  const trainingFeeAmount = useMemo(() => {
    const fee = Number(selectedJob?.trainingFee);
    return Number.isFinite(fee) && fee > 0 ? fee : 1000;
  }, [selectedJob]);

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
      const url = await uploadMediaFile(storage, `kyc/${Date.now()}_${file.name}`, file, {
        maxDimension: 600,
        quality: 0.65,
      });
      setKycUrls((prev: any) => ({ ...prev, [fieldName]: url }));
      toast({ title: 'Document Uploaded', description: 'Document saved and ready to send to Admin.' });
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

  const submitDocumentsToAdmin = async () => {
    setIsSubmitting(true);
    const values = form.getValues();
    const randomNum = Math.floor(1000 + Math.random() * 9000);
    const generatedWorkerId = `SUP-2026-${randomNum}`;
    const targetCandidateUid = authUser?.uid || `CAND_${generatedWorkerId}`;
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
    if (currentStep === 3) {
      await submitDocumentsToAdmin();
      return;
    }

    setCurrentStep((prev) => prev + 1);
    setMaxUnlockedStep((prev) => Math.max(prev, currentStep + 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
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
    setIsSubmitting(true);
    try {
      if (db && activeCandidateDocId && authUser?.uid === activeCandidateDocId) {
        await setDoc(
          doc(db, 'candidates', activeCandidateDocId),
          {
            feePaid: true,
            trainingFeeAmount,
            paymentMethod,
            feePaidAt: new Date().toISOString(),
          },
          { merge: true }
        );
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
        description: 'ट्रेनिंग मॉड्यूल अब खुल गए हैं। सभी 4 मॉड्यूल पूरा करें।',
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

  return (
    <div className="min-h-[100dvh] w-full overflow-x-hidden bg-[#060911] text-white flex flex-col font-sans antialiased">
      <header className="sticky top-0 z-50 bg-slate-950/95 backdrop-blur-md border-b border-slate-800/90 px-3 sm:px-6 py-3 shadow-2xl">
        <div className="max-w-[1440px] mx-auto flex items-center justify-between gap-2 sm:gap-3">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-700 flex items-center justify-center text-white shadow-lg border border-blue-400/40 shrink-0">
              <Zap className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-xs sm:text-sm font-black tracking-wide uppercase text-white italic-slant truncate">
                SUPREME WORKER PORTAL <span className="text-blue-400 hidden sm:inline">• ONBOARDING</span>
              </div>
              <div className="text-[9px] sm:text-[10px] font-bold tracking-wider uppercase text-slate-400 truncate">
                6-Step Job Application, Approval & Training
              </div>
            </div>
          </div>
          <button
            onClick={quickDemoAutoFill}
            className="btn-3d-emerald px-3 sm:px-4 py-2 rounded-xl text-white text-[10px] sm:text-xs font-black transition flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Demo Fill</span>
          </button>
        </div>
      </header>

      <main className="flex-1 p-3 sm:p-6 lg:p-10 flex flex-col items-center justify-start gap-6 bg-[radial-gradient(ellipse_at_top,_#131D36_0%,_#060911_75%)]">
        {selectedJob && (
          <div className="w-full max-w-4xl card-3d-dark rounded-3xl overflow-hidden border border-slate-800">
            <div className="relative w-full h-48 sm:h-64 md:h-72 bg-slate-900">
              <Image
                src={selectedJob.posterUrl || selectedJob.photoUrl || selectedJob.bannerUrl || 'https://picsum.photos/seed/jobposter/1200/600'}
                alt={selectedJob.title}
                fill
                className="object-cover"
                unoptimized
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/50 to-transparent" />
              <div className="absolute bottom-4 left-4 right-4 sm:bottom-6 sm:left-6 sm:right-6 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge className="bg-emerald-500 text-white border-none text-[9px] font-black uppercase tracking-widest">
                    Applying Now
                  </Badge>
                  <Badge className="bg-white/15 text-sky-200 border border-white/20 text-[9px] font-black uppercase tracking-widest">
                    {selectedJob.companyName}
                  </Badge>
                </div>
                <h2 className="text-xl sm:text-2xl md:text-3xl font-black uppercase tracking-tight text-white leading-tight">
                  {selectedJob.title}
                </h2>
              </div>
            </div>
            <div className="p-4 sm:p-6 grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 border-t border-slate-800 bg-slate-950/70">
              <div className="flex items-center gap-2.5 text-xs sm:text-sm font-bold text-emerald-400">
                <IndianRupee className="h-4 w-4 shrink-0" />
                <span>
                  ₹{Number(selectedJob.salaryMin || 0).toLocaleString()} – ₹{Number(selectedJob.salaryMax || 0).toLocaleString()} /{' '}
                  {selectedJob.salaryPeriod || 'Monthly'}
                </span>
              </div>
              <div className="flex items-center gap-2.5 text-xs sm:text-sm font-bold text-sky-300">
                <MapPin className="h-4 w-4 shrink-0" />
                <span className="truncate">{selectedJob.location}</span>
              </div>
              <div className="flex items-center gap-2.5 text-xs sm:text-sm font-bold text-slate-300">
                <Briefcase className="h-4 w-4 shrink-0" />
                <span className="truncate">{selectedJob.jobType}</span>
              </div>
              {selectedJob.description ? (
                <p className="sm:col-span-3 text-xs sm:text-sm text-slate-300 leading-relaxed pt-2 border-t border-slate-800/80">
                  {selectedJob.description}
                </p>
              ) : null}
            </div>
          </div>
        )}

        <div className="w-full max-w-4xl card-3d-dark rounded-3xl sm:rounded-[30px] overflow-hidden">
          <div className="bg-slate-900/90 border-b border-slate-800/90 px-4 sm:px-8 pt-5 sm:pt-6 pb-5">
            <div className="flex items-center justify-center gap-2.5 mb-5 sm:mb-6">
              <ShieldCheck className="w-5 h-5 sm:w-6 sm:h-6 text-blue-400 shrink-0" />
              <h1 className="font-headline font-black text-base sm:text-xl tracking-wide uppercase italic-slant text-center">
                SUPREME WORKER ENROLLMENT
              </h1>
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5 sm:gap-3 max-w-3xl mx-auto">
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
                        'w-10 h-10 sm:w-11 sm:h-11 rounded-full flex items-center justify-center border transition',
                        isDone
                          ? 'orb-3d-done border-emerald-300/60'
                          : isActive
                          ? 'orb-3d-active border-blue-300/60'
                          : 'orb-3d-idle border-slate-800 text-slate-500'
                      )}
                    >
                      {isDone ? <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5 text-white" /> : <Icon className="w-4 h-4 sm:w-5 sm:h-5" />}
                    </div>
                    <span
                      className={cn(
                        'text-[8px] sm:text-[9px] font-black tracking-wider uppercase text-center',
                        isDone ? 'text-emerald-400' : isActive ? 'text-blue-400' : 'text-slate-500'
                      )}
                    >
                      {s.name}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="max-w-3xl mx-auto mt-4 h-1.5 bg-slate-950 rounded-full overflow-hidden border border-slate-800 shadow-inner">
              <div
                className="h-full bg-gradient-to-r from-blue-500 via-indigo-500 to-emerald-400 transition-all duration-500"
                style={{ width: `${(currentStep / 6) * 100}%` }}
              />
            </div>
          </div>

          <div className="p-3.5 sm:p-6 md:p-10">
            <div className="max-w-2xl mx-auto card-3d-inner-dark rounded-2xl overflow-hidden">
              <div className="matrix-banner-3d px-4 sm:px-6 py-5 sm:py-6 text-center">
                <div className="w-11 h-11 sm:w-12 sm:h-12 mx-auto mb-2.5 rounded-2xl bg-white/15 backdrop-blur-sm border border-white/30 flex items-center justify-center text-white shadow-lg">
                  <meta.icon className="w-5 h-5 sm:w-6 sm:h-6" />
                </div>
                <h2 className="font-headline font-black text-lg sm:text-2xl uppercase tracking-wide italic-slant">
                  {meta.title}
                </h2>
                <p className="text-[9px] sm:text-[10px] font-bold tracking-[0.2em] uppercase text-white/90 mt-1">
                  {meta.subtitle}
                </p>
              </div>

              <div className="p-4 sm:p-6 md:p-8">
                {/* STEP 1: IDENTITY */}
                {currentStep === 1 && (
                  <div className="space-y-6 animate-in slide-in-from-right-4 duration-500">
                    <div className="flex flex-col sm:flex-row items-center gap-4 bg-slate-950/85 p-4 rounded-2xl border border-slate-800 shadow-inner">
                      <div className="relative w-20 h-20 rounded-full bg-slate-800 border-2 border-blue-500/60 flex items-center justify-center overflow-hidden shrink-0 shadow-lg">
                        {kycUrls.photoUrl ? (
                          <Image src={kycUrls.photoUrl} alt="Preview" fill className="object-cover" unoptimized />
                        ) : (
                          <Camera className="w-7 h-7 text-blue-400" />
                        )}
                      </div>
                      <div className="text-center sm:text-left flex-1">
                        <div className="text-sm font-bold text-white">
                          Live Worker Photograph <span className="text-rose-400">*</span>
                        </div>
                        <p className="text-xs text-slate-400 mt-0.5">पासपोर्ट साइज फोटो अपलोड करें (ID कार्ड के लिए)</p>
                        <div className="mt-2.5 flex justify-center sm:justify-start gap-2.5">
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
                            className="btn-3d-primary px-3.5 py-1.5 rounded-lg text-white text-xs font-bold flex items-center gap-1.5"
                          >
                            {uploadingField === 'photoUrl' ? (
                              <>
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                <span>Uploading...</span>
                              </>
                            ) : (
                              <span>{kycUrls.photoUrl ? 'Change Photo' : 'Upload Photo'}</span>
                            )}
                          </button>
                        </div>
                      </div>
                    </div>
                    <div className="grid sm:grid-cols-2 gap-4">
                      <FormInput label="Full Name (पूरा नाम) *" name="fullName" placeholder="Rajesh Verma" form={form} />
                      <FormInput label="Father's Name (पिता का नाम) *" name="fatherName" placeholder="Suresh Verma" form={form} />
                      <FormInput label="Mother's Name (माता का नाम)" name="motherName" placeholder="Sunita Devi" form={form} />
                      <FormInput label="Date of Birth (जन्म तिथि)" name="dob" type="date" placeholder="YYYY-MM-DD" form={form} />
                      <FormSelect label="Gender (लिंग)" name="gender" options={['Male', 'Female', 'Other']} form={form} />
                      <FormInput label="Mobile Number (मोबाइल नंबर) *" name="phone" placeholder="+91 98xxx xxxxx" form={form} />
                      <FormInput label="Email ID (ईमेल) *" name="email" placeholder="name@domain.com" form={form} />
                      <div className="space-y-1.5">
                        <Label className="text-[11px] font-black uppercase tracking-wider text-slate-200 ml-1">Highest Qualification (शिक्षा)</Label>
                        <Select value={form.watch('highestQual')} onValueChange={(v) => form.setValue('highestQual', v)}>
                          <SelectTrigger className="input-3d-dark h-12 text-base font-bold text-white">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent className="bg-slate-900 text-white font-bold border-slate-700">
                            <SelectItem value="10th Pass" className="font-bold">10th Pass</SelectItem>
                            <SelectItem value="12th Pass" className="font-bold">12th Pass</SelectItem>
                            <SelectItem value="Graduate (B.A / B.Com / B.Sc)" className="font-bold">Graduate</SelectItem>
                            <SelectItem value="Post Graduate" className="font-bold">Post Graduate</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    {/* COMPLETE ADDRESS & LOCATION BLOCK */}
                    <div className="bg-slate-950/85 p-4 sm:p-5 rounded-2xl border border-slate-800 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-xs font-black text-sky-400 uppercase tracking-widest">
                          <MapPin className="w-4 h-4" /> <span>पूरा पता और लोकेशन (Complete Address &amp; Location) *</span>
                        </div>
                        <button
                          type="button"
                          onClick={handleDetectLocation}
                          disabled={detectingLocation}
                          className="btn-3d-emerald px-3 py-1.5 rounded-lg text-white text-[11px] font-black uppercase tracking-wider flex items-center gap-1.5 cursor-pointer"
                        >
                          {detectingLocation ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <MapPin className="w-3.5 h-3.5" />
                          )}
                          <span>{detectingLocation ? 'Detecting...' : 'Detect Live GPS'}</span>
                        </button>
                      </div>

                      <div className="grid sm:grid-cols-2 gap-4">
                        <FormInput
                          label="Hometown / Where From (कहां से हैं) *"
                          name="hometown"
                          placeholder="e.g. Patna, Bihar"
                          form={form}
                        />
                        <FormInput
                          label="Live Location / GPS (करंट लोकेशन) *"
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

                      <div className="grid sm:grid-cols-2 gap-4">
                        <FormInput
                          label="Nearby Landmark (नजदीकी लैंडमार्क)"
                          name="landmark"
                          placeholder="Near Temple / School / Chowk"
                          form={form}
                        />
                        <FormInput
                          label="Village / City / Town (गांव / शहर) *"
                          name="city"
                          placeholder="City or Village Name"
                          form={form}
                        />
                        <FormInput
                          label="District (जिला) *"
                          name="district"
                          placeholder="District Name"
                          form={form}
                        />
                        <FormInput
                          label="State (राज्य) *"
                          name="state"
                          placeholder="e.g. Bihar, Maharashtra, UP"
                          form={form}
                        />
                        <FormInput
                          label="PIN Code (पिन कोड) *"
                          name="pincode"
                          placeholder="e.g. 800001"
                          form={form}
                        />
                      </div>
                    </div>

                    <div className="flex justify-end pt-4">
                      <button
                        type="button"
                        onClick={handleNext}
                        className="btn-3d-primary px-8 py-3.5 rounded-xl text-white text-xs font-extrabold uppercase tracking-widest flex items-center gap-2"
                      >
                        <span>Continue to Job Info</span> <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                )}

                {/* STEP 2: JOB & HARDWARE INFO */}
                {currentStep === 2 && (
                  <div className="space-y-6 animate-in slide-in-from-right-4 duration-500">
                    <div className="bg-slate-950/80 p-5 rounded-2xl border border-slate-800 space-y-4">
                      <div className="flex items-center gap-2 text-xs font-black text-blue-400 uppercase tracking-widest">
                        <Bike className="w-4 h-4" /> <span>Vehicle Details (कौन सी व्हीकल है) *</span>
                      </div>
                      <div className="grid sm:grid-cols-3 gap-3">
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
                    <div className="bg-slate-950/80 p-5 rounded-2xl border border-slate-800 space-y-4">
                      <div className="flex items-center gap-2 text-xs font-black text-emerald-400 uppercase tracking-widest">
                        <Smartphone className="w-4 h-4" /> <span>Mobile Device (मोबाइल जानकारी) *</span>
                      </div>
                      <div className="grid sm:grid-cols-3 gap-3">
                        <FormInput label="Mobile Brand" name="mobileBrand" placeholder="e.g. Samsung" form={form} />
                        <FormInput label="Model Name" name="mobileModel" placeholder="e.g. Galaxy M34" form={form} />
                        <FormSelect label="RAM" name="mobileRam" options={['4 GB', '6 GB', '8 GB', '12 GB']} form={form} />
                      </div>
                    </div>
                    <div className="bg-slate-950/80 p-5 rounded-2xl border border-slate-800 space-y-3">
                      <FormInput
                        label="Extra Skills / Additional Details (अन्य जानकारी / हुनर)"
                        name="extraSkills"
                        placeholder="e.g. Field Sales, Delivery, Computer Knowledge, Languages..."
                        form={form}
                      />
                    </div>
                    <div className="flex justify-between pt-4">
                      <button
                        type="button"
                        onClick={() => setCurrentStep(1)}
                        className="px-5 py-2.5 rounded-xl bg-slate-800 text-slate-300 text-xs font-bold"
                      >
                        Back
                      </button>
                      <button
                        type="button"
                        onClick={handleNext}
                        className="btn-3d-primary px-8 py-3.5 rounded-xl text-white text-xs font-extrabold uppercase tracking-wider flex items-center gap-2"
                      >
                        <span>Continue to Documents</span> <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                )}

                {/* STEP 3: FULL DOCUMENTS & JOB PROOF (SENT TO ADMIN FOR APPROVAL) */}
                {currentStep === 3 && (
                  <div className="space-y-6 animate-in slide-in-from-right-4 duration-500">
                    {/* Document ID Numbers */}
                    <div className="bg-slate-950/85 p-4 sm:p-5 rounded-2xl border border-slate-800 space-y-4">
                      <div className="text-xs font-black uppercase tracking-widest text-blue-400 flex items-center gap-2">
                        <FileText className="w-4 h-4" /> <span>डॉक्यूमेंट डिटेल्स (Aadhaar, PAN & Certificate) *</span>
                      </div>
                      <div className="grid sm:grid-cols-2 gap-4">
                        <FormInput
                          label="आधार कार्ड नंबर (Aadhaar Number) *"
                          name="aadharNumber"
                          placeholder="XXXX XXXX XXXX"
                          form={form}
                        />
                        <FormInput
                          label="पैन कार्ड नंबर (PAN Number) *"
                          name="panNumber"
                          placeholder="ABCDE1234F"
                          form={form}
                        />
                      </div>
                      <div className="grid sm:grid-cols-2 gap-4 pt-1">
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
                          label="सर्टिफिकेट (Education / Skill Cert) *"
                          field="schoolCert"
                          url={kycUrls.schoolCert}
                          uploading={uploadingField === 'schoolCert'}
                          onUp={handlePhotoUpload}
                        />
                      </div>
                    </div>

                    {/* Job Proof & Work Experience Details */}
                    <div className="bg-slate-950/85 p-4 sm:p-5 rounded-2xl border border-slate-800 space-y-4">
                      <div className="text-xs font-black uppercase tracking-widest text-emerald-400 flex items-center gap-2">
                        <Building2 className="w-4 h-4" /> <span>जॉब प्रूफ और अनुभव (Work Experience & Job Proof) *</span>
                      </div>
                      <div className="grid sm:grid-cols-2 gap-4">
                        <FormInput
                          label="कौन सी कंपनी में जॉब किया है? (Company Name) *"
                          name="previousCompany"
                          placeholder="e.g. Flipkart / Swiggy / Fresher"
                          form={form}
                        />
                        <FormInput
                          label="कितने दिन से जॉब किया हुआ है? (Experience) *"
                          name="jobExperienceDuration"
                          placeholder="e.g. 6 Months / 180 Days / 2 Years"
                          form={form}
                        />
                      </div>
                      <FormInput
                        label="पिछली जॉब का पद / काम (Role / Designation)"
                        name="previousJobRole"
                        placeholder="e.g. Field Executive / Sales / Delivery Partner"
                        form={form}
                      />
                      <DocUp
                        label="जॉब प्रूफ अपलोड करें (Offer Letter / ID Card / Salary Slip)"
                        field="jobProofUrl"
                        url={kycUrls.jobProofUrl}
                        uploading={uploadingField === 'jobProofUrl'}
                        onUp={handlePhotoUpload}
                      />
                    </div>

                    <div className="bg-slate-950/85 p-4 rounded-2xl border border-slate-800 flex items-start gap-3">
                      <Landmark className="w-5 h-5 text-blue-400 shrink-0 mt-0.5" />
                      <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                        बैंक अकाउंट की जानकारी यहां नहीं देनी है — ट्रेनिंग और वेरिफिकेशन पूरा होने के बाद आप अपने{' '}
                        <span className="text-white font-bold">User Dashboard</span> में बैंक अकाउंट जोड़ सकते हैं।
                      </p>
                    </div>

                    <div className="flex flex-col-reverse sm:flex-row justify-between gap-3 pt-2">
                      <button
                        type="button"
                        onClick={() => setCurrentStep(2)}
                        className="px-5 py-3 rounded-xl bg-slate-800 text-slate-300 text-xs font-bold"
                      >
                        Back
                      </button>
                      <button
                        type="button"
                        disabled={isSubmitting}
                        onClick={handleNext}
                        className="btn-3d-crimson px-6 sm:px-8 py-3.5 rounded-xl text-white text-xs font-black uppercase tracking-widest flex items-center justify-center gap-2 cursor-pointer"
                      >
                        {isSubmitting ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            <span>Sending to Admin...</span>
                          </>
                        ) : (
                          <span>Submit Documents for Admin Approval</span>
                        )}
                      </button>
                    </div>
                  </div>
                )}

                {/* STEP 4: ADMIN APPROVAL WAITING -> TRAINING FEE PAYMENT (ट्रेनिंग फीस पेमेंट) */}
                {currentStep === 4 && (
                  <div className="space-y-6 animate-in fade-in duration-500">
                    {adminRejected ? (
                      <div className="bg-slate-950 rounded-2xl border border-rose-500/40 p-6 sm:p-10 text-center space-y-5 shadow-inner">
                        <div className="w-16 h-16 mx-auto rounded-3xl bg-rose-500/15 border border-rose-400/40 flex items-center justify-center text-rose-400">
                          <AlertCircle className="w-9 h-9" />
                        </div>
                        <div className="space-y-2">
                          <Badge className="bg-rose-500/20 text-rose-300 font-black uppercase text-[10px] tracking-widest">
                            DOCUMENTS REJECTED BY ADMIN
                          </Badge>
                          <h3 className="text-xl sm:text-2xl font-black">आपके डॉक्यूमेंट रिजेक्ट हो गए हैं</h3>
                          <p className="text-xs sm:text-sm text-slate-400 max-w-sm mx-auto leading-relaxed">
                            कृपया अपने आधार कार्ड, पैन कार्ड, सर्टिफिकेट और जॉब प्रूफ सही से दोबारा अपलोड करके सबमिट करें।
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={resetActiveApplication}
                          className="btn-3d-primary w-full py-4 rounded-xl text-white text-xs font-black uppercase tracking-widest"
                        >
                          Re-Upload Documents
                        </button>
                      </div>
                    ) : !adminApproved ? (
                      <div className="bg-slate-950 rounded-2xl border border-amber-500/40 p-6 sm:p-10 text-center space-y-6 shadow-inner">
                        <div className="w-20 h-20 mx-auto rounded-[32px] bg-amber-500/15 border border-amber-400/40 flex items-center justify-center text-amber-400 shadow-lg">
                          <Clock className="w-10 h-10 animate-pulse" />
                        </div>
                        <div className="space-y-2">
                          <Badge className="bg-amber-500/20 text-amber-300 font-black uppercase text-[10px] tracking-widest mb-2">
                            SENT TO ADMIN • WAITING FOR APPROVAL
                          </Badge>
                          <h3 className="text-xl sm:text-2xl font-black italic-slant">
                            एडमिन अप्रूवल का इंतजार है
                          </h3>
                          <p className="text-xs sm:text-sm font-bold text-slate-200 mt-3 leading-relaxed max-w-md mx-auto">
                            आपके डॉक्यूमेंट और जॉब प्रूफ एडमिन के पास भेज दिए गए हैं। यदि एडमिन पहले अप्रूव न भी करें, तो{' '}
                            <strong className="text-amber-300">30 मिनट बाद अपने आप अप्रूवल</strong> होकर{' '}
                            <strong className="text-white">ट्रेनिंग फीस पेमेंट</strong> खुल जाएगा।
                          </p>
                          <div className="flex flex-wrap items-center justify-center gap-2 mt-3">
                            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-slate-900 border border-slate-700 text-xs font-mono font-bold text-sky-300">
                              <span>Application ID: {workerId}</span>
                            </div>
                            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-amber-500/15 border border-amber-400/40 text-xs font-mono font-black text-amber-300">
                              <Clock className="w-3.5 h-3.5" />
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
                        <div className="space-y-3">
                          <button
                            type="button"
                            onClick={handleCheckApproval}
                            disabled={checkingApproval}
                            className="btn-3d-primary w-full py-4 rounded-xl text-white text-xs font-black uppercase tracking-[0.2em] flex items-center justify-center gap-2"
                          >
                            {checkingApproval ? (
                              <Loader2 className="animate-spin w-5 h-5" />
                            ) : (
                              <>
                                <RefreshCw className="w-4 h-4" />
                                <span>Check Admin Approval Status</span>
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={resetActiveApplication}
                            className="w-full py-2.5 text-[11px] font-bold text-slate-400 hover:text-white transition"
                          >
                            Edit Submitted Documents
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-6">
                        <div className="flex items-center justify-center gap-2 bg-emerald-500/15 border border-emerald-500/40 px-4 py-3 rounded-2xl text-emerald-300 text-xs font-black uppercase tracking-wider">
                          <CheckCircle2 className="w-4 h-4 shrink-0" />
                          <span>Admin Approved! अब ट्रेनिंग फीस पेमेंट पूरा करें</span>
                        </div>

                        <div className="bg-slate-950 rounded-2xl border border-slate-800 p-6 sm:p-10 text-center relative overflow-hidden shadow-inner">
                          <Badge className="bg-blue-500/20 text-blue-300 border border-blue-400/30 font-black uppercase text-[10px] tracking-widest mb-3">
                            पेमेंट ट्रेनिंग फीस पेमेंट
                          </Badge>
                          <p className="text-xs font-black text-slate-300 uppercase tracking-widest mb-2">
                            TRAINING FEE PAYMENT • ट्रेनिंग फीस पेमेंट
                          </p>
                          <h3 className="text-5xl sm:text-6xl font-black text-white italic-slant">
                            ₹{trainingFeeAmount.toLocaleString()}
                          </h3>
                          <p className="text-xs text-blue-400 font-bold mt-4">
                            ट्रेनिंग फीस पेमेंट करते ही ट्रेनिंग मॉड्यूल तुरंत ओपन हो जाएंगे
                          </p>
                        </div>

                        <div className="grid grid-cols-3 gap-3">
                          <PayBtn icon={QrCode} label="UPI" active={paymentMethod === 'UPI'} onClick={() => setPaymentMethod('UPI')} />
                          <PayBtn icon={CreditCard} label="Card" active={paymentMethod === 'CARD'} onClick={() => setPaymentMethod('CARD')} />
                          <PayBtn icon={Landmark} label="NetBank" active={paymentMethod === 'NET'} onClick={() => setPaymentMethod('NET')} />
                        </div>

                        <button
                          type="button"
                          onClick={handlePayTrainingFee}
                          disabled={isSubmitting}
                          className="btn-3d-crimson w-full py-4 px-4 rounded-xl text-white text-xs sm:text-sm font-black uppercase tracking-[0.15em]"
                        >
                          {isSubmitting ? (
                            <Loader2 className="animate-spin h-5 w-5 mx-auto" />
                          ) : (
                            `ट्रेनिंग फीस पेमेंट करें (₹${trainingFeeAmount.toLocaleString()}) & ट्रेनिंग खोलें`
                          )}
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* STEP 5: MANDATORY VIDEO TRAINING */}
                {currentStep === 5 && (
                  <div className="space-y-6 animate-in slide-in-from-right-4 duration-500">
                    <div className="flex flex-wrap justify-between items-center gap-2 bg-emerald-500/10 border border-emerald-500/40 px-4 sm:px-5 py-4 rounded-2xl">
                      <div className="text-[10px] font-black text-emerald-300 uppercase tracking-widest">
                        ✅ ट्रेनिंग फीस पेमेंट सफल • ट्रेनिंग ओपन हो गई है
                      </div>
                      <span className="text-xs font-black text-white bg-emerald-600 px-3 py-1 rounded-full">
                        {watchedVideos.length} / 4 Done
                      </span>
                    </div>

                    <div className="space-y-3.5">
                      {TRAINING_MODULES.map((m, idx) => {
                        const isUnlocked = idx === 0 || watchedVideos.includes(TRAINING_MODULES[idx - 1].id);
                        const isDone = watchedVideos.includes(m.id);
                        return (
                          <div
                            key={m.id}
                            className={cn(
                              'p-4 rounded-2xl border flex items-center justify-between gap-4 transition',
                              isDone
                                ? 'bg-emerald-950/40 border-emerald-500/50'
                                : isUnlocked
                                ? 'bg-slate-950 border-slate-700'
                                : 'bg-slate-950/40 border-slate-800 opacity-60'
                            )}
                          >
                            <div className="flex items-center gap-3 sm:gap-4 min-w-0">
                              <div
                                className={cn(
                                  'w-10 h-10 rounded-xl flex items-center justify-center font-black text-xs shrink-0',
                                  isDone ? 'orb-3d-done' : 'bg-blue-600/20 text-blue-400'
                                )}
                              >
                                {isDone ? '✓' : `0${m.id}`}
                              </div>
                              <div className="min-w-0">
                                <p className="text-xs sm:text-sm font-bold text-white leading-tight">{m.title}</p>
                                <p className="text-[10px] text-slate-500 mt-1 uppercase tracking-widest">{m.duration}</p>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => isUnlocked && setActiveVideoIdx(idx)}
                              className={cn(
                                'px-4 py-2 rounded-xl text-[10px] font-black uppercase transition shrink-0',
                                isDone
                                  ? 'bg-slate-800 text-emerald-400'
                                  : isUnlocked
                                  ? 'btn-3d-primary text-white'
                                  : 'bg-slate-800 text-slate-600'
                              )}
                            >
                              {isDone ? 'Rewatch' : 'Watch'}
                            </button>
                          </div>
                        );
                      })}
                    </div>

                    <div
                      className={cn(
                        'bg-slate-950 p-5 sm:p-6 rounded-2xl border border-slate-800 space-y-4 transition',
                        watchedVideos.length < 4 && 'opacity-50 pointer-events-none'
                      )}
                    >
                      <div className="flex flex-wrap justify-between items-center gap-2">
                        <Label className="text-amber-300 font-black">Training Declaration *</Label>
                        <div className="flex flex-wrap gap-1.5">
                          {['Done', 'Training Complete', 'ट्रेनिंग पूरा हो गया'].map((preset) => (
                            <button
                              key={preset}
                              type="button"
                              onClick={() => form.setValue('trainingDeclaration', preset, { shouldDirty: true })}
                              className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] font-bold text-emerald-300 transition cursor-pointer"
                            >
                              {preset}
                            </button>
                          ))}
                        </div>
                      </div>
                      <p className="text-xs font-bold text-slate-300 leading-relaxed">
                        शॉर्ट में या पूरा लिखें (जैसे: <strong className="text-white">Done</strong>,{' '}
                        <strong className="text-white">OK</strong>,{' '}
                        <strong className="text-white">Complete</strong>, या{' '}
                        <strong className="text-white">मैं ट्रेनिंग पूरा कर चुका हूं</strong>)
                      </p>
                      <Input
                        {...form.register('trainingDeclaration')}
                        placeholder="शॉर्ट में लिखें (जैसे: Done / OK / पूरा हो गया)..."
                        className="input-3d-dark h-12 text-base font-bold text-white"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={finalizeEnrollment}
                      disabled={isSubmitting || watchedVideos.length < 4}
                      className="btn-3d-emerald w-full py-4 rounded-xl text-white text-xs sm:text-sm font-black uppercase tracking-[0.2em] flex items-center justify-center"
                    >
                      {isSubmitting ? (
                        <Loader2 className="animate-spin h-6 w-6" />
                      ) : (
                        'Complete Training & Verify Dashboard'
                      )}
                    </button>
                  </div>
                )}

                {/* STEP 6: VERIFIED & AUTO-OPEN DASHBOARD */}
                {currentStep === 6 && (
                  <div className="text-center space-y-8 animate-in zoom-in-95 duration-700 p-4 sm:p-8">
                    <div className="w-20 h-20 mx-auto rounded-[32px] bg-emerald-100 text-emerald-600 flex items-center justify-center shadow-xl rotate-12">
                      <BadgeCheck className="w-12 h-12" />
                    </div>
                    <div className="space-y-2">
                      <Badge className="bg-emerald-500/20 text-emerald-400 border-none uppercase text-[10px] tracking-widest">
                        VERIFIED • OPENING DASHBOARD
                      </Badge>
                      <h2 className="text-2xl sm:text-4xl font-black italic-slant">
                        बधाई हो! आपका अकाउंट वेरीफाई हो गया है
                      </h2>
                      <p className="text-xs sm:text-sm text-slate-400">
                        आपका यूजर डैशबोर्ड अपने आप खुल रहा है — वहां आप अपना बैंक अकाउंट भी जोड़ सकते हैं।
                      </p>
                    </div>
                    <div className="bg-slate-950 rounded-[32px] border border-slate-800 p-6 sm:p-8 max-w-sm mx-auto text-left space-y-3 shadow-inner">
                      <div className="flex justify-between text-xs">
                        <span className="text-slate-500">Partner:</span>
                        <span className="font-bold text-white uppercase">
                          {form.getValues('fullName') || liveCandidate?.name || 'Verified Partner'}
                        </span>
                      </div>
                      <div className="flex justify-between text-xs">
                        <span className="text-slate-500">Worker ID:</span>
                        <span className="font-mono font-bold text-blue-400">{workerId}</span>
                      </div>
                      <div className="flex justify-between text-xs">
                        <span className="text-slate-500">Status:</span>
                        <span className="font-bold text-emerald-400">Verified & Active</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => router.push('/candidate/dashboard')}
                      className="btn-3d-primary w-full py-4 sm:py-5 rounded-2xl text-white text-xs sm:text-sm font-black uppercase tracking-[0.3em] shadow-3xl"
                    >
                      OPEN USER DASHBOARD NOW
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </main>

      {activeVideoIdx !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="card-3d-dark max-w-xl w-full rounded-3xl overflow-hidden border border-slate-700 text-white">
            <div className="px-6 py-4 border-b border-slate-800 flex justify-between items-center bg-slate-950">
              <div>
                <p className="text-[10px] font-black text-blue-400 uppercase tracking-widest">
                  MODULE 0{activeVideoIdx + 1}
                </p>
                <h3 className="text-sm font-black text-white uppercase">{TRAINING_MODULES[activeVideoIdx].title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveVideoIdx(null)}
                className="p-2 rounded-xl hover:bg-slate-800 transition-colors"
              >
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            <div className="p-6 space-y-6">
              <div className="aspect-video bg-gradient-to-br from-indigo-950 to-slate-900 rounded-2xl flex flex-col items-center justify-center text-center p-8 border border-slate-800 shadow-inner">
                <div className="w-16 h-16 rounded-full orb-3d-active flex items-center justify-center text-white mb-4">
                  <Play className="w-8 h-8 fill-current ml-1" />
                </div>
                <p className="text-xs text-slate-300 leading-relaxed max-w-xs">
                  {TRAINING_MODULES[activeVideoIdx].desc}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleVideoWatch(TRAINING_MODULES[activeVideoIdx].id)}
                className="btn-3d-emerald w-full py-3.5 rounded-xl text-white text-xs font-black uppercase tracking-widest flex items-center justify-center gap-2"
              >
                <CheckSquare className="w-4 h-4" />{' '}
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
      <Label className="text-[11px] font-black uppercase tracking-wider text-slate-200 ml-1">{label}</Label>
      <Input
        {...form.register(name)}
        type={type}
        placeholder={placeholder}
        className={cn(
          'h-12 input-3d-dark text-base font-bold tracking-wide text-white placeholder:text-slate-400',
          errorMessage && 'ring-1 ring-rose-500'
        )}
      />
      {errorMessage ? (
        <p className="text-[11px] font-bold text-rose-400 ml-1">{String(errorMessage)}</p>
      ) : null}
    </div>
  );
}

function FormSelect({ label, name, options, form }: any) {
  return (
    <div className="space-y-1.5">
      <Label className="text-[11px] font-black uppercase tracking-wider text-slate-200 ml-1">{label}</Label>
      <Select value={form.watch(name)} onValueChange={(v) => form.setValue(name, v)}>
        <SelectTrigger className="input-3d-dark h-12 text-base font-bold text-white">
          <SelectValue />
        </SelectTrigger>
        <SelectContent className="bg-slate-900 text-white font-bold border-slate-700">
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
        'p-4 bg-slate-950 border-2 border-dashed rounded-2xl flex flex-col items-center justify-center text-center gap-2 cursor-pointer transition relative overflow-hidden h-32',
        url ? 'border-emerald-500/40' : 'border-slate-800 hover:border-blue-500/50'
      )}
    >
      {url ? (
        <>
          {!isPdf && <Image src={url} alt={label} fill className="object-cover opacity-60" unoptimized />}
          <CheckCircle2 className="w-6 h-6 text-emerald-400 relative z-10" />
          <p className="text-[9px] font-black text-emerald-300 uppercase relative z-10 px-2">
            {isPdf ? 'PDF Uploaded' : label}
          </p>
        </>
      ) : uploading ? (
        <Loader2 className="w-6 h-6 animate-spin text-blue-400" />
      ) : (
        <>
          <Upload className="w-6 h-6 text-slate-600" />
          <p className="text-[9px] font-black text-slate-400 uppercase px-2">{label}</p>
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
        'p-3 rounded-xl border flex flex-col items-center gap-1 transition',
        active ? 'bg-blue-600/20 border-blue-500 text-white' : 'bg-slate-950 border-slate-800 text-slate-500'
      )}
    >
      <Icon className="w-5 h-5" />
      <span className="text-[9px] font-black uppercase">{label}</span>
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
