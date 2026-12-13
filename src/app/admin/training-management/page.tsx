
'use client';

import { useState, useRef, useEffect } from 'react';
import { useFirestore, useCollection, useUser, useStorage } from '@/firebase';
import { collection, addDoc, doc, deleteDoc, query, orderBy } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { 
  PlayCircle, 
  Video, 
  Plus, 
  Trash2, 
  MonitorPlay, 
  Save, 
  Loader2, 
  Award,
  FileText,
  Zap,
  Sparkles,
  ChevronRight,
  ShieldCheck,
  Search,
  ExternalLink,
  Upload,
  Radio,
  Youtube,
  CloudUpload,
  Diamond,
  CheckCircle2
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { Textarea } from '@/components/ui/textarea';

export default function TrainingManagementCenter() {
  const { user } = useUser();
  const db = useFirestore();
  const storage = useStorage();
  const { toast } = useToast();
  
  const { data: courses, loading } = useCollection<any>(
    db && user ? query(collection(db, 'training_courses'), orderBy('createdAt', 'desc')) : null
  );

  const [saving, setSaving] = useState(false);
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [videoPreview, setVideoPreview] = useState<string | null>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    videoUrl: '',
    pdfUrl: '',
    category: 'Master Class',
    type: 'youtube' as 'youtube' | 'upload'
  });

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !storage) return;

    if (file.size > 100 * 1024 * 1024) { // 100MB Limit
        toast({ title: "File Too Large", description: "Maximum video size is 100MB.", variant: "destructive" });
        return;
    }

    setUploadingVideo(true);
    const fileRef = ref(storage, `training-videos/${Date.now()}_${file.name}`);
    
    try {
        const snapshot = await uploadBytes(fileRef, file);
        const downloadUrl = await getDownloadURL(snapshot.ref);
        setFormData({ ...formData, videoUrl: downloadUrl, type: 'upload' });
        setVideoPreview(downloadUrl);
        toast({ title: "Video Captured!", description: "High-speed node synchronized with cloud storage." });
    } catch (err) {
        console.error('Training video upload error:', err);
        toast({ title: "Upload Fault", variant: "destructive" });
    } finally {
        setUploadingVideo(false);
    }
  };

  const handleCreateCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!db) return;
    
    if (!formData.videoUrl) {
        toast({ title: "Signal Missing", description: "Please provide a YouTube link or upload a video file.", variant: "destructive" });
        return;
    }

    setSaving(true);
    addDoc(collection(db, 'training_courses'), {
        ...formData,
        createdAt: new Date().toISOString()
    })
    .then(() => {
        toast({ title: "Curriculum Live!", description: "Lesson node broadcasted to all worker profiles." });
        setFormData({ title: '', description: '', videoUrl: '', pdfUrl: '', category: 'Master Class', type: 'youtube' });
        setVideoPreview(null);
        if (videoInputRef.current) videoInputRef.current.value = '';
    })
    .catch((err) => {
        console.error('Error creating training course:', err);
        toast({ title: "Sync Fault", variant: "destructive" });
    })
    .finally(() => setSaving(false));
  };

  const handleDelete = (id: string) => {
    if (!db) return;
    deleteDoc(doc(db, 'training_courses', id))
      .then(() => {
        toast({ title: "Node Purged", variant: "destructive" });
      })
      .catch((err) => {
        console.error('Error deleting training course:', err);
        toast({ title: "Delete Failed", variant: "destructive" });
      });
  };

  return (
    <div className="space-y-12 pb-24 max-w-7xl mx-auto animate-in fade-in duration-700">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-8 bg-[#020617] p-12 lg:p-16 rounded-[64px] shadow-4xl overflow-hidden relative group">
        <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_top_right,_rgba(244,63,94,0.15),_transparent_50%)]"></div>
        <div className="relative z-10 space-y-4">
           <Badge className="bg-rose-600 text-white border-none px-5 py-1.5 rounded-full font-black text-[10px] uppercase tracking-[0.3em] shadow-2xl">
              Training Video Hub
           </Badge>
           <h1 className="text-5xl lg:text-7xl font-black text-white tracking-tighter uppercase leading-[0.85]">Broadcast <br/> <span className="text-rose-600">Matrix.</span></h1>
           <p className="text-slate-400 font-medium text-lg max-w-xl">Upload lesson nodes or link YouTube signals to scale your workforce knowledge.</p>
        </div>
        <div className="relative z-10 flex items-center gap-4 bg-white/5 p-6 rounded-3xl border border-white/10 backdrop-blur-md">
            <div className="text-right">
                <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Active Lessons</p>
                <p className="text-2xl font-black text-rose-500">{courses?.length || 0}</p>
            </div>
            <MonitorPlay className="h-10 w-10 text-rose-600 animate-pulse" />
        </div>
      </header>

      <div className="grid lg:grid-cols-12 gap-10">
        <div className="lg:col-span-12">
           <Card className="border-none shadow-3xl rounded-[56px] bg-white overflow-hidden p-8 lg:p-16 relative">
              <div className="absolute top-0 right-0 p-12 opacity-5"><Video className="h-40 w-40 text-rose-600 rotate-12" /></div>
              
              <div className="relative z-10 space-y-12">
                 <div className="flex items-center gap-6">
                    <div className="h-14 w-14 bg-rose-600 rounded-[22px] flex items-center justify-center text-white shadow-xl rotate-12"><Plus className="h-8 w-8" /></div>
                    <div>
                       <h3 className="text-3xl font-black text-slate-900 uppercase tracking-tighter">Initialize Lesson Node</h3>
                       <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">Upload files or add links for network sync</p>
                    </div>
                 </div>

                 <form onSubmit={handleCreateCourse} className="space-y-10">
                    <div className="grid md:grid-cols-2 gap-12">
                       <div className="space-y-8">
                          <div className="space-y-3">
                             <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-2">Lesson Nomenclature *</Label>
                             <Input required value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} placeholder="e.g. Master Class: Digital Onboarding" className="h-16 bg-slate-50 border-none font-bold rounded-2xl px-6 shadow-inner text-lg" />
                          </div>

                          <div className="space-y-3">
                             <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-2">Video Signal Source</Label>
                             <div className="flex gap-4 p-2 bg-slate-50 rounded-[24px]">
                                <button type="button" onClick={() => setFormData({...formData, type: 'youtube'})} className={cn("flex-1 h-12 rounded-xl font-black uppercase text-[9px] tracking-widest transition-all", formData.type === 'youtube' ? "bg-white text-rose-600 shadow-sm" : "text-slate-400 hover:text-slate-600")}>
                                    <Youtube className="inline-block mr-2 h-3.5 w-3.5" /> YouTube Link
                                </button>
                                <button type="button" onClick={() => setFormData({...formData, type: 'upload'})} className={cn("flex-1 h-12 rounded-xl font-black uppercase text-[9px] tracking-widest transition-all", formData.type === 'upload' ? "bg-white text-rose-600 shadow-sm" : "text-slate-400 hover:text-slate-600")}>
                                    <CloudUpload className="inline-block mr-2 h-3.5 w-3.5" /> Direct Upload
                                </button>
                             </div>
                          </div>

                          {formData.type === 'youtube' ? (
                            <div className="space-y-3 animate-in slide-in-from-left-4 duration-500">
                                <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-2">YouTube URL Tunnel</Label>
                                <div className="relative group">
                                    <Youtube className="absolute left-6 top-1/2 -translate-y-1/2 h-6 w-6 text-red-500 group-focus-within:animate-pulse" />
                                    <Input required={formData.type === 'youtube'} value={formData.videoUrl} onChange={e => setFormData({...formData, videoUrl: e.target.value})} placeholder="https://www.youtube.com/watch?v=..." className="h-16 pl-16 bg-slate-50 border-none font-bold rounded-2xl shadow-inner" />
                                </div>
                            </div>
                          ) : (
                            <div className="space-y-3 animate-in slide-in-from-left-4 duration-500">
                                <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-2">Video File (.mp4) *</Label>
                                <div 
                                  onClick={() => !uploadingVideo && videoInputRef.current?.click()}
                                  className={cn(
                                      "h-16 bg-slate-50 border-4 border-dashed rounded-2xl flex items-center justify-center cursor-pointer transition-all group overflow-hidden relative",
                                      formData.videoUrl && formData.type === 'upload' ? "border-emerald-200 bg-emerald-50" : "border-slate-200 hover:bg-rose-50 hover:border-rose-200"
                                  )}
                                >
                                   {uploadingVideo ? (
                                       <div className="flex items-center gap-3"><Loader2 className="animate-spin h-5 w-5 text-rose-600" /><span className="text-[10px] font-black text-rose-600 uppercase">Syncing Node...</span></div>
                                   ) : formData.videoUrl && formData.type === 'upload' ? (
                                       <div className="flex items-center gap-3 text-emerald-600"><CheckCircle2 className="h-5 w-5" /><span className="text-[10px] font-black uppercase">Signal Captured</span></div>
                                   ) : (
                                       <div className="flex items-center gap-3 text-slate-400"><Upload className="h-5 w-5 group-hover:scale-110 transition-transform" /><span className="text-[10px] font-black uppercase">Click to Select Node</span></div>
                                   )}
                                   <input ref={videoInputRef} type="file" className="hidden" accept="video/mp4,video/x-m4v,video/*" onChange={handleFileChange} />
                                </div>
                            </div>
                          )}
                       </div>

                       <div className="space-y-8">
                          <div className="space-y-3">
                             <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-2">Curriculum Objectives</Label>
                             <Textarea required value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} placeholder="Describe the lesson payload..." className="min-h-[140px] bg-slate-50 border-none rounded-[32px] p-8 font-medium text-lg leading-relaxed shadow-inner" />
                          </div>

                          <div className="grid grid-cols-2 gap-6">
                             <div className="space-y-3">
                                <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-2">Asset Node (PDF)</Label>
                                <Input value={formData.pdfUrl} onChange={e => setFormData({...formData, pdfUrl: e.target.value})} placeholder="Signal link" className="h-14 bg-slate-50 border-none font-bold rounded-2xl px-6" />
                             </div>
                             <div className="space-y-3">
                                <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-2">Tier Level</Label>
                                <Input value={formData.category} onChange={e => setFormData({...formData, category: e.target.value})} className="h-14 bg-slate-50 border-none font-black text-xs uppercase tracking-widest rounded-2xl px-6" />
                             </div>
                          </div>
                       </div>
                    </div>

                    <Button disabled={saving || uploadingVideo} className="w-full h-24 bg-rose-600 hover:bg-rose-700 text-white font-black uppercase tracking-[0.4em] text-2xl rounded-[40px] shadow-4xl shadow-rose-900/40 transition-all active:scale-95 group">
                        {saving ? <Loader2 className="animate-spin h-10 w-10" /> : <><Zap className="mr-5 h-10 w-10 transition-transform group-hover:scale-125" /> Broadcast to Grid</>}
                    </Button>
                 </form>
              </div>
           </Card>
        </div>

        <div className="lg:col-span-12 space-y-8">
            <div className="flex items-center justify-between px-8">
                <div className="flex items-center gap-4">
                    <div className="bg-slate-900 p-3 rounded-xl text-white shadow-lg"><MonitorPlay className="h-6 w-6" /></div>
                    <h4 className="text-2xl font-black text-slate-900 uppercase tracking-tighter">Production Grid</h4>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-10">
                {loading ? (
                    [1,2,3].map(i => <div key={i} className="h-96 bg-slate-100 rounded-[56px] animate-pulse"></div>)
                ) : courses?.length === 0 ? (
                    <div className="col-span-full py-20 text-center space-y-4">
                        <p className="text-slate-300 font-black uppercase text-sm tracking-[0.5em]">No signals detected in current grid.</p>
                    </div>
                ) : courses?.map((c: any) => (
                    <Card key={c.id} className="border-none shadow-sm bg-white rounded-[56px] overflow-hidden group hover:shadow-3xl transition-all duration-700">
                        <div className="relative aspect-video bg-slate-900 overflow-hidden">
                            <img 
                              src={c.type === 'youtube' 
                                ? `https://img.youtube.com/vi/${c.videoUrl?.split('/').pop()?.split('?')[0] || ''}/hqdefault.jpg`
                                : "https://picsum.photos/seed/vid/600/400"
                              } 
                              className="w-full h-full object-cover opacity-60 group-hover:scale-110 transition-transform duration-1000" 
                              alt="" 
                            />
                            <div className="absolute inset-0 flex items-center justify-center">
                                <div className="h-20 w-20 bg-white rounded-full flex items-center justify-center text-rose-600 shadow-4xl group-hover:scale-110 transition-transform">
                                    <PlayCircle className="h-10 w-10 ml-1" />
                                </div>
                            </div>
                            <div className="absolute top-6 right-6">
                                <Badge className="bg-black/60 text-white backdrop-blur-md border-none uppercase text-[8px] font-black tracking-widest">{c.type || 'Node'}</Badge>
                            </div>
                        </div>
                        <CardContent className="p-10 space-y-6">
                            <div className="space-y-4">
                               <Badge className="bg-rose-50 text-rose-600 border-none uppercase text-[9px] font-black px-3 tracking-widest">{c.category}</Badge>
                               <h3 className="text-2xl font-black text-slate-900 uppercase tracking-tighter leading-none line-clamp-1">{c.title}</h3>
                               <p className="text-sm font-medium text-slate-500 line-clamp-2 leading-relaxed">&quot;{c.description}&quot;</p>
                            </div>
                        </CardContent>
                        <CardFooter className="p-10 pt-0 flex gap-4">
                            <Button variant="ghost" size="icon" onClick={() => handleDelete(c.id)} className="h-14 w-14 rounded-2xl text-slate-300 hover:bg-red-50 hover:text-red-600 border-2 border-transparent transition-all">
                                <Trash2 className="h-6 w-6" />
                            </Button>
                            <Button variant="outline" className="flex-1 h-14 rounded-[22px] border-4 border-slate-50 font-black uppercase text-[10px] tracking-widest hover:bg-slate-50 transition-all flex items-center justify-center gap-3">
                                <ExternalLink className="h-4 w-4 text-blue-600" /> Audit Node
                            </Button>
                        </CardFooter>
                    </Card>
                ))}
            </div>
        </div>
      </div>
    </div>
  );
}
