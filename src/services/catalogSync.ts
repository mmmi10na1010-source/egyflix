import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getDocsFromServer,
  onSnapshot,
  serverTimestamp,
  setDoc,
  Timestamp,
  writeBatch,
} from 'firebase/firestore';
import { INITIAL_CATALOG } from '../data/catalog';
import {
  auth,
  db,
  handleFirestoreError,
  isAnyAdminSession,
  OperationType,
} from '../firebase';
import { AdSettings, MediaItem } from '../types/media';

export const EGYFLIX_MEDIA_COLLECTION = 'egyflix_media_items';
export const EGYFLIX_SETTINGS_COLLECTION = 'egyflix_site_settings';

export interface CloudMediaOverride extends MediaItem {
  deleted: boolean;
  updatedBy?: string;
  createdAt?: Timestamp | unknown;
  serverUpdatedAt?: Timestamp | unknown;
}

const BUILTIN_IDS = new Set(INITIAL_CATALOG.map((item) => item.id));

function sanitizeMediaPayload(
  item: MediaItem,
  deleted: boolean,
  uid: string,
  existingCreatedAt?: unknown
): Record<string, unknown> {
  const safeGenres = (item.genres || ['دراما'])
    .map((g) => String(g).trim().slice(0, 40))
    .filter(Boolean)
    .slice(0, 10);
  if (safeGenres.length === 0) safeGenres.push('دراما');

  const safeCast = (item.cast || [])
    .map((c) => String(c).trim().slice(0, 80))
    .filter(Boolean)
    .slice(0, 20);

  const safeKeywords = (item.keywords || [])
    .map((k) => String(k).trim().slice(0, 80))
    .filter(Boolean)
    .slice(0, 25);

  const payload: Record<string, unknown> = {
    id: item.id.slice(0, 128),
    type: item.type,
    categoryId: item.categoryId,
    title: String(item.title || '').trim().slice(0, 200) || 'عمل بدون عنوان',
    originalTitle:
      String(item.originalTitle || item.title || '').trim().slice(0, 200) ||
      'EGYFLIX',
    year: Math.min(2035, Math.max(1950, Number(item.year) || 2026)),
    rating: Math.min(10, Math.max(0, Number(item.rating) || 8.0)),
    quality: String(item.quality || '1080p FHD').trim().slice(0, 40),
    country: String(item.country || 'الولايات المتحدة').trim().slice(0, 80),
    genres: safeGenres,
    synopsis:
      String(item.synopsis || '').trim().slice(0, 2000) ||
      `مشاهدة ${item.title} مترجم كامل بأعلى جودة على ايجي فليكس EGYFLIX.`,
    cast: safeCast,
    views: Math.max(0, Number(item.views) || 0),
    deleted,
    updatedAt: new Date().toISOString(),
    updatedBy: uid,
    createdAt: existingCreatedAt || serverTimestamp(),
    serverUpdatedAt: serverTimestamp(),
  };

  if (safeKeywords.length > 0) payload.keywords = safeKeywords;
  if (item.duration) payload.duration = String(item.duration).slice(0, 60);
  if (item.posterUrl) payload.posterUrl = String(item.posterUrl).slice(0, 600);
  if (item.backdropUrl) payload.backdropUrl = String(item.backdropUrl).slice(0, 600);
  if (item.downloadUrl) payload.downloadUrl = String(item.downloadUrl).slice(0, 600);
  if (item.posterTheme) payload.posterTheme = item.posterTheme;
  if (typeof item.isFeatured === 'boolean') payload.isFeatured = item.isFeatured;
  if (typeof item.isExclusive === 'boolean') payload.isExclusive = item.isExclusive;

  if (Array.isArray(item.servers) && item.servers.length > 0) {
    payload.servers = item.servers.slice(0, 6).map((srv, idx) => ({
      id: String(srv.id || `${item.id}-s${idx + 1}`),
      name: String(srv.name || `سيرفر ${idx + 1}`).slice(0, 80),
      quality: String(srv.quality || item.quality || '1080p FHD').slice(0, 40),
      url: String(srv.url || '').trim().slice(0, 500),
      type: srv.type || 'embed',
    }));
  }

  if (Array.isArray(item.seasons) && item.seasons.length > 0) {
    payload.seasons = item.seasons.slice(0, 15).map((season) => ({
      id: String(season.id || `${item.id}-s${season.seasonNumber}`),
      seasonNumber: Number(season.seasonNumber) || 1,
      title: String(season.title || `الموسم ${season.seasonNumber}`).slice(0, 80),
      episodes: (season.episodes || []).map((ep) => ({
        id: String(ep.id || `${item.id}-s${season.seasonNumber}-ep-${ep.episodeNumber}`),
        episodeNumber: Number(ep.episodeNumber) || 1,
        title: String(ep.title || `الحلقة ${ep.episodeNumber}`).slice(0, 120),
        duration: String(ep.duration || '48 دقيقة').slice(0, 40),
        description: String(ep.description || '').slice(0, 400),
        servers: (ep.servers || []).slice(0, 6).map((srv, idx) => ({
          id: String(srv.id || `${item.id}-ep${ep.episodeNumber}-s${idx + 1}`),
          name: String(srv.name || `سيرفر ${idx + 1}`).slice(0, 80),
          quality: String(srv.quality || item.quality || '1080p FHD').slice(0, 40),
          url: String(srv.url || '').trim().slice(0, 500),
          type: srv.type || 'embed',
        })),
        ...(ep.downloadUrl ? { downloadUrl: String(ep.downloadUrl).slice(0, 500) } : {}),
      })),
    }));
  }

  return payload;
}

