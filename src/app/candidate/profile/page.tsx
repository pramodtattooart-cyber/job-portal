
'use client';

import { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { 
  User, 
  Mail, 
  Phone, 
  MapPin, 
  Briefcase, 
  GraduationCap, 
  Calendar, 
  ShieldCheck, 
  Camera,
  Save,
  CheckCircle2,
  Loader2,
  Upload,
  Sparkles,
  Zap,
  Globe,
  Award,
  Star,
  Diamond
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useUser, useFirestore, useStorage, useDoc } from '@/firebase';
import { doc, setDoc } from 'firebase/firestore';
import { uploadMediaFile } from '@/lib/upload-media';
import { cn } from '@/lib/utils';
import { Textarea } from '@/components/ui/textarea';

export default function CandidateProfilePage() {
  const { user } = useUser();
  const db = useFirestore();
  const storage = useStorage();
  const { toast } = useToast();
  
  const { data: profile, loading: profileLoading } = useDoc<any>(db && user ? doc(db, 'candidates', user.uid) : null);

  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isClient, setIsClient] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    email: '',
    dob: '',
    gender: 'male',
    education: 'graduate',
    passingYear: '',
    experience: 'Fresher',
    skills: '',
    address: '',
    city: '',
    state: '',
    pincode: '',
    summary: '',
    linkedin: '',
    portfolio: ''
  });

  useEffect(() => {
    setIsClient(true);
    if (profile) {
      setFormData({
        name: profile.name || '',
        phone: profile.phone || '',
        email: profile.email || '',
        dob: profile.dob || '',
        gender: profile.gender || 'male',
        education: profile.education || 'graduate',
        passingYear: profile.passingYear || '',
        experience: profile.experience || 'Fresher',
        skills: profile.skills || '',
        address: profile.address || '',
        city: profile.city || '',
        state: profile.state || '',
        pincode: profile.pincode || '',
        summary: profile.summary || 'Aspiring professional ready to contribute to activation drives.',
        linkedin: profile.linkedin || '',
        portfolio: profile.portfolio || ''
      });
    } else if (user) {
        setFormData(prev => ({
            ...prev,
            name: user.displayName || '',
            email: user.email || '',
        }));
    }
  }, [profile, user]);

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user || !db) return;

    setIsUploading(true);
    try {
      const downloadUrl = await uploadMediaFile(
        storage,
        `profiles/${user.uid}/avatar.jpg`,
        file,
        { maxDimension: 500, quality: 0.7 }
      );
      await setDoc(doc(db, 'candidates', user.uid), { selfieUrl: downloadUrl }, { merge: true });
      toast({ title: "Avatar Synchronized!", description: "Profile photo saved successfully." });
    } catch (err) {
      console.error('Profile avatar upload error:', err);
      toast({
        title: "Upload Fault",
        description: err instanceof Error ? err.message : "Could not upload profile photo.",
        variant: "destructive",
      });
    } finally {
      setIsUploading(false);
      e.target.value = '';
    }
  };

  const handleSaveProfile = async () => {
    if (!user || !db) return;
    setIsSaving(true);
    try {
      await setDoc(doc(db, 'candidates', user.uid), {
        ...formData,
        updatedAt: new Date().toISOString()
      }, { merge: true });
      toast({ title: "Profile Synchronized", description: "Your records have been updated globally." });
    } catch (err) {
      console.error('Error saving candidate profile:', err);
      toast({ title: "Sync Failed", description: "Could not save profile details.", variant: "destructive" });
    } finally {
      setIsSaving(false);
    }
  };

  if (!isClient || profileLoading) {
    return (
      <div className="flex flex-col items-center justify-center h-[80vh] gap-6">
        <Loader2 className="h-16 w-16 animate-spin text-indigo-600" />
        <p className="text-[12px] font-black uppercase tracking-[0.5em] text-slate-400">Synchronizing Hub Nodes...</p>
      </div>
    );
  }

  return (
    <div className="space-y-12 pb-20 max-w-7xl mx-auto">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-8">
        <div className="space-y-2">
           <div className="flex items-center gap-3">
              <Badge className="bg-indigo-600 text-white border-none px-4 py-1 rounded-full font-black text-[10px] uppercase tracking-[0.3em] shadow-xl shadow-indigo-600/20">Official Portal Identity</Badge>
              <Badge className="bg-emerald-500 text-white border-none px-4 py-1 rounded-full font-black text-[10px] uppercase tracking-[0.3em]">Cloud Active</Badge>
           </div>
           <h2 className="text-6xl font-black text-slate-900 tracking-tighter uppercase leading-[0.85]">Professional <br/> Hub Command.</h2>
           <p className="text-slate-500 font-medium text-lg">Manage your master identity and career trajectory from this node.</p>
        </div>
        <Card className="bg-white p-8 rounded-[48px] shadow-2xl border-none flex items-center gap-8 group hover:scale-105 transition-transform duration-500">
            <div className="text-right">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">KYC Status</p>
                <p className={cn(
                    "text-2xl font-black uppercase",
                    profile?.kycStatus === 'Verified' ? "text-emerald-600" : "text-amber-600"
                )}>{profile?.kycStatus || 'In Process'}</p>
            </div>
            <div className={cn(
                "h-16 w-16 rounded-[24px] flex items-center justify-center shadow-lg transition-transform group-hover:rotate-12",
                profile?.kycStatus === 'Verified' ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"
            )}>
                {profile?.kycStatus === 'Verified' ? <CheckCircle2 className="h-8 w-8" /> : <ShieldCheck className="h-8 w-8" />}
            </div>
        </Card>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
        <div className="lg:col-span-4 space-y-8">
          <Card className="border-none shadow-3xl rounded-[64px] overflow-hidden bg-white relative">
            <div className="h-4 bg-indigo-600"></div>
            <CardContent className="p-16 text-center space-y-10">
              <div className="relative inline-block group">
                <Avatar className="h-48 w-48 border-[12px] border-slate-50 shadow-3xl transition-transform group-hover:scale-105 duration-700 bg-slate-100">
                  <AvatarImage src={profile?.selfieUrl || user?.photoURL || `https://picsum.photos/seed/${user?.uid}/400/400`} />
                  <AvatarFallback className="text-4xl font-black text-slate-300">U</AvatarFallback>
                </Avatar>
                <button 
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isUploading}
                  className="absolute bottom-4 right-4 bg-indigo-600 p-4 rounded-[28px] border-4 border-white text-white shadow-3xl hover:bg-black transition-all active:scale-90 z-10"
                >
                  {isUploading ? <Loader2 className="h-6 w-6 animate-spin" /> : <Camera className="h-6 w-6" />}
                </button>
                <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handlePhotoUpload} />
              </div>
              
              <div className="space-y-3">
                <h3 className="text-4xl font-black text-slate-900 uppercase tracking-tighter leading-none">{formData.name || 'Anonymous Node'}</h3>
                <p className="text-[12px] font-black text-indigo-600 uppercase tracking-[0.5em] pt-2">Node ID: {profile?.candidateId || 'JC-ASSIGNING'}</p>
              </div>

              <div className="p-8 bg-slate-50 rounded-[40px] border-4 border-white shadow-inner space-y-4">
                 <div className="flex justify-between items-center text-[10px] font-black uppercase text-slate-400 tracking-widest px-2">
                    <span>Node Integration</span>
                    <span className="text-indigo-600">{profile?.trainingProgress || 40}% Complete</span>
                 </div>
                 <div className="h-3 w-full bg-white rounded-full overflow-hidden shadow-sm">
                    <div className="h-full bg-gradient-to-r from-indigo-600 to-blue-500 transition-all duration-1000" style={{ width: `${profile?.trainingProgress || 40}%` }}></div>
                 </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-none shadow-xl rounded-[48px] bg-[#0a0f1e] text-white p-12 relative overflow-hidden group">
             <Zap className="h-14 w-14 text-indigo-400 mb-8 animate-pulse" />
             <h4 className="text-3xl font-black uppercase tracking-tight leading-none">Security <br/> Protocol</h4>
             <p className="text-slate-400 text-sm mt-6 font-medium leading-relaxed uppercase tracking-tighter">Your professional data is encrypted and sequestered in a private cloud environment. Unauthorized access is blocked by biometrics.</p>
             <Diamond className="absolute -right-12 -bottom-12 h-64 w-64 opacity-5 rotate-12 transition-transform group-hover:scale-110 duration-1000" />
          </Card>
        </div>

        <div className="lg:col-span-8 space-y-10">
           <Card className="border-none shadow-sm rounded-[64px] overflow-hidden bg-white">
              <CardHeader className="p-16 pb-0 flex flex-row items-center gap-8">
                 <div className="bg-indigo-50 p-6 rounded-[32px] text-indigo-600 shadow-sm"><User className="h-10 w-10" /></div>
                 <div>
                    <CardTitle className="text-3xl font-black text-slate-900 uppercase tracking-tight">Identity Records</CardTitle>
                    <CardDescription className="text-xs font-bold text-slate-400 uppercase tracking-[0.3em] mt-2">Core identification data nodes</CardDescription>
                 </div>
              </CardHeader>
              <CardContent className="p-16 space-y-10">
                 <div className="grid md:grid-cols-2 gap-12">
                    <div className="space-y-4">
                       <Label className="text-[11px] font-black uppercase tracking-widest text-slate-400 ml-2">Master Name Node</Label>
                       <Input value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="h-18 bg-slate-50 border-none font-black text-xl rounded-3xl px-8 shadow-inner" />
                    </div>
                    <div className="space-y-4">
                       <Label className="text-[11px] font-black uppercase tracking-widest text-slate-400 ml-2">Contact Frequency (Mobile)</Label>
                       <Input value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} className="h-18 bg-slate-50 border-none font-black text-xl rounded-3xl px-8 shadow-inner" />
                    </div>
                    <div className="space-y-4">
                       <Label className="text-[11px] font-black uppercase tracking-widest text-slate-400 ml-2">Digital Signal (Email)</Label>
                       <Input value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} className="h-18 bg-slate-50 border-none font-bold text-lg rounded-3xl px-8 shadow-inner" />
                    </div>
                    <div className="grid grid-cols-2 gap-8">
                       <div className="space-y-4">
                          <Label className="text-[11px] font-black uppercase tracking-widest text-slate-400 ml-2">Inception Date</Label>
                          <Input type="date" value={formData.dob} onChange={e => setFormData({...formData, dob: e.target.value})} className="h-18 bg-slate-50 border-none font-bold rounded-3xl px-8" />
                       </div>
                       <div className="space-y-4">
                          <Label className="text-[11px] font-black uppercase tracking-widest text-slate-400 ml-2">Gender Node</Label>
                          <Select value={formData.gender} onValueChange={v => setFormData({...formData, gender: v})}>
                             <SelectTrigger className="h-18 bg-slate-50 border-none font-bold rounded-3xl px-8 shadow-inner"><SelectValue /></SelectTrigger>
                             <SelectContent className="rounded-3xl shadow-3xl border-none">
                                <SelectItem value="male">Male Node</SelectItem>
                                <SelectItem value="female">Female Node</SelectItem>
                                <SelectItem value="other">Diverse Node</SelectItem>
                             </SelectContent>
                          </Select>
                       </div>
                    </div>
                 </div>
                 <div className="space-y-4">
                    <Label className="text-[11px] font-black uppercase tracking-widest text-slate-400 ml-2">Professional Summary Payload</Label>
                    <Textarea value={formData.summary} onChange={e => setFormData({...formData, summary: e.target.value})} className="min-h-[160px] bg-slate-50 border-none rounded-[40px] p-10 font-medium text-lg leading-relaxed shadow-inner" />
                 </div>
              </CardContent>
           </Card>

           <Card className="border-none shadow-sm rounded-[64px] overflow-hidden bg-white">
              <CardHeader className="p-16 pb-0 flex flex-row items-center gap-8">
                 <div className="bg-emerald-50 p-6 rounded-[32px] text-emerald-600 shadow-sm"><Briefcase className="h-10 w-10" /></div>
                 <div>
                    <CardTitle className="text-3xl font-black text-slate-900 uppercase tracking-tight">Skill Matrix</CardTitle>
                    <CardDescription className="text-xs font-bold text-slate-400 uppercase tracking-[0.3em] mt-2">Professional experience and tools</CardDescription>
                 </div>
              </CardHeader>
              <CardContent className="p-16 space-y-12">
                 <div className="grid md:grid-cols-2 gap-12">
                    <div className="space-y-4">
                       <Label className="text-[11px] font-black uppercase tracking-widest text-slate-400 ml-2">Years of Field Ops</Label>
                       <Input value={formData.experience} onChange={e => setFormData({...formData, experience: e.target.value})} className="h-18 bg-slate-50 border-none font-black text-xl rounded-3xl px-8 shadow-inner" />
                    </div>
                    <div className="space-y-4">
                       <Label className="text-[11px] font-black uppercase tracking-widest text-slate-400 ml-2">Master Toolset (Skills)</Label>
                       <Input value={formData.skills} onChange={e => setFormData({...formData, skills: e.target.value})} placeholder="e.g. Sales, CRM, Excel, Leadership" className="h-18 bg-slate-50 border-none font-black text-xl rounded-3xl px-8 shadow-inner" />
                    </div>
                 </div>
                 <div className="grid md:grid-cols-2 gap-12">
                    <div className="space-y-4">
                       <Label className="text-[11px] font-black uppercase tracking-widest text-slate-400 ml-2">LinkedIn Portal URL</Label>
                       <div className="relative group">
                          <Globe className="absolute left-6 top-1/2 -translate-y-1/2 h-6 w-6 text-slate-300" />
                          <Input value={formData.linkedin} onChange={e => setFormData({...formData, linkedin: e.target.value})} className="h-18 bg-slate-50 border-none pl-16 font-bold rounded-3xl" />
                       </div>
                    </div>
                    <div className="space-y-4">
                       <Label className="text-[11px] font-black uppercase tracking-widest text-slate-400 ml-2">Portfolio Node URL</Label>
                       <div className="relative group">
                          <Award className="absolute left-6 top-1/2 -translate-y-1/2 h-6 w-6 text-slate-300" />
                          <Input value={formData.portfolio} onChange={e => setFormData({...formData, portfolio: e.target.value})} className="h-18 bg-slate-50 border-none pl-16 font-bold rounded-3xl" />
                       </div>
                    </div>
                 </div>
              </CardContent>
           </Card>

           <Button 
              onClick={handleSaveProfile}
              disabled={isSaving}
              className="w-full h-24 bg-indigo-600 hover:bg-indigo-700 text-white font-black uppercase tracking-[0.5em] text-2xl rounded-[40px] shadow-3xl transition-all active:scale-95"
           >
              {isSaving ? <Loader2 className="animate-spin h-10 w-10" /> : <><Save className="mr-4 h-8 w-8" /> Synchronize Command Node</>}
           </Button>
        </div>
      </div>
    </div>
  );
}
