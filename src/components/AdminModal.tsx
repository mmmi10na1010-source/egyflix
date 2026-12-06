import React, { useEffect, useMemo, useState } from 'react';
import { browserPopupRedirectResolver, onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import {
  Cloud,
  Edit3,
  Film,
  Loader2,
  LogOut,
  Megaphone,
  Plus,
  RotateCcw,
  Save,
  Search,
  Server,
  ShieldCheck,
  Trash2,
  KeyRound,
  X,
} from 'lucide-react';
import {
  auth,
  googleProvider,
  isAuthorizedGoogleAdmin,
  isPasswordAdminLoggedIn,
  logoutPasswordAdmin,
  verifyPasswordAdminLogin,
} from '../firebase';
import {
  deleteCatalogItemInCloud,
  resetCatalogInCloud,
  saveAdSettingsToCloud,
  saveCatalogItemToCloud,
} from '../services/catalogSync';
import {
  AdSettings,
  CategoryId,
  MediaItem,
  MediaType,
  Season,
  StreamServer,
} from '../types/media';

interface AdminModalProps {
  isOpen: boolean;
  items: MediaItem[];
  overrideIds: string[];
  adSettings: AdSettings;
  onClose: () => void;
}

function inferServerLabel(_url: string, idx: number): string {
  return `سيرفر ${idx + 1}`;
}

export const AdminModal: React.FC<AdminModalProps> = ({
  isOpen,
  items,
  overrideIds,
  adSettings,
  onClose,
}) => {
  const [fbUser, setFbUser] = useState<User | null>(() => auth.currentUser);
  const [isVerifiedAdmin, setIsVerifiedAdmin] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [authError, setAuthError] = useState('');
  const [adminUserInput, setAdminUserInput] = useState('');
  const [adminPassInput, setAdminPassInput] = useState('');

  const [activeTab, setActiveTab] = useState<'catalog' | 'ads'>('catalog');
  const [adDraft, setAdDraft] = useState<AdSettings>(adSettings);
  const [adSavedToast, setAdSavedToast] = useState(false);
  const [catalogFilter, setCatalogFilter] = useState('');
  const [busyAction, setBusyAction] = useState(false);
  const [statusNotice, setStatusNotice] = useState('');

  const [editingItem, setEditingItem] = useState<MediaItem | null>(null);
  const [showForm, setShowForm] = useState(false);

  const [title, setTitle] = useState('');
  const [originalTitle, setOriginalTitle] = useState('');
  const [type, setType] = useState<MediaType>('movie');
  const [categoryId, setCategoryId] = useState<CategoryId>('foreign_movies');
  const [year, setYear] = useState(2026);
  const [rating, setRating] = useState(8.5);
  const [quality, setQuality] = useState('1080p FHD');
  const [country, setCountry] = useState('الولايات المتحدة');
  const [genresText, setGenresText] = useState('أكشن، إثارة');
  const [synopsis, setSynopsis] = useState('');
  const [posterUrl, setPosterUrl] = useState('');
  const [backdropUrl, setBackdropUrl] = useState('');
  const [downloadUrl, setDownloadUrl] = useState('');
  const [server1Url, setServer1Url] = useState('');
  const [server2Url, setServer2Url] = useState('');
  const [server3Url, setServer3Url] = useState('');
  const [targetSeasonNum, setTargetSeasonNum] = useState(1);
  const [targetEpNum, setTargetEpNum] = useState(1);
  const [isFeatured, setIsFeatured] = useState(false);

  useEffect(() => {
    const syncAuth = (user: User | null) => {
      setFbUser(user);
      if (isPasswordAdminLoggedIn() || isAuthorizedGoogleAdmin(user)) {
        setIsVerifiedAdmin(true);
        setAuthError('');
      } else if (user && !isAuthorizedGoogleAdmin(user)) {
        setIsVerifiedAdmin(false);
        setAuthError(
          `الحساب (${user.email || 'غير معروف'}) لا يملك صلاحيات المشرف. يرجى الدخول بحساب الإدارة المعتمد أو باسم المستخدم وكلمة المرور.`
        );
      } else {
        setIsVerifiedAdmin(false);
      }
      setCheckingAuth(false);
    };

    const unsub = onAuthStateChanged(auth, syncAuth);
    const onCustomAuth = () => syncAuth(auth.currentUser);
    window.addEventListener('egyflix-admin-auth-changed', onCustomAuth);
    return () => {
      unsub();
      window.removeEventListener('egyflix-admin-auth-changed', onCustomAuth);
    };
  }, []);

  useEffect(() => {
    if (isOpen) {
      setAuthError('');
      setAdDraft(adSettings);
      setAdSavedToast(false);
      setStatusNotice('');
    }
  }, [isOpen, adSettings]);

  const filteredAdminItems = useMemo(() => {
    const q = catalogFilter.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (x) =>
        x.title.toLowerCase().includes(q) ||
        x.originalTitle.toLowerCase().includes(q) ||
        x.id.toLowerCase().includes(q)
    );
  }, [items, catalogFilter]);

  if (!isOpen) return null;

  const handleGoogleSignIn = async () => {
    setAuthError('');
    try {
      await signInWithPopup(auth, googleProvider, browserPopupRedirectResolver);
    } catch (err) {
      const code = typeof err === 'object' && err !== null && 'code' in err ? String((err as { code?: string }).code || '') : '';
      const msg = err instanceof Error ? err.message : '';
      if (code.includes('popup-closed-by-user') || msg.includes('popup-closed-by-user')) {
        return;
      }
      if (code.includes('network-request-failed') || msg.includes('network-request-failed')) {
        setAuthError('تعذر الاتصال بخدمة تسجيل الدخول من جوجل. تأكد من استقرار الإنترنت أو افتح الموقع مباشرة وحاول مرة أخرى.');
        return;
      }
      if (code.includes('popup-blocked') || msg.includes('popup-blocked')) {
        setAuthError('تم حظر النافذة المنبثقة، يرجى السماح بالنوافذ المنبثقة والمحاولة مرة أخرى.');
        return;
      }
      setAuthError('تعذر إتمام تسجيل الدخول بحساب جوجل، يرجى المحاولة مرة أخرى.');
    }
  };

  const handlePasswordSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    const ok = await verifyPasswordAdminLogin(adminUserInput, adminPassInput);
    if (ok) {
      setIsVerifiedAdmin(true);
      setAdminPassInput('');
    } else {
      setAuthError('اسم المستخدم أو كلمة المرور غير صحيحة.');
    }
  };

  const handleLogout = async () => {
    logoutPasswordAdmin();
    try {
      await signOut(auth);
    } catch {
      // ignore
    }
    setIsVerifiedAdmin(false);
  };

  const openNewForm = () => {
    setEditingItem(null);
    setTitle('');
    setOriginalTitle('');
    setType('movie');
    setCategoryId('foreign_movies');
    setYear(2026);
    setRating(8.5);
    setQuality('1080p FHD');
    setCountry('الولايات المتحدة');
    setGenresText('أكشن، إثارة');
    setSynopsis('');
    setPosterUrl('');
    setBackdropUrl('');
    setDownloadUrl('');
    setServer1Url('');
    setServer2Url('');
    setServer3Url('');
    setTargetSeasonNum(1);
    setTargetEpNum(1);
    setIsFeatured(false);
    setShowForm(true);
  };

  const openEditForm = (item: MediaItem) => {
    setEditingItem(item);
    setTitle(item.title);
    setOriginalTitle(item.originalTitle);
    setType(item.type);
    setCategoryId(item.categoryId);
    setYear(item.year);
    setRating(item.rating);
    setQuality(item.quality);
    setCountry(item.country);
    setGenresText(item.genres.join('، '));
    setSynopsis(item.synopsis);
    setPosterUrl(item.posterUrl || '');
    setBackdropUrl(item.backdropUrl || '');
    setDownloadUrl(item.downloadUrl || '');

    const firstSeason = item.seasons?.[0];
    const firstEp = firstSeason?.episodes?.[0];
    setTargetSeasonNum(firstSeason?.seasonNumber || 1);
    setTargetEpNum(firstEp?.episodeNumber || 1);

    const srvs =
      item.type === 'series' ? firstEp?.servers || [] : item.servers || [];
    setServer1Url(srvs[0]?.url || '');
    setServer2Url(srvs[1]?.url || '');
    setServer3Url(srvs[2]?.url || '');
    setIsFeatured(Boolean(item.isFeatured));
    setShowForm(true);
  };

  const buildServersList = (baseId: string): StreamServer[] => {
    const rawUrls = [server1Url, server2Url, server3Url]
      .map((u) => u.trim())
      .filter(Boolean);
    const list: StreamServer[] = rawUrls.map((url, idx) => ({
      id: `${baseId}-s${idx + 1}`,
      name: inferServerLabel(url, idx),
      quality: idx === 0 ? quality : idx === 1 ? '1080p HD' : '720p HD',
      url,
      type: url.toLowerCase().endsWith('.mp4') ? 'video' : 'embed',
    }));
    if (list.length === 0) {
      list.push({
        id: `${baseId}-s1`,
        name: 'سيرفر 1 الرئيسي',
        quality,
        url: '',
        type: 'cinema',
      });
    }
    return list;
  };

  const handleSaveForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || busyAction) return;

    setBusyAction(true);
    setStatusNotice('');
    try {
      const genres = genresText
        .split(/[،,]/)
        .map((g) => g.trim())
        .filter(Boolean);

      const safeSlug = (originalTitle.trim() || title.trim())
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 60);
      const id =
        editingItem?.id || (safeSlug ? `${safeSlug}-${Date.now()}` : `efx-${Date.now()}`);

      const builtServers = buildServersList(id);
      let nextSeasons: Season[] | undefined = editingItem?.seasons;

      if (type === 'series') {
        const prevSeasons: Season[] = editingItem?.seasons
          ? JSON.parse(JSON.stringify(editingItem.seasons))
          : [];
        const sNum = Math.max(1, Number(targetSeasonNum) || 1);
        const eNum = Math.max(1, Number(targetEpNum) || 1);
        let sObj = prevSeasons.find((s) => s.seasonNumber === sNum);
        if (!sObj) {
          sObj = {
            id: `${id}-season-${sNum}`,
            seasonNumber: sNum,
            title: `الموسم ${sNum}`,
            episodes: [],
          };
          prevSeasons.push(sObj);
          prevSeasons.sort((a, b) => a.seasonNumber - b.seasonNumber);
        }
        const epIdx = sObj.episodes.findIndex((ep) => ep.episodeNumber === eNum);
        const epPayload = {
          id: `${id}-s${sNum}-ep-${eNum}`,
          episodeNumber: eNum,
          title: `الحلقة ${eNum}`,
          duration: '48 دقيقة',
          description: `مشاهدة مسلسل ${title.trim()} الموسم ${sNum} الحلقة ${eNum} مترجمة`,
          servers: builtServers,
        };
        if (epIdx >= 0) {
          sObj.episodes[epIdx] = epPayload;
        } else {
          sObj.episodes.push(epPayload);
          sObj.episodes.sort((a, b) => a.episodeNumber - b.episodeNumber);
        }
        nextSeasons = prevSeasons;
      }

      const itemToSave: MediaItem = {
        id,
        type,
        categoryId,
        title: title.trim(),
        originalTitle: originalTitle.trim() || title.trim(),
        keywords: editingItem?.keywords || [title.trim(), originalTitle.trim()].filter(Boolean),
        year,
        rating,
        quality,
        duration: type === 'movie' ? editingItem?.duration || '1س 55د' : undefined,
        country,
        genres: genres.length ? genres : ['دراما'],
        synopsis:
          synopsis.trim() ||
          `مشاهدة ${title.trim()} مترجم كامل بأعلى جودة على منصة ايجي فليكس EGYFLIX.`,
        cast: editingItem?.cast || [],
        posterUrl: posterUrl.trim() || editingItem?.posterUrl || '',
        backdropUrl: backdropUrl.trim() || editingItem?.backdropUrl || '',
        downloadUrl: downloadUrl.trim() || editingItem?.downloadUrl || '',
        posterTheme: editingItem?.posterTheme || {
          bgFrom: '#260812',
          bgTo: '#09090d',
          accent: '#9B111E',
          motif: 'noir',
        },
        isFeatured,
        isExclusive: editingItem?.isExclusive,
        views: editingItem?.views || 1500,
        servers: type === 'movie' ? builtServers : undefined,
        seasons: type === 'series' ? nextSeasons : undefined,
        updatedAt: new Date().toISOString(),
      };

      await saveCatalogItemToCloud(itemToSave);
      setShowForm(false);
      setStatusNotice('تم حفظ العمل ومزامنته على Firebase للجميع فوراً.');
    } catch (err) {
      setStatusNotice(
        err instanceof Error ? err.message : 'حدث خطأ أثناء الحفظ في Firebase.'
      );
    } finally {
      setBusyAction(false);
    }
  };

  const handleDelete = async (item: MediaItem) => {
    if (busyAction) return;
    setBusyAction(true);
    setStatusNotice('');
    try {
      await deleteCatalogItemInCloud(item);
      setStatusNotice(`تم حذف "${item.title}" من قاعدة البيانات لجميع الزوار.`);
    } catch {
      setStatusNotice('تعذر حذف العمل، يرجى التأكد من صلاحيات المشرف.');
    } finally {
      setBusyAction(false);
    }
  };

  const handleResetCloud = async () => {
    if (busyAction) return;
    setBusyAction(true);
    try {
      await resetCatalogInCloud(overrideIds);
      setStatusNotice('تمت استعادة الكتالوج الافتراضي في السحابة للجميع.');
    } catch {
      setStatusNotice('تعذر استعادة الكتالوج الافتراضي.');
    } finally {
      setBusyAction(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
      <div className="w-full max-w-4xl bg-[#0e0e14] border border-zinc-800 rounded-3xl p-5 sm:p-7 shadow-2xl my-auto max-h-[90vh] overflow-y-auto space-y-5">
        <div className="flex items-center justify-between pb-3 border-b border-zinc-800">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-[#dc2626]" />
            <h2 className="text-lg font-black text-white">
              لوحة تحكم المشرف — EGYFLIX (Firebase Cloud)
            </h2>
          </div>
          <div className="flex items-center gap-2">
            {isVerifiedAdmin && (
              <button
                type="button"
                onClick={handleLogout}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#161620] hover:bg-rose-950/60 border border-zinc-700 text-xs font-semibold text-zinc-300 hover:text-rose-200 cursor-pointer"
                title="تسجيل الخروج"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">خروج</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-[#161620] text-zinc-400 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {checkingAuth ? (
          <div className="py-12 flex flex-col items-center justify-center gap-3 text-zinc-300">
            <Loader2 className="w-7 h-7 animate-spin text-rose-500" />
            <p className="text-xs font-semibold">جاري التحقق من صلاحيات المشرف...</p>
          </div>
        ) : !isVerifiedAdmin ? (
          <div className="max-w-sm mx-auto py-6 space-y-5 text-center">
            <div className="w-14 h-14 rounded-2xl bg-[#2a0812] border border-[#881337] flex items-center justify-center mx-auto text-rose-300">
              <KeyRound className="w-6 h-6" />
            </div>
            <div className="space-y-1.5">
              <h3 className="text-base font-black text-white">
                تسجيل دخول لوحة تحكم EGYFLIX
              </h3>
              <p className="text-xs text-zinc-400 leading-relaxed">
                سجّل الدخول بحساب الإدارة أو عبر Google لمزامنة الكتالوج والإعلانات عبر Firebase على جميع الأجهزة فوراً.
              </p>
            </div>

            {authError && (
              <p className="text-xs text-rose-400 font-semibold bg-rose-950/40 border border-rose-800/50 rounded-xl p-3">
                {authError}
              </p>
            )}

            <form onSubmit={handlePasswordSignIn} className="space-y-3 text-right">
              <input
                type="text"
                dir="ltr"
                required
                placeholder="اسم المستخدم"
                value={adminUserInput}
                onChange={(e) => setAdminUserInput(e.target.value)}
                className="w-full bg-[#161620] border border-zinc-700 focus:border-[#b91c1c] rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
              />
              <input
                type="password"
                dir="ltr"
                required
                placeholder="كلمة المرور"
                value={adminPassInput}
                onChange={(e) => setAdminPassInput(e.target.value)}
                className="w-full bg-[#161620] border border-zinc-700 focus:border-[#b91c1c] rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
              />
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#b91c1c] to-[#881337] hover:from-[#dc2626] hover:to-[#9F1239] text-white text-sm font-black shadow-lg cursor-pointer transition-all active:scale-95"
              >
                دخول الإدارة
              </button>
            </form>

            <div className="relative flex items-center py-1">
              <div className="flex-grow border-t border-zinc-800" />
              <span className="shrink mx-3 text-[11px] text-zinc-500">أو</span>
              <div className="flex-grow border-t border-zinc-800" />
            </div>

            <button
              type="button"
              onClick={handleGoogleSignIn}
              className="w-full py-2.5 rounded-xl bg-[#161620] hover:bg-zinc-800 border border-zinc-700 text-zinc-200 text-xs font-bold cursor-pointer transition-all"
            >
              تسجيل الدخول بحساب Google المعتمد
            </button>

            {fbUser && (
              <button
                type="button"
                onClick={handleLogout}
                className="text-xs text-zinc-400 hover:text-white underline cursor-pointer"
              >
                تسجيل الخروج من الحساب الحالي ({fbUser.email})
              </button>
            )}
          </div>
        ) : showForm ? (
          <form onSubmit={handleSaveForm} className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">
                {editingItem ? `تعديل: ${editingItem.title}` : 'إضافة فيلم أو مسلسل أجنبي جديد'}
              </h3>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="text-xs text-zinc-400 hover:text-white cursor-pointer"
              >
                رجوع للقائمة
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-zinc-300 mb-1">
                  اسم العمل بالعربية *
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full bg-[#161620] border border-zinc-700 rounded-xl px-3.5 py-2 text-sm text-white outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-zinc-300 mb-1">
                  الاسم الإنجليزي الأصلي
                </label>
                <input
                  type="text"
                  dir="ltr"
                  value={originalTitle}
                  onChange={(e) => setOriginalTitle(e.target.value)}
                  className="w-full bg-[#161620] border border-zinc-700 rounded-xl px-3.5 py-2 text-sm text-white outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-zinc-300 mb-1">
                  النوع
                </label>
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value as MediaType)}
                  className="w-full bg-[#161620] border border-zinc-700 rounded-xl px-3.5 py-2 text-sm text-white outline-none"
                >
                  <option value="movie">فيلم أجنبي</option>
                  <option value="series">مسلسل أجنبي</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-zinc-300 mb-1">
                  التصنيف
                </label>
                <select
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value as CategoryId)}
                  className="w-full bg-[#161620] border border-zinc-700 rounded-xl px-3.5 py-2 text-sm text-white outline-none"
                >
                  <option value="foreign_marvel">عالم مارفيل وسبايدرمان</option>
                  <option value="foreign_horror">أفلام ومسلسلات الرعب</option>
                  <option value="foreign_cartoons">كرتون وأنيميشن (مترجم ومدبلج)</option>
                  <option value="foreign_action">أكشن وإثارة</option>
                  <option value="foreign_drama">دراما أجنبية</option>
                  <option value="foreign_scifi">خيال علمي وفانتازيا</option>
                  <option value="foreign_movies">أفلام أجنبية</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-zinc-300 mb-1">
                  سنة الإصدار
                </label>
                <input
                  type="number"
                  value={year}
                  onChange={(e) => setYear(Number(e.target.value))}
                  className="w-full bg-[#161620] border border-zinc-700 rounded-xl px-3.5 py-2 text-sm text-white outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-zinc-300 mb-1">
                  التقييم (من 10)
                </label>
                <input
                  type="number"
                  step="0.1"
                  max={10}
                  min={1}
                  value={rating}
                  onChange={(e) => setRating(Number(e.target.value))}
                  className="w-full bg-[#161620] border border-zinc-700 rounded-xl px-3.5 py-2 text-sm text-white outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-zinc-300 mb-1">
                  الأنواع (مفصولة بفاصلة)
                </label>
                <input
                  type="text"
                  value={genresText}
                  onChange={(e) => setGenresText(e.target.value)}
                  className="w-full bg-[#161620] border border-zinc-700 rounded-xl px-3.5 py-2 text-sm text-white outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-zinc-300 mb-1">
                  رابط البوستر (Poster URL)
                </label>
                <input
                  type="url"
                  dir="ltr"
                  placeholder="https://images.metahub.space/poster/..."
                  value={posterUrl}
                  onChange={(e) => setPosterUrl(e.target.value)}
                  className="w-full bg-[#161620] border border-zinc-700 rounded-xl px-3.5 py-2 text-xs text-white font-mono outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-zinc-300 mb-1">
                  رابط الخلفية العريضة (Backdrop URL)
                </label>
                <input
                  type="url"
                  dir="ltr"
                  placeholder="https://images.metahub.space/background/..."
                  value={backdropUrl}
                  onChange={(e) => setBackdropUrl(e.target.value)}
                  className="w-full bg-[#161620] border border-zinc-700 rounded-xl px-3.5 py-2 text-xs text-white font-mono outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-zinc-300 mb-1">
                  رابط التحميل المباشر (اختياري)
                </label>
                <input
                  type="url"
                  dir="ltr"
                  placeholder="https://..."
                  value={downloadUrl}
                  onChange={(e) => setDownloadUrl(e.target.value)}
                  className="w-full bg-[#161620] border border-zinc-700 rounded-xl px-3.5 py-2 text-xs text-white font-mono outline-none"
                />
              </div>
            </div>

            {type === 'series' && (
              <div className="grid grid-cols-2 gap-3 p-3 rounded-2xl bg-[#13131c] border border-zinc-800">
                <div>
                  <label className="block text-xs font-bold text-rose-300 mb-1">
                    رقم الموسم للحلقة
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={targetSeasonNum}
                    onChange={(e) => setTargetSeasonNum(Number(e.target.value))}
                    className="w-full bg-[#161620] border border-zinc-700 rounded-xl px-3 py-1.5 text-sm text-white outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-rose-300 mb-1">
                    رقم الحلقة (إضافة أو تعديل)
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={targetEpNum}
                    onChange={(e) => setTargetEpNum(Number(e.target.value))}
                    className="w-full bg-[#161620] border border-zinc-700 rounded-xl px-3 py-1.5 text-sm text-white outline-none"
                  />
                </div>
              </div>
            )}

            <div className="p-3.5 rounded-2xl bg-[#13131c] border border-zinc-800 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-rose-300">
                <Server className="w-4 h-4" />
                <span>روابط سيرفرات المشاهدة (ضع رابطاً مختلفاً لكل سيرفر)</span>
              </div>
              <div className="grid grid-cols-1 gap-2.5">
                <input
                  type="url"
                  dir="ltr"
                  placeholder="رابط سيرفر 1 الرئيسي (مثلاً LiiiVideo أو Embed)"
                  value={server1Url}
                  onChange={(e) => setServer1Url(e.target.value)}
                  className="w-full bg-[#161620] border border-zinc-700 rounded-xl px-3.5 py-2 text-xs text-white font-mono outline-none"
                />
                <input
                  type="url"
                  dir="ltr"
                  placeholder="رابط سيرفر 2 البديل المختلف (مثلاً Vidmoly / OK.ru / HgCloud)"
                  value={server2Url}
                  onChange={(e) => setServer2Url(e.target.value)}
                  className="w-full bg-[#161620] border border-zinc-700 rounded-xl px-3.5 py-2 text-xs text-white font-mono outline-none"
                />
                <input
                  type="url"
                  dir="ltr"
                  placeholder="رابط سيرفر 3 إضافي (اختياري)"
                  value={server3Url}
                  onChange={(e) => setServer3Url(e.target.value)}
                  className="w-full bg-[#161620] border border-zinc-700 rounded-xl px-3.5 py-2 text-xs text-white font-mono outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-zinc-300 mb-1">
                قصة العمل
              </label>
              <textarea
                rows={3}
                value={synopsis}
                onChange={(e) => setSynopsis(e.target.value)}
                className="w-full bg-[#161620] border border-zinc-700 rounded-xl px-3.5 py-2 text-sm text-white outline-none"
              />
            </div>

            <label className="flex items-center gap-2 text-xs font-semibold text-zinc-200 cursor-pointer">
              <input
                type="checkbox"
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
                className="rounded border-zinc-700"
              />
              <span>تثبيت في البانر الرئيسي (Hero Banner)</span>
            </label>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="px-4 py-2 rounded-xl bg-[#161620] border border-zinc-700 text-xs font-bold text-zinc-300 cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="submit"
                disabled={busyAction}
                className="flex items-center gap-1.5 px-5 py-2 rounded-xl bg-gradient-to-r from-[#b91c1c] to-[#881337] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
              >
                {busyAction ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                <span>حفظ ومزامنة في Firebase</span>
              </button>
            </div>
          </form>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-zinc-800/80">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('catalog')}
                  className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                    activeTab === 'catalog'
                      ? 'bg-[#881337] border-[#b91c1c] text-white'
                      : 'bg-[#161620] border-zinc-700 text-zinc-300 hover:text-white'
                  }`}
                >
                  <Film className="w-3.5 h-3.5" />
                  <span>الأفلام والمسلسلات ({items.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('ads')}
                  className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                    activeTab === 'ads'
                      ? 'bg-[#881337] border-[#b91c1c] text-white'
                      : 'bg-[#161620] border-zinc-700 text-zinc-300 hover:text-white'
                  }`}
                >
                  <Megaphone className="w-3.5 h-3.5" />
                  <span>أكواد الإعلانات</span>
                </button>
              </div>

              {activeTab === 'catalog' && (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={openNewForm}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#b91c1c] to-[#881337] text-white text-xs font-bold cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>إضافة عمل جديد</span>
                  </button>

                  {overrideIds.length > 0 && (
                    <button
                      type="button"
                      disabled={busyAction}
                      onClick={handleResetCloud}
                      className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#161620] hover:bg-zinc-800 border border-zinc-700 text-xs font-semibold text-zinc-300 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>استعادة الافتراضي</span>
                    </button>
                  )}
                </div>
              )}
            </div>

            {statusNotice && (
              <div className="rounded-xl bg-emerald-950/40 border border-emerald-700/50 px-3.5 py-2.5 text-xs font-semibold text-emerald-200">
                {statusNotice}
              </div>
            )}

            {activeTab === 'ads' ? (
              <div className="space-y-4">
                <label className="flex items-center gap-2.5 text-xs font-bold text-white cursor-pointer">
                  <input
                    type="checkbox"
                    checked={adDraft.isEnabled}
                    onChange={(e) =>
                      setAdDraft((d) => ({ ...d, isEnabled: e.target.checked }))
                    }
                    className="rounded border-zinc-700"
                  />
                  <span>تفعيل عرض الإعلانات في الموقع</span>
                </label>

                <div className="grid grid-cols-1 gap-3.5">
                  <div>
                    <label className="block text-xs font-bold text-zinc-300 mb-1">
                      كود الهيدر العام (Header / Popunder / Social Bar Script)
                    </label>
                    <textarea
                      rows={3}
                      dir="ltr"
                      value={adDraft.headerScript}
                      onChange={(e) =>
                        setAdDraft((d) => ({ ...d, headerScript: e.target.value }))
                      }
                      placeholder="<script src='...'></script>"
                      className="w-full bg-[#161620] border border-zinc-700 rounded-xl p-3 text-xs text-white font-mono outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-zinc-300 mb-1">
                      بانر أسفل المشغل (Player Banner HTML)
                    </label>
                    <textarea
                      rows={3}
                      dir="ltr"
                      value={adDraft.playerBannerHtml}
                      onChange={(e) =>
                        setAdDraft((d) => ({ ...d, playerBannerHtml: e.target.value }))
                      }
                      placeholder="<script ...></script> أو HTML"
                      className="w-full bg-[#161620] border border-zinc-700 rounded-xl p-3 text-xs text-white font-mono outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-zinc-300 mb-1">
                      بانر الرئيسية (Home Banner HTML)
                    </label>
                    <textarea
                      rows={3}
                      dir="ltr"
                      value={adDraft.homeBannerHtml}
                      onChange={(e) =>
                        setAdDraft((d) => ({ ...d, homeBannerHtml: e.target.value }))
                      }
                      placeholder="<script ...></script> أو HTML"
                      className="w-full bg-[#161620] border border-zinc-700 rounded-xl p-3 text-xs text-white font-mono outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-zinc-300 mb-1">
                      بانر الحلقات (Episodes Banner HTML)
                    </label>
                    <textarea
                      rows={3}
                      dir="ltr"
                      value={adDraft.episodesBannerHtml}
                      onChange={(e) =>
                        setAdDraft((d) => ({
                          ...d,
                          episodesBannerHtml: e.target.value,
                        }))
                      }
                      placeholder="<script ...></script> أو HTML"
                      className="w-full bg-[#161620] border border-zinc-700 rounded-xl p-3 text-xs text-white font-mono outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-zinc-300 mb-1">
                      رابط Smartlink المباشر (اختياري)
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      value={adDraft.smartlinkUrl}
                      onChange={(e) =>
                        setAdDraft((d) => ({ ...d, smartlinkUrl: e.target.value }))
                      }
                      placeholder="https://..."
                      className="w-full bg-[#161620] border border-zinc-700 rounded-xl px-3.5 py-2 text-xs text-white font-mono outline-none"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2">
                  {adSavedToast ? (
                    <span className="text-xs font-bold text-emerald-400">
                      تم حفظ ومزامنة الإعلانات في Firebase بنجاح
                    </span>
                  ) : (
                    <span />
                  )}
                  <button
                    type="button"
                    disabled={busyAction}
                    onClick={async () => {
                      setBusyAction(true);
                      try {
                        await saveAdSettingsToCloud(adDraft);
                        setAdSavedToast(true);
                        setTimeout(() => setAdSavedToast(false), 2500);
                      } finally {
                        setBusyAction(false);
                      }
                    }}
                    className="flex items-center gap-1.5 px-5 py-2 rounded-xl bg-gradient-to-r from-[#b91c1c] to-[#881337] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                  >
                    <Save className="w-4 h-4" />
                    <span>حفظ ومزامنة الإعلانات</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-emerald-950/30 border border-emerald-700/40 px-3.5 py-2.5 text-[11px] text-emerald-200/95">
                  <div className="flex items-center gap-2">
                    <Cloud className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>
                      متصل بـ Firebase Firestore — أي إضافة أو تعديل أو حذف يظهر فوراً في جميع المتصفحات والأجهزة.
                    </span>
                  </div>
                </div>

                <div className="relative">
                  <input
                    type="text"
                    value={catalogFilter}
                    onChange={(e) => setCatalogFilter(e.target.value)}
                    placeholder="ابحث داخل الكتالوج بالاسم أو المعرّف لتعديله أو حذفه..."
                    className="w-full bg-[#161620] border border-zinc-700 focus:border-[#b91c1c] rounded-xl px-4 py-2 pr-9 text-xs text-white placeholder-zinc-500 outline-none"
                  />
                  <Search className="w-4 h-4 text-zinc-400 absolute right-3 top-2.5" />
                </div>

                <div className="divide-y divide-zinc-800/80 border border-zinc-800 rounded-2xl overflow-hidden max-h-[46vh] overflow-y-auto">
                  {filteredAdminItems.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 p-3.5 bg-[#101017] hover:bg-[#15151f] transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {item.posterUrl ? (
                          <img
                            src={item.posterUrl}
                            alt={item.title}
                            className="w-9 h-12 rounded-lg object-cover border border-zinc-700 shrink-0"
                          />
                        ) : (
                          <div className="p-2 rounded-lg bg-[#2a0812] text-rose-300 shrink-0">
                            <Film className="w-4 h-4" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-white truncate">
                            {item.title}
                          </p>
                          <p className="text-[11px] text-zinc-400">
                            {item.type === 'series' ? 'مسلسل' : 'فيلم'} · {item.year} ·{' '}
                            {item.quality}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => openEditForm(item)}
                          className="p-2 rounded-lg bg-[#161620] hover:bg-zinc-800 border border-zinc-700 text-zinc-300 hover:text-white cursor-pointer"
                          title="تعديل"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={busyAction}
                          onClick={() => handleDelete(item)}
                          className="p-2 rounded-lg bg-[#161620] hover:bg-rose-950 border border-zinc-700 hover:border-rose-700 text-zinc-400 hover:text-rose-300 cursor-pointer disabled:opacity-50"
                          title="حذف للجميع"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