export function mergeCatalogWithOverrides(
  baseCatalog: MediaItem[],
  overrides: Map<string, CloudMediaOverride>
): MediaItem[] {
  const customAdditions: MediaItem[] = [];
  const mergedBase: MediaItem[] = [];

  overrides.forEach((ov, id) => {
    if (!BUILTIN_IDS.has(id) && !ov.deleted) {
      customAdditions.push(ov);
    }
  });

  customAdditions.sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));

  for (const baseItem of baseCatalog) {
    const ov = overrides.get(baseItem.id);
    if (ov) {
      if (!ov.deleted) {
        mergedBase.push(ov);
      }
    } else {
      mergedBase.push(baseItem);
    }
  }

  return [...customAdditions, ...mergedBase];
}

export async function fetchCatalogOverridesOnce(): Promise<Map<string, CloudMediaOverride>> {
  const colRef = collection(db, EGYFLIX_MEDIA_COLLECTION);
  let snapshot;
  try {
    snapshot = await getDocsFromServer(colRef);
  } catch {
    snapshot = await getDocs(colRef);
  }
  const map = new Map<string, CloudMediaOverride>();
  snapshot.forEach((docSnap) => {
    const data = docSnap.data() as CloudMediaOverride;
    if (data && (data.id || docSnap.id)) {
      map.set(data.id || docSnap.id, {
        ...data,
        id: data.id || docSnap.id,
        deleted: Boolean(data.deleted),
      });
    }
  });
  return map;
}

export async function fetchSiteAdSettingsOnce(): Promise<Partial<AdSettings> | null> {
  const ref = doc(db, EGYFLIX_SETTINGS_COLLECTION, 'ads');
  let snap;
  try {
    snap = await getDocFromServer(ref);
  } catch {
    snap = await getDoc(ref);
  }
  return snap.exists() ? (snap.data() as Partial<AdSettings>) : null;
}

export function subscribeCatalogOverrides(
  onUpdate: (overrides: Map<string, CloudMediaOverride>) => void
): () => void {
  const colRef = collection(db, EGYFLIX_MEDIA_COLLECTION);
  return onSnapshot(
    colRef,
    (snapshot) => {
      const map = new Map<string, CloudMediaOverride>();
      snapshot.forEach((docSnap) => {
        const data = docSnap.data() as CloudMediaOverride;
        if (data && (data.id || docSnap.id)) {
          map.set(data.id || docSnap.id, {
            ...data,
            id: data.id || docSnap.id,
            deleted: Boolean(data.deleted),
          });
        }
      });
      onUpdate(map);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, EGYFLIX_MEDIA_COLLECTION);
    }
  );
}

