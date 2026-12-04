import React, { useEffect, useState } from 'react';
import {
  Edit3,
  Eye,
  EyeOff,
  Film,
  Lock,
  Megaphone,
  Plus,
  RotateCcw,
  Save,
  ShieldCheck,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { AdSettings, CategoryId, MediaItem, MediaType } from '../types/media';

const ADMIN_CRED_HASH =
  '4f51e4abc1fdabdb7df9dd69a17a47e15f45a26e4bcf7e58646d0e20daadb8ee';

async function sha256Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

interface AdminModalProps {
  isOpen: boolean;
  items: MediaItem[];
  adSettings: AdSettings;
  onSaveItems: (items: MediaItem[]) => void;
  onSaveAdSettings: (settings: AdSettings) => void;
  onResetCatalog: () => void;
  onClose: () => void;
}

export const AdminModal: React.FC<AdminModalProps> = ({
  isOpen,
  items,
  adSettings,
  onSaveItems,
  onSaveAdSettings,
  onResetCatalog,
  onClose,
}) => {
  const [unlocked, setUnlocked] = useState(
    () => sessionStorage.getItem('egyflix_b4_admin') === 'true'
  );
  const [username, setUsername] = useState('');
  const [passcode, setPasscode] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [authError, setAuthError] = useState('');

  const [activeTab, setActiveTab] = useState<'catalog' | 'ads'>('catalog');
  const [adDraft, setAdDraft] = useState<AdSettings>(adSettings);
  const [adSavedToast, setAdSavedToast] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setUnlocked(sessionStorage.getItem('egyflix_b4_admin') === 'true');
      setAuthError('');
      setAdDraft(adSettings);
      setAdSavedToast(false);
    }
  }, [isOpen, adSettings]);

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
  const [serverUrl, setServerUrl] = useState('');
  const [isFeatured, setIsFeatured] = useState(false);

  if (!isOpen) return null;

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const hash = await sha256Hex(`${username.trim()}:${passcode}`);
      if (hash === ADMIN_CRED_HASH) {
        sessionStorage.setItem('egyflix_b4_admin', 'true');
        setUnlocked(true);
        setPasscode('');
        setAuthError('');
      } else {
        setAuthError('بيانات الدخول غير صحيحة. يرجى التأكد من اسم المستخدم وكلمة المرور.');
      }
    } catch {
      setAuthError('حدث خطأ أثناء التحقق من البيانات.');
    }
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
    setServerUrl('');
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
    setServerUrl(
      item.servers?.[0]?.url || item.seasons?.[0]?.episodes?.[0]?.servers?.[0]?.url || ''
    );
    setIsFeatured(Boolean(item.isFeatured));
    setShowForm(true);
  };

  const handleSaveForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const genres = genresText
      .split(/[،,]/)
      .map((g) => g.trim())
      .filter(Boolean);

    const trimmedUrl = serverUrl.trim();
    const serverType = trimmedUrl
      ? trimmedUrl.endsWith('.mp4')
        ? 'video'
        : 'embed'
      : 'cinema';

    if (editingItem) {
      const updated = items.map((x) =>
        x.id === editingItem.id
          ? {
              ...x,
              title: title.trim(),
              originalTitle: originalTitle.trim() || title.trim(),
              type,
              categoryId,
              year,
              rating,
              quality,
              country,
              genres: genres.length ? genres : ['دراما'],
              synopsis: synopsis.trim() || x.synopsis,
              isFeatured,
              servers:
                type === 'movie'
                  ? [
                      {
                        id: `${x.id}-s1`,
                        name: 'سيرفر 1 الرئيسي',
                        quality,
                        url: trimmedUrl,
                        type: serverType as 'embed' | 'video' | 'cinema',
                      },
                      ...(x.servers?.slice(1) || []),
                    ]
                  : x.servers,
            }
          : x
      );
      onSaveItems(updated);
    } else {
      const id = `efx-${Date.now()}`;
      const newItem: MediaItem = {
        id,
        type,
        categoryId,
        title: title.trim(),
        originalTitle: originalTitle.trim() || 'EGYFLIX Original',
        year,
        rating,
        quality,
        duration: type === 'movie' ? '1س 55د' : undefined,
        country,
        genres: genres.length ? genres : ['أكشن'],
        synopsis:
          synopsis.trim() ||
          `مشاهدة ${title.trim()} مترجم كامل بأعلى جودة على منصة ايجي فليكس EGYFLIX.`,
        cast: [],
        posterTheme: {
          bgFrom: '#260812',
          bgTo: '#09090d',
          accent: '#9B111E',
          motif: 'noir',
        },
        isFeatured,
        views: 1500,
        servers:
          type === 'movie'
            ? [
                {
                  id: `${id}-s1`,
                  name: 'سيرفر 1 الرئيسي',
                  quality,
                  url: trimmedUrl,
                  type: serverType,
                },
              ]
            : undefined,
        seasons:
          type === 'series'
            ? [
                {
                  id: `${id}-season-1`,
                  seasonNumber: 1,
                  title: 'الموسم الأول',
                  episodes: [
                    {
                      id: `${id}-ep-1`,
                      episodeNumber: 1,
                      title: 'الحلقة 1',
                      duration: '48 دقيقة',
                      description: `الحلقة 1 من مسلسل ${title.trim()}`,
                      servers: [
                        {
                          id: `${id}-ep1-s1`,
                          name: 'سيرفر 1 الرئيسي',
                          quality,
                          url: trimmedUrl,
                          type: serverType,
                        },
                      ],
                    },
                  ],
                },
              ]
            : undefined,
        updatedAt: new Date().toISOString().slice(0, 10),
      };
      onSaveItems([newItem, ...items]);
    }
    setShowForm(false);
  };

  const handleDelete = (id: string) => {
    onSaveItems(items.filter((x) => x.id !== id));
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
      <div className="w-full max-w-4xl bg-[#0e0e14] border border-zinc-800 rounded-3xl p-5 sm:p-7 shadow-2xl my-auto max-h-[90vh] overflow-y-auto space-y-5">
        <div className="flex items-center justify-between pb-3 border-b border-zinc-800">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-[#dc2626]" />
            <h2 className="text-lg font-black text-white">
              لوحة تحكم المشرف — EGYFLIX (B4)
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-[#161620] text-zinc-400 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {!unlocked ? (
          <form onSubmit={handleLogin} className="max-w-sm mx-auto py-8 space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-[#2a0812] border border-[#881337] flex items-center justify-center mx-auto text-rose-300">
              <Lock className="w-5 h-5" />
            </div>
            <div className="text-center space-y-1">
              <h3 className="text-base font-bold text-white">تسجيل دخول الإدارة</h3>
              <p className="text-xs text-zinc-400">
                إدارة كتالوج EGYFLIX للأفلام والمسلسلات الأجنبية
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1.5 text-right">
                اسم المستخدم (Username)
              </label>
              <div className="relative flex items-center">
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="اسم المستخدم"
                  autoComplete="username"
                  required
                  dir="ltr"
                  className="w-full bg-[#161620] border border-zinc-700 focus:border-[#9F1239] rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 outline-none pl-10 text-left font-mono"
                />
                <User className="absolute left-3 w-4 h-4 text-zinc-400" />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1.5 text-right">
                كلمة المرور (Password)
              </label>
              <div className="relative flex items-center">
                <input
                  type={showPass ? 'text' : 'password'}
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  placeholder="كلمة المرور"
                  autoComplete="current-password"
                  required
                  dir="ltr"
                  className="w-full bg-[#161620] border border-zinc-700 focus:border-[#9F1239] rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 outline-none pl-10 text-left font-mono"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  className="absolute left-3 text-zinc-400 hover:text-white cursor-pointer"
                  aria-label={showPass ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
                >
                  {showPass ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            {authError && (
              <p className="text-xs text-rose-400 text-center font-semibold">
                {authError}
              </p>
            )}
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#b91c1c] to-[#881337] hover:from-[#dc2626] hover:to-[#9F1239] text-white text-sm font-bold cursor-pointer"
            >
              دخول لوحة التحكم
            </button>
          </form>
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
                  رابط البث / التضمين (اختياري)
                </label>
                <input
                  type="text"
                  dir="ltr"
                  placeholder="https://... (mp4 أو embed)"
                  value={serverUrl}
                  onChange={(e) => setServerUrl(e.target.value)}
                  className="w-full bg-[#161620] border border-zinc-700 rounded-xl px-3.5 py-2 text-sm text-white font-mono outline-none"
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
                className="flex items-center gap-1.5 px-5 py-2 rounded-xl bg-gradient-to-r from-[#b91c1c] to-[#881337] text-white text-xs font-bold cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>حفظ العمل</span>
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

                  <button
                    type="button"
                    onClick={onResetCatalog}
                    className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#161620] hover:bg-zinc-800 border border-zinc-700 text-xs font-semibold text-zinc-300 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>استعادة الكتالوج الافتراضي</span>
                  </button>
                </div>
              )}
            </div>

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
                      تم حفظ أكواد الإعلانات بنجاح
                    </span>
                  ) : (
                    <span />
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      onSaveAdSettings(adDraft);
                      setAdSavedToast(true);
                      setTimeout(() => setAdSavedToast(false), 2500);
                    }}
                    className="flex items-center gap-1.5 px-5 py-2 rounded-xl bg-gradient-to-r from-[#b91c1c] to-[#881337] text-white text-xs font-bold cursor-pointer"
                  >
                    <Save className="w-4 h-4" />
                    <span>حفظ أكواد الإعلانات</span>
                  </button>
                </div>
              </div>
            ) : (
            <div className="space-y-3">
              <div className="rounded-xl bg-amber-950/30 border border-amber-700/40 px-3.5 py-2.5 text-[11px] text-amber-200/90 leading-relaxed">
                ملاحظة: أي تعديلات أو إضافات من لوحة التحكم تحفظ محلياً في هذا المتصفح فقط. لنشر أي عمل جديد لجميع الزوار وأرشفته في بحث جوجل يتم إضافته في كتالوج الموقع الرئيسي ورفعه.
              </div>
              <div className="divide-y divide-zinc-800/80 border border-zinc-800 rounded-2xl overflow-hidden">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 p-3.5 bg-[#101017] hover:bg-[#15151f] transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="p-2 rounded-lg bg-[#2a0812] text-rose-300 shrink-0">
                      <Film className="w-4 h-4" />
                    </div>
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
                      onClick={() => handleDelete(item.id)}
                      className="p-2 rounded-lg bg-[#161620] hover:bg-rose-950 border border-zinc-700 hover:border-rose-700 text-zinc-400 hover:text-rose-300 cursor-pointer"
                      title="حذف"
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
