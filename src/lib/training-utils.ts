export type TrainingAudienceRole = 'all' | 'user' | 'agent' | 'vendor';

export interface TrainingCourseItem {
  id: string;
  title: string;
  description?: string;
  videoUrl: string;
  thumbnailUrl?: string;
  pdfUrl?: string;
  category?: string;
  type?: 'Video' | 'Youtube' | 'PDF';
  assignedRoles?: TrainingAudienceRole[];
  isActive?: boolean;
  durationLabel?: string;
  createdAt?: string;
  updatedAt?: string;
  createdBy?: string;
}

export interface TrainingVideoProgressItem {
  id: string;
  videoId: string;
  videoTitle?: string;
  completed: boolean;
  completedAt?: string;
  watchedSeconds: number;
  durationSeconds?: number;
  watchCount: number;
  lastWatchedAt?: string;
  updatedAt?: string;
}

export interface TrainingUserSummary {
  id: string;
  uid: string;
  userName?: string;
  userEmail?: string;
  userRole?: string;
  completedVideoIds: string[];
  completedCount: number;
  totalAssignedCount: number;
  totalWatchSessions: number;
  trainingCompleted: boolean;
  completedAt?: string;
  lastWatchedVideoId?: string;
  lastWatchedVideoTitle?: string;
  lastWatchedAt?: string;
  updatedAt?: string;
}

export function extractYouTubeId(url?: string): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/)([A-Za-z0-9_-]{11})/,
  ];
  for (const regex of patterns) {
    const match = trimmed.match(regex);
    if (match?.[1]) return match[1];
  }
  return null;
}

export function isDirectVideoUrl(url?: string): boolean {
  if (!url) return false;
  if (extractYouTubeId(url)) return false;
  const lower = url.toLowerCase();
  return (
    lower.includes('.mp4') ||
    lower.includes('.webm') ||
    lower.includes('.ogg') ||
    lower.includes('firebasestorage.googleapis.com') ||
    lower.includes('storage.googleapis.com') ||
    lower.startsWith('data:video/')
  );
}

export function getCourseThumbnail(course: Pick<TrainingCourseItem, 'thumbnailUrl' | 'videoUrl'>): string | null {
  if (course.thumbnailUrl && course.thumbnailUrl.trim()) {
    return course.thumbnailUrl.trim();
  }
  const ytId = extractYouTubeId(course.videoUrl);
  if (ytId) {
    return `https://img.youtube.com/vi/${ytId}/hqdefault.jpg`;
  }
  return null;
}

export function formatSeconds(totalSeconds?: number): string {
  const safe = Math.max(0, Math.floor(Number(totalSeconds) || 0));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function normalizeRoleForTraining(role?: string | null): 'user' | 'agent' | 'vendor' | 'admin' {
  const r = String(role || '').trim().toLowerCase();
  if (r === 'admin' || r === 'super_admin') return 'admin';
  if (r === 'vendor') return 'vendor';
  if (r === 'user' || r === 'candidate') return 'user';
  return 'agent';
}

export function isCourseVisibleToRole(
  course: TrainingCourseItem,
  userRole: 'user' | 'agent' | 'vendor' | 'admin'
): boolean {
  if (course.isActive === false) return false;
  if (userRole === 'admin') return true;
  const roles = Array.isArray(course.assignedRoles) && course.assignedRoles.length > 0
    ? course.assignedRoles
    : (['all'] as TrainingAudienceRole[]);
  if (roles.includes('all')) return true;
  if (roles.includes(userRole)) return true;
  if (userRole === 'agent' && roles.includes('user')) return true;
  return false;
}

export function formatRoleBadges(roles?: TrainingAudienceRole[]): string[] {
  if (!Array.isArray(roles) || roles.length === 0 || roles.includes('all')) {
    return ['All Roles'];
  }
  return roles.map((r) => {
    if (r === 'user') return 'User';
    if (r === 'agent') return 'Agent';
    if (r === 'vendor') return 'Vendor';
    return 'All Roles';
  });
}