export function subscribeSiteAdSettings(
  onUpdate: (ads: Partial<AdSettings> | null) => void
): () => void {
  const ref = doc(db, EGYFLIX_SETTINGS_COLLECTION, 'ads');
  return onSnapshot(
    ref,
    (snap) => {
      if (snap.exists()) {
        onUpdate(snap.data() as Partial<AdSettings>);
      } else {
        onUpdate(null);
      }
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, `${EGYFLIX_SETTINGS_COLLECTION}/ads`);
    }
  );
}

export async function saveCatalogItemToCloud(item: MediaItem): Promise<void> {
  if (!isAnyAdminSession()) throw new Error('يجب تسجيل الدخول كمشرف أولاً.');
  const uid = auth.currentUser?.uid || 'egyflix-admin';

  const docPath = `${EGYFLIX_MEDIA_COLLECTION}/${item.id}`;
  const docRef = doc(db, EGYFLIX_MEDIA_COLLECTION, item.id);
  try {
    const existingSnap = await getDoc(docRef);
    const existingCreatedAt = existingSnap.exists()
      ? existingSnap.data()?.createdAt
      : undefined;
    const payload = sanitizeMediaPayload(item, false, uid, existingCreatedAt);
    await setDoc(docRef, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, docPath);
  }
}

export async function deleteCatalogItemInCloud(item: MediaItem): Promise<void> {
  if (!isAnyAdminSession()) throw new Error('يجب تسجيل الدخول كمشرف أولاً.');
  const uid = auth.currentUser?.uid || 'egyflix-admin';

  const docPath = `${EGYFLIX_MEDIA_COLLECTION}/${item.id}`;
  const docRef = doc(db, EGYFLIX_MEDIA_COLLECTION, item.id);
  try {
    if (BUILTIN_IDS.has(item.id)) {
      const existingSnap = await getDoc(docRef);
      const existingCreatedAt = existingSnap.exists()
        ? existingSnap.data()?.createdAt
        : undefined;
      const payload = sanitizeMediaPayload(item, true, uid, existingCreatedAt);
      await setDoc(docRef, payload);
    } else {
      await deleteDoc(docRef);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}

export async function saveAdSettingsToCloud(ads: AdSettings): Promise<void> {
  if (!isAnyAdminSession()) throw new Error('يجب تسجيل الدخول كمشرف أولاً.');
  const uid = auth.currentUser?.uid || 'egyflix-admin';

  const docPath = `${EGYFLIX_SETTINGS_COLLECTION}/ads`;
  try {
    await setDoc(doc(db, EGYFLIX_SETTINGS_COLLECTION, 'ads'), {
      isEnabled: Boolean(ads.isEnabled),
      headerScript: String(ads.headerScript || '').slice(0, 5000),
      homeBannerHtml: String(ads.homeBannerHtml || '').slice(0, 5000),
      playerBannerHtml: String(ads.playerBannerHtml || '').slice(0, 5000),
      episodesBannerHtml: String(ads.episodesBannerHtml || '').slice(0, 5000),
      smartlinkUrl: String(ads.smartlinkUrl || '').slice(0, 600),
      updatedBy: uid,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, docPath);
  }
}

export async function resetCatalogInCloud(overrideIds: string[]): Promise<void> {
  if (!isAnyAdminSession()) throw new Error('يجب تسجيل الدخول كمشرف أولاً.');
  if (overrideIds.length === 0) return;

  try {
    for (let i = 0; i < overrideIds.length; i += 400) {
      const batch = writeBatch(db);
      for (const id of overrideIds.slice(i, i + 400)) {
        batch.delete(doc(db, EGYFLIX_MEDIA_COLLECTION, id));
      }
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, EGYFLIX_MEDIA_COLLECTION);
  }
}
