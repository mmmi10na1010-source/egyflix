import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let cachedShellHtml = null;
let cachedSeoCatalog = null;
let cachedFirebaseConfig = null;

function readFirstExisting(candidates) {
  for (const p of candidates) {
    try {
      if (fs.existsSync(p)) {
        return fs.readFileSync(p, 'utf8');
      }
    } catch {
      // try next
    }
  }
  return null;
}

function getShellHtml() {
  if (cachedShellHtml) return cachedShellHtml;
  const loaded = readFirstExisting([
    path.join(__dirname, '_shell.html'),
    path.join(__dirname, '..', 'dist', '_shell.html'),
    path.join(__dirname, '..', 'dist', 'index.html'),
    path.join(__dirname, '..', 'index.html'),
    path.join(process.cwd(), 'dist', '_shell.html'),
    path.join(process.cwd(), 'dist', 'index.html'),
    path.join(process.cwd(), 'index.html')
  ]);
  if (loaded) {
    cachedShellHtml = loaded;
    return cachedShellHtml;
  }
  return '<!doctype html><html><head><title>EGYFLIX</title></head><body><div id="root"></div></body></html>';
}

function getSeoCatalog() {
  if (cachedSeoCatalog) return cachedSeoCatalog;
  const raw = readFirstExisting([
    path.join(__dirname, '_seoManifest.json'),
    path.join(__dirname, '..', 'src', 'data', 'seoManifest.json'),
    path.join(process.cwd(), 'src', 'data', 'seoManifest.json')
  ]);
  try {
    cachedSeoCatalog = raw ? JSON.parse(raw) : [];
  } catch {
    cachedSeoCatalog = [];
  }
  return cachedSeoCatalog;
}

function getFirebaseConfig() {
  if (cachedFirebaseConfig) return cachedFirebaseConfig;
  const raw = readFirstExisting([
    path.join(__dirname, '_firebase-config.json'),
    path.join(__dirname, '..', 'firebase-applet-config.json'),
    path.join(process.cwd(), 'firebase-applet-config.json')
  ]);
  try {
    cachedFirebaseConfig = raw ? JSON.parse(raw) : {};
  } catch {
    cachedFirebaseConfig = {};
  }
  return cachedFirebaseConfig;
}

const SEO_CATALOG = getSeoCatalog();
const firebaseConfig = getFirebaseConfig();

const SITE_NAME = 'EGYFLIX ايجي فليكس';
const INDEXNOW_KEY = 'egyflix9f4c2a8e1b7d3056a4e8c2f1';
const DEFAULT_DESC =
  'EGYFLIX ايجي فليكس — Watch & download foreign movies, series, and Animation dubbed & subbed in HD & 4K | مشاهدة أحدث الأفلام والمسلسلات والأنيميشن الأجنبي مترجم ومدبلج للعربية.';
const SITEMAP_CHUNK_SIZE = 5000;

const CATEGORY_MAP = {
  foreign_marvel: { tab: 'marvel', titleAr: 'عالم مارفيل وسبايدرمان' },
  foreign_horror: { tab: 'horror', titleAr: 'أفلام ومسلسلات الرعب' },
  foreign_cartoons: { tab: 'cartoons', titleAr: 'كرتون وأنيميشن (مترجم ومدبلج)' },
  foreign_action: { tab: 'action', titleAr: 'أكشن وإثارة أجنبية' },
  foreign_drama: { tab: 'drama', titleAr: 'دراما أجنبية مترجمة' },
  foreign_scifi: { tab: 'scifi', titleAr: 'خيال علمي وفانتازيا' },
  foreign_movies: { tab: 'movies', titleAr: 'أفلام أجنبية مترجمة' },
};

const ALL_TABS = [
  {
    tab: 'marvel',
    label: 'عالم مارفيل وسبايدرمان',
    title: `أفلام عالم مارفيل وسبايدرمان والمعاقب مترجمة كاملة | ${SITE_NAME}`,
    description:
      'مشاهدة وتحميل جميع أفلام عالم مارفيل MCU وأفلام سبايدرمان والمعاقب Punisher مترجمة للعربية كاملة بجودة FHD و 4K على EGYFLIX ايجي فليكس.',
  },
  {
    tab: 'horror',
    label: 'أفلام ومسلسلات الرعب',
    title: `أفلام ومسلسلات الرعب الأجنبية المترجمة | ${SITE_NAME}`,
    description:
      'شاهد أقوى أفلام ومسلسلات الرعب والغموض والإثارة الأجنبية المترجمة للعربية كاملة بأعلى جودة HD على ايجي فليكس EGYFLIX.',
  },
  {
    tab: 'cartoons',
    label: 'Animation & Cartoons — أنيميشن وكرتون مترجم ومدبلج',
    title: `Animation & Cartoons — أفلام ومسلسلات الأنيميشن والكرتون مترجم ومدبلج | ${SITE_NAME}`,
    description:
      'مشاهدة وتحميل أحدث أفلام ومسلسلات الكرتون والأنيميشن العالمية مترجمة ومدبلجة للعربية بجودة عالية HD على EGYFLIX ايجي فليكس.',
  },
  {
    tab: 'action',
    label: 'أكشن وإثارة أجنبية',
    title: `أفلام ومسلسلات الأكشن والإثارة الأجنبية المترجمة | ${SITE_NAME}`,
    description:
      'أقوى أفلام ومسلسلات الأكشن والجريمة والإثارة الأجنبية المترجمة للعربية كاملة بجودة 1080p FHD على منصة ايجي فليكس EGYFLIX.',
  },
  {
    tab: 'drama',
    label: 'دراما أجنبية مترجمة',
    title: `مسلسلات وأفلام الدراما الأجنبية المترجمة | ${SITE_NAME}`,
    description:
      'شاهد أحدث مسلسلات وأفلام الدراما العالمية المترجمة للعربية كاملة الحلقات بجودة FHD على موقع ايجي فليكس EGYFLIX.',
  },
  {
    tab: 'scifi',
    label: 'خيال علمي وفانتازيا',
    title: `أعمال الخيال العلمي والفانتازيا الأجنبية المترجمة | ${SITE_NAME}`,
    description:
      'أضخم مسلسلات وأفلام الخيال العلمي والفانتازيا المترجمة للعربية بأعلى جودة 4K و FHD على ايجي فليكس EGYFLIX.',
  },
  {
    tab: 'movies',
    label: 'أفلام أجنبية مترجمة',
    title: `الأفلام الأجنبية المترجمة 2024 - 2026 | ${SITE_NAME}`,
    description:
      'مشاهدة وتحميل أحدث أفلام هوليوود والسينما العالمية الأجنبية المترجمة للعربية 2024 و 2025 و 2026 بجودة عالية HD.',
  },
  {
    tab: 'series',
    label: 'المسلسلات الأجنبية الكاملة',
    title: `المسلسلات الأجنبية المترجمة كاملة المواسم | ${SITE_NAME}`,
    description:
      'تصفح ومشاهدة كافة مواسم وحلقات أشهر المسلسلات الأجنبية المترجمة للعربية كاملة بدون تقطيع على ايجي فليكس EGYFLIX.',
  },
];

const VALID_INDEXABLE_TABS = new Set(ALL_TABS.map((t) => t.tab));

function normalizeDate(raw) {
  if (!raw) return new Date().toISOString().slice(0, 10);
  const str = String(raw).trim();
  const match = str.match(/^(\d{4}-\d{2}-\d{2})/);
  if (match) return match[1];
  const parsed = new Date(str);
  if (!Number.isNaN(parsed.getTime())) {
    return parsed.toISOString().slice(0, 10);
  }
  return new Date().toISOString().slice(0, 10);
}

function resolveAbsUrl(origin, rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return '';
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (trimmed.startsWith('//')) return `https:${trimmed}`;
  return `${origin}${trimmed.startsWith('/') ? '' : '/'}${trimmed}`;
}

function toIsoDuration(raw) {
  if (!raw) return undefined;
  const s = String(raw);
  const hoursMatch = s.match(/(\d+)\s*(?:س|h|hr|hrs)/i);
  const minsMatch = s.match(/(\d+)\s*(?:د|m|min|mins|دقيقة)/i);
  const hrs = hoursMatch ? Number(hoursMatch[1]) : 0;
  const mins = minsMatch ? Number(minsMatch[1]) : 0;
  if (!hrs && !mins) return undefined;
  return `PT${hrs ? `${hrs}H` : ''}${mins ? `${mins}M` : ''}`;
}

function splitDualTitle(item) {
  const rawTitle = String(item?.title || '').trim();
  const orig = String(item?.originalTitle || '').trim();
  const sepIdx = rawTitle.indexOf(' — ');
  if (orig && sepIdx !== -1) {
    const english = rawTitle.slice(0, sepIdx).trim() || orig;
    const arabic = rawTitle.slice(sepIdx + 3).trim();
    return {
      english,
      arabic,
      combined: arabic ? `${english} — ${arabic}` : english,
    };
  }
  const english = orig || rawTitle || 'EGYFLIX';
  let arabic = rawTitle;
  if (orig && arabic.toLowerCase().includes(orig.toLowerCase())) {
    const esc = orig.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    arabic = arabic
      .replace(new RegExp(`\\(\\s*${esc}[^)]*\\)`, 'gi'), '')
      .replace(new RegExp(esc, 'gi'), '')
      .replace(/\s*[-–—|]+\s*$/g, '')
      .replace(/^\s*[-–—|]+\s*/g, '')
      .trim();
  }
  if (!/[\u0600-\u06FF]/.test(arabic)) arabic = '';
  return {
    english,
    arabic,
    combined: arabic ? `${english} — ${arabic}` : english,
  };
}

function decodeFirestoreValue(val) {
  if (!val || typeof val !== 'object') return undefined;
  if ('stringValue' in val) return val.stringValue;
  if ('booleanValue' in val) return val.booleanValue;
  if ('integerValue' in val) return Number(val.integerValue);
  if ('doubleValue' in val) return Number(val.doubleValue);
  if ('timestampValue' in val) return val.timestampValue;
  if ('nullValue' in val) return null;
  if ('arrayValue' in val) {
    return (val.arrayValue.values || []).map(decodeFirestoreValue);
  }
  if ('mapValue' in val) {
    const out = {};
    const fields = val.mapValue.fields || {};
    for (const k of Object.keys(fields)) {
      out[k] = decodeFirestoreValue(fields[k]);
    }
    return out;
  }
  return undefined;
}

function normalizeSeasons(seasonsRaw) {
  if (!Array.isArray(seasonsRaw)) return [];
  return seasonsRaw.map((s) => ({
    seasonNumber: Number(s.seasonNumber) || 1,
    title: s.title || `الموسم ${s.seasonNumber || 1}`,
    episodes: Array.isArray(s.episodes)
      ? s.episodes.map((ep) =>
          typeof ep === 'number'
            ? { episodeNumber: ep, title: `الحلقة ${ep}`, duration: '', description: '' }
            : {
                episodeNumber: Number(ep?.episodeNumber) || 1,
                title: ep?.title || `الحلقة ${ep?.episodeNumber || 1}`,
                duration: ep?.duration || '',
                description: ep?.description || '',
              }
        )
      : [],
  }));
}

async function fetchLiveSeoCatalog() {
  const baseIds = new Set(SEO_CATALOG.map((x) => x.id));
  const overrides = new Map();

  try {
    const endpoint = `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/${firebaseConfig.firestoreDatabaseId}/documents:runQuery?key=${firebaseConfig.apiKey}`;
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        structuredQuery: {
          from: [{ collectionId: 'egyflix_media_items' }],
          limit: 1000,
        },
      }),
    });

    if (res.ok) {
      const rows = await res.json();
      if (Array.isArray(rows)) {
        for (const row of rows) {
          const fields = row?.document?.fields;
          if (!fields) continue;
          const docObj = {};
          for (const k of Object.keys(fields)) {
            docObj[k] = decodeFirestoreValue(fields[k]);
          }
          if (!docObj.id) continue;

          overrides.set(docObj.id, {
            id: docObj.id,
            type: docObj.type || 'movie',
            categoryId: docObj.categoryId || 'foreign_movies',
            title: docObj.title || docObj.id,
            originalTitle: docObj.originalTitle || docObj.title || '',
            year: Number(docObj.year) || 2026,
            rating: Number(docObj.rating) || 8.0,
            quality: docObj.quality || '1080p FHD',
            duration: docObj.duration || '',
            country: docObj.country || '',
            genres: Array.isArray(docObj.genres) ? docObj.genres : [],
            synopsis: docObj.synopsis || '',
            cast: Array.isArray(docObj.cast) ? docObj.cast : [],
            posterUrl: docObj.posterUrl || '',
            backdropUrl: docObj.backdropUrl || '',
            updatedAt: normalizeDate(docObj.updatedAt),
            seasons: normalizeSeasons(docObj.seasons),
            deleted: Boolean(docObj.deleted),
          });
        }
      }
    }
  } catch {
    // Fallback gracefully to static manifest
  }

  const additions = [];
  for (const [id, ov] of overrides.entries()) {
    if (!baseIds.has(id) && !ov.deleted) {
      additions.push(ov);
    }
  }
  additions.sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));

  const mergedBase = [];
  for (const item of SEO_CATALOG) {
    const ov = overrides.get(item.id);
    if (ov) {
      if (!ov.deleted) mergedBase.push(ov);
    } else {
      mergedBase.push({
        ...item,
        updatedAt: normalizeDate(item.updatedAt),
        seasons: normalizeSeasons(item.seasons),
      });
    }
  }

  return [...additions, ...mergedBase];
}

function escXml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function escHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function buildWatchUrl(origin, item, seasonNum, epNum) {
  const safeId = encodeURIComponent(item.id);
  if (item.type === 'series' && epNum != null) {
    if (seasonNum != null && (item.seasons?.length || 0) > 1) {
      return `${origin}/watch/${safeId}/s/${seasonNum}/ep/${epNum}`;
    }
    return `${origin}/watch/${safeId}/ep/${epNum}`;
  }
  return `${origin}/watch/${safeId}`;
}

function collectSitemapEntries(origin, catalog) {
  const today = new Date().toISOString().slice(0, 10);
  const seenLocs = new Set();
  const entries = [];

  const pushEntry = (loc, lastmod, changefreq, priority, imgBlock = '') => {
    if (seenLocs.has(loc)) return;
    seenLocs.add(loc);
    entries.push(
      `  <url><loc>${escXml(loc)}</loc><lastmod>${normalizeDate(lastmod)}</lastmod><changefreq>${changefreq}</changefreq><priority>${priority}</priority>${imgBlock}</url>`
    );
  };

  pushEntry(`${origin}/`, today, 'hourly', '1.0');

  for (const { tab } of ALL_TABS) {
    pushEntry(`${origin}/?tab=${tab}`, today, 'daily', '0.9');
  }

  for (const item of catalog) {
    if (!item?.id || item.deleted) continue;
    const baseLoc = `${origin}/watch/${encodeURIComponent(item.id)}`;
    const absPoster = resolveAbsUrl(origin, item.posterUrl);
    const imgBlock = absPoster
      ? `<image:image><image:loc>${escXml(absPoster)}</image:loc><image:title>${escXml(item.title)}</image:title></image:image>`
      : '';
    pushEntry(baseLoc, item.updatedAt || today, 'weekly', '0.9', imgBlock);

    if (item.type === 'series' && Array.isArray(item.seasons)) {
      for (const s of item.seasons) {
        const sortedEps = [...(s.episodes || [])].sort(
          (a, b) => (a.episodeNumber ?? a) - (b.episodeNumber ?? b)
        );
        for (const ep of sortedEps) {
          const epNum = typeof ep === 'number' ? ep : ep.episodeNumber;
          if (epNum == null) continue;
          const epLoc = buildWatchUrl(origin, item, s.seasonNumber, epNum);
          pushEntry(epLoc, item.updatedAt || today, 'weekly', '0.8', imgBlock);
        }
      }
    }
  }

  return entries;
}

function buildSitemapXml(origin, catalog, pageIndex = null) {
  const entries = collectSitemapEntries(origin, catalog);
  if (pageIndex === null && entries.length > SITEMAP_CHUNK_SIZE) {
    const today = new Date().toISOString().slice(0, 10);
    const totalPages = Math.ceil(entries.length / SITEMAP_CHUNK_SIZE);
    const sitemaps = [];
    for (let i = 1; i <= totalPages; i++) {
      sitemaps.push(
        `  <sitemap><loc>${escXml(origin)}/sitemap-${i}.xml</loc><lastmod>${today}</lastmod></sitemap>`
      );
    }
    return `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemaps.join('\n')}\n</sitemapindex>`;
  }

  let slice = entries;
  if (pageIndex !== null) {
    const start = (pageIndex - 1) * SITEMAP_CHUNK_SIZE;
    slice = entries.slice(start, start + SITEMAP_CHUNK_SIZE);
    if (slice.length === 0) return null;
  }

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${slice.join('\n')}\n</urlset>`;
}

function buildRssXml(origin, catalog) {
  const sorted = [...catalog]
    .filter((i) => !i.deleted)
    .sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));

  const itemsXml = sorted
    .slice(0, 50)
    .map((item) => {
      const link = `${origin}/watch/${encodeURIComponent(item.id)}`;
      const absPoster = resolveAbsUrl(origin, item.posterUrl);
      const enc = absPoster ? `\n      <enclosure url="${escXml(absPoster)}" type="image/jpeg" />` : '';
      return `    <item>\n      <title>${escXml(`${item.title} (${item.year})`)}</title>\n      <link>${escXml(link)}</link>\n      <guid isPermaLink="true">${escXml(link)}</guid>\n      <pubDate>${new Date(`${normalizeDate(item.updatedAt)}T00:00:00Z`).toUTCString()}</pubDate>\n      <description>${escXml(item.synopsis)}</description>${enc}\n    </item>`;
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">\n  <channel>\n    <title>${escXml(SITE_NAME)}</title>\n    <link>${escXml(origin)}/</link>\n    <atom:link href="${escXml(origin)}/rss.xml" rel="self" type="application/rss+xml" />\n    <description>${escXml(DEFAULT_DESC)}</description>\n    <language>ar</language>\n${itemsXml}\n  </channel>\n</rss>`;
}

function filterByTab(tab, catalog) {
  if (!tab || tab === 'home') return catalog;
  if (tab === 'movies') return catalog.filter((i) => i.type === 'movie');
  if (tab === 'series') return catalog.filter((i) => i.type === 'series');
  if (tab === 'marvel') {
    return catalog.filter(
      (i) => i.categoryId === 'foreign_marvel' || (i.genres || []).includes('مارفيل')
    );
  }
  if (tab === 'horror') {
    return catalog.filter(
      (i) => i.categoryId === 'foreign_horror' || (i.genres || []).includes('رعب')
    );
  }
  if (tab === 'cartoons') {
    return catalog.filter(
      (i) =>
        i.categoryId === 'foreign_cartoons' ||
        (i.genres || []).some((g) => g === 'كرتون' || g === 'أنيميشن')
    );
  }
  if (tab === 'drama') {
    return catalog.filter(
      (i) => i.categoryId === 'foreign_drama' || (i.genres || []).includes('دراما')
    );
  }
  if (tab === 'scifi') {
    return catalog.filter(
      (i) =>
        i.categoryId === 'foreign_scifi' ||
        (i.genres || []).some((g) => g === 'خيال علمي' || g === 'فانتازيا')
    );
  }
  if (tab === 'action') {
    return catalog.filter(
      (i) =>
        i.categoryId === 'foreign_action' ||
        (i.genres || []).some((g) => g === 'أكشن' || g === 'جريمة' || g === 'إثارة')
    );
  }
  return catalog;
}

function pickRelatedItems(item, catalog) {
  const itemGenres = new Set(item.genres || []);
  return catalog
    .filter((x) => x.id !== item.id && !x.deleted)
    .map((x) => {
      let score = 0;
      if (x.categoryId && item.categoryId && x.categoryId === item.categoryId) score += 10;
      if (x.type === item.type) score += 2;
      for (const g of x.genres || []) {
        if (itemGenres.has(g)) score += 3;
      }
      return { x, score };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 12)
    .map((entry) => entry.x);
}

function buildSsrBody(origin, seo, catalog) {
  const navLinks = ALL_TABS.map(
    ({ tab: t, label }) => `<a href="${escHtml(origin)}/?tab=${t}">${escHtml(label)}</a>`
  ).join(' · ');

  if (seo.isNotFound) {
    return `<main dir="rtl" lang="ar" style="background:#060608;color:#f4f4f5;padding:32px 16px;font-family:Cairo,sans-serif;text-align:center">
      <header><nav><a href="${escHtml(origin)}/">${escHtml(SITE_NAME)}</a> | ${navLinks}</nav></header>
      <h1>الصفحة غير موجودة (404)</h1>
      <p>عذراً، الفيلم أو المسلسل أو الحلقة المطلوبة غير متوفرة أو تم نقلها.</p>
      <p><a href="${escHtml(origin)}/">العودة إلى الصفحة الرئيسية</a></p>
    </main>`;
  }

  if (seo.matchedItem) {
    const item = seo.matchedItem;
    const catInfo = CATEGORY_MAP[item.categoryId];
    const absPoster = resolveAbsUrl(origin, item.posterUrl);
    const { combined } = splitDualTitle(item);
    const breadcrumbParts = [
      `<a href="${escHtml(origin)}/">الرئيسية</a>`,
      catInfo
        ? `<a href="${escHtml(origin)}/?tab=${catInfo.tab}">${escHtml(catInfo.titleAr)}</a>`
        : null,
      `<a href="${escHtml(origin)}/watch/${escHtml(encodeURIComponent(item.id))}">${escHtml(combined)}</a>`,
      seo.matchedEpisode != null ? `<span>الحلقة ${seo.matchedEpisode}</span>` : null,
    ].filter(Boolean);

    const prevNextHtml = [
      seo.prevUrl ? `<a href="${escHtml(seo.prevUrl)}">الحلقة السابقة</a>` : null,
      seo.nextUrl ? `<a href="${escHtml(seo.nextUrl)}">الحلقة التالية</a>` : null,
    ]
      .filter(Boolean)
      .join(' · ');

    const episodesLinks =
      item.type === 'series' && Array.isArray(item.seasons)
        ? item.seasons
            .map((s) => {
              const eps = [...(s.episodes || [])]
                .sort((a, b) => (a.episodeNumber ?? a) - (b.episodeNumber ?? b))
                .map((ep) => {
                  const epNum = typeof ep === 'number' ? ep : ep.episodeNumber;
                  const epUrl = buildWatchUrl(origin, item, s.seasonNumber, epNum);
                  return `<a href="${escHtml(epUrl)}">${escHtml(combined)} ${escHtml(s.title || `الموسم ${s.seasonNumber}`)} الحلقة ${epNum}</a>`;
                })
                .join(' · ');
              return `<section><h2>${escHtml(s.title || `الموسم ${s.seasonNumber}`)}</h2><div>${eps}</div></section>`;
            })
            .join('\n')
        : '';

    const relatedLinks = pickRelatedItems(item, catalog)
      .map(
        (x) =>
          `<a href="${escHtml(origin)}/watch/${escHtml(encodeURIComponent(x.id))}">${escHtml(x.title)} (${x.year})</a>`
      )
      .join(' · ');

    const heading =
      item.type === 'series' && seo.matchedEpisode != null
        ? `مشاهدة ${combined}${seo.matchedSeasonObj && (item.seasons?.length || 0) > 1 ? ` ${seo.matchedSeasonObj.title}` : ''} الحلقة ${seo.matchedEpisode} مترجمة HD`
        : item.type === 'series'
          ? `مشاهدة مسلسل ${combined} (${item.year}) الأجنبي كامل مترجم`
          : `مشاهدة فيلم ${combined} (${item.year}) الأجنبي مترجم HD`;

    const epDesc = seo.matchedEpisodeObj?.description || item.synopsis;
    const metaSpecs = [
      item.year ? `السنة: ${item.year}` : null,
      item.quality ? `الجودة: ${item.quality}` : null,
      seo.matchedEpisodeObj?.duration || item.duration
        ? `المدة: ${seo.matchedEpisodeObj?.duration || item.duration}`
        : null,
      item.country ? `البلد: ${item.country}` : null,
    ]
      .filter(Boolean)
      .join(' · ');

    return `<main dir="rtl" lang="ar" style="background:#060608;color:#f4f4f5;padding:16px;font-family:Cairo,sans-serif">
      <header><nav aria-label="breadcrumb">${breadcrumbParts.join(' &gt; ')}</nav></header>
      <article>
        <h1>${escHtml(heading)}</h1>
        ${absPoster ? `<img src="${escHtml(absPoster)}" alt="${escHtml(`${combined} (${item.year}) — بوستر`)}" width="240" height="360" />` : ''}
        <p>${escHtml(epDesc)}</p>
        ${metaSpecs ? `<p>${escHtml(metaSpecs)}</p>` : ''}
        <p>${escHtml((item.genres || []).join('، '))}</p>
        ${item.cast?.length ? `<p>طاقم العمل: ${escHtml(item.cast.join('، '))}</p>` : ''}
        ${prevNextHtml ? `<nav aria-label="episode-navigation">${prevNextHtml}</nav>` : ''}
        ${episodesLinks}
      </article>
      <aside><h3>أعمال مشابهة على EGYFLIX</h3><div>${relatedLinks}</div></aside>
      <footer><nav>${navLinks}</nav></footer>
    </main>`;
  }

  if (seo.tab && seo.tab !== 'home') {
    const list = filterByTab(seo.tab, catalog);
    const cards = list
      .map((item) => {
        const absPoster = resolveAbsUrl(origin, item.posterUrl);
        return `<article>
          <a href="${escHtml(origin)}/watch/${escHtml(encodeURIComponent(item.id))}">
            ${absPoster ? `<img src="${escHtml(absPoster)}" alt="${escHtml(`${item.title} (${item.year})`)}" width="180" height="270" />` : ''}
            <h2>${escHtml(item.title)} (${item.year})</h2>
          </a>
          <p>${escHtml(item.synopsis)}</p>
        </article>`;
      })
      .join('\n');

    return `<main dir="rtl" lang="ar" style="background:#060608;color:#f4f4f5;padding:16px;font-family:Cairo,sans-serif">
      <header><nav><a href="${escHtml(origin)}/">${escHtml(SITE_NAME)}</a> | ${navLinks}</nav></header>
      <h1>${escHtml(seo.heading || seo.title)}</h1>
      <p>${escHtml(seo.description)}</p>
      <section>${cards}</section>
    </main>`;
  }

  // Homepage grouped cleanly by category + recent additions
  const sectionsHtml = Object.entries(CATEGORY_MAP)
    .map(([catId, meta]) => {
      const catItems = catalog.filter((i) => i.categoryId === catId).slice(0, 32);
      if (!catItems.length) return '';
      const cards = catItems
        .map((item) => {
          const absPoster = resolveAbsUrl(origin, item.posterUrl);
          return `<article>
            <a href="${escHtml(origin)}/watch/${escHtml(encodeURIComponent(item.id))}">
              ${absPoster ? `<img src="${escHtml(absPoster)}" alt="${escHtml(`${item.title} (${item.year})`)}" width="180" height="270" />` : ''}
              <h3>${escHtml(item.title)} (${item.year})</h3>
            </a>
            <p>${escHtml(item.synopsis)}</p>
          </article>`;
        })
        .join('\n');
      return `<section><h2><a href="${escHtml(origin)}/?tab=${meta.tab}">${escHtml(meta.titleAr)}</a></h2>${cards}</section>`;
    })
    .filter(Boolean)
    .join('\n');

  const uncategorized = catalog.filter((i) => !i.categoryId || !CATEGORY_MAP[i.categoryId]);
  const fallbackCards = (uncategorized.length ? uncategorized : []).map((item) => {
    const absPoster = resolveAbsUrl(origin, item.posterUrl);
    return `<article>
      <a href="${escHtml(origin)}/watch/${escHtml(encodeURIComponent(item.id))}">
        ${absPoster ? `<img src="${escHtml(absPoster)}" alt="${escHtml(`${item.title} (${item.year})`)}" width="180" height="270" />` : ''}
        <h3>${escHtml(item.title)} (${item.year})</h3>
      </a>
      <p>${escHtml(item.synopsis)}</p>
    </article>`;
  }).join('\n');

  return `<main dir="rtl" lang="ar" style="background:#060608;color:#f4f4f5;padding:16px;font-family:Cairo,sans-serif">
    <header><nav><a href="${escHtml(origin)}/">${escHtml(SITE_NAME)}</a> | ${navLinks}</nav></header>
    <h1>${escHtml(seo.heading || seo.title)}</h1>
    <p>${escHtml(seo.description)}</p>
    ${sectionsHtml}
    ${fallbackCards ? `<section><h2>أحدث الأعمال المضافة</h2>${fallbackCards}</section>` : ''}
  </main>`;
}

function resolveRouteSeo(url, catalog) {
  const origin = url.origin;
  const pathname = url.pathname || '/';
  const tab = url.searchParams.get('tab');
  const search = url.searchParams.get('search');
  const isPlayAlias = /^\/watch\/[^/]+\/play\/?$/.test(pathname);

  let status = 200;
  let isNotFound = false;
  let robots = 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';
  let title = `${SITE_NAME} | مشاهدة وتحميل الأفلام والمسلسلات الأجنبية المترجمة`;
  let heading = `${SITE_NAME} — أحدث الأفلام والمسلسلات والأنيميشن الأجنبي مترجم ومدبلج`;
  let description = DEFAULT_DESC;
  let canonical = `${origin}/`;
  let ogType = 'website';
  let image = '';
  let prevUrl = null;
  let nextUrl = null;
  let matchedItem = null;
  let matchedSeason = null;
  let matchedEpisode = null;
  let matchedSeasonObj = null;
  let matchedEpisodeObj = null;

  if (search !== null && search.trim()) {
    const q = search.trim();
    title = `نتائج البحث عن "${q}" | ${SITE_NAME}`;
    heading = `نتائج البحث عن "${q}"`;
    description = `نتائج البحث عن ${q} في أفلام ومسلسلات ايجي فليكس EGYFLIX الأجنبية المترجمة.`;
    canonical = `${origin}/`;
    robots = 'noindex, follow';
    return {
      status,
      isNotFound,
      robots,
      title,
      heading,
      description,
      canonical,
      ogType,
      image,
      prevUrl,
      nextUrl,
      matchedItem,
      matchedSeason,
      matchedEpisode,
      matchedSeasonObj,
      matchedEpisodeObj,
      tab: 'home',
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'SearchResultsPage',
        name: title,
        url: `${origin}/?search=${encodeURIComponent(q)}`,
      },
    };
  }

  if (tab !== null) {
    if (tab === 'mylist') {
      title = `قائمتي الخاصة | ${SITE_NAME}`;
      heading = 'قائمتي الخاصة';
      description = 'قائمة الأفلام والمسلسلات المحفوظة للمشاهدة لاحقاً على ايجي فليكس EGYFLIX.';
      canonical = `${origin}/`;
      robots = 'noindex, follow';
      return {
        status,
        isNotFound,
        robots,
        title,
        heading,
        description,
        canonical,
        ogType,
        image,
        prevUrl,
        nextUrl,
        matchedItem,
        matchedSeason,
        matchedEpisode,
        matchedSeasonObj,
        matchedEpisodeObj,
        tab: 'mylist',
        jsonLd: {
          '@context': 'https://schema.org',
          '@type': 'WebPage',
          name: title,
          url: `${origin}/?tab=mylist`,
        },
      };
    }

    if (tab === 'home') {
      canonical = `${origin}/`;
    } else if (VALID_INDEXABLE_TABS.has(tab)) {
      const tabInfo = ALL_TABS.find((t) => t.tab === tab);
      title = tabInfo.title;
      heading = tabInfo.label;
      description = tabInfo.description;
      canonical = `${origin}/?tab=${tab}`;
      const listPreview = filterByTab(tab, catalog).slice(0, 30);
      return {
        status,
        isNotFound,
        robots,
        title,
        heading,
        description,
        canonical,
        ogType,
        image,
        prevUrl,
        nextUrl,
        matchedItem,
        matchedSeason,
        matchedEpisode,
        matchedSeasonObj,
        matchedEpisodeObj,
        tab,
        jsonLd: {
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'BreadcrumbList',
              itemListElement: [
                { '@type': 'ListItem', position: 1, name: 'الرئيسية', item: `${origin}/` },
                { '@type': 'ListItem', position: 2, name: tabInfo.label, item: canonical },
              ],
            },
            {
              '@type': 'CollectionPage',
              name: title,
              description,
              url: canonical,
              inLanguage: ['ar', 'en'],
            },
            {
              '@type': 'ItemList',
              name: tabInfo.label,
              numberOfItems: listPreview.length,
              itemListElement: listPreview.map((item, idx) => ({
                '@type': 'ListItem',
                position: idx + 1,
                name: item.title,
                url: `${origin}/watch/${encodeURIComponent(item.id)}`,
              })),
            },
          ],
        },
      };
    } else {
      status = 404;
      isNotFound = true;
      robots = 'noindex, nofollow';
      title = `الصفحة غير موجودة (404) | ${SITE_NAME}`;
      description = 'عذراً، القسم المطلوب غير موجود على منصة ايجي فليكس EGYFLIX.';
      canonical = `${origin}/`;
      return {
        status,
        isNotFound,
        robots,
        title,
        heading,
        description,
        canonical,
        ogType,
        image,
        prevUrl,
        nextUrl,
        matchedItem,
        matchedSeason,
        matchedEpisode,
        matchedSeasonObj,
        matchedEpisodeObj,
        tab: 'home',
        jsonLd: { '@context': 'https://schema.org', '@type': 'WebPage', name: title },
      };
    }
  }

  if (pathname === '/' || pathname === '/index.html') {
    const listPreview = catalog.slice(0, 30);
    return {
      status,
      isNotFound,
      robots,
      title,
      heading,
      description,
      canonical,
      ogType,
      image,
      prevUrl,
      nextUrl,
      matchedItem,
      matchedSeason,
      matchedEpisode,
      matchedSeasonObj,
      matchedEpisodeObj,
      tab: 'home',
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'WebSite',
            '@id': `${origin}/#website`,
            name: SITE_NAME,
            alternateName: ['EGYFLIX', 'ايجي فليكس', 'إيجي فليكس', 'موقع ايجي فليكس', 'Egyflix'],
            url: `${origin}/`,
            description: DEFAULT_DESC,
            inLanguage: ['ar', 'en'],
            potentialAction: {
              '@type': 'SearchAction',
              target: `${origin}/?search={search_term_string}`,
              'query-input': 'required name=search_term_string',
            },
          },
          {
            '@type': 'Organization',
            '@id': `${origin}/#organization`,
            name: SITE_NAME,
            url: `${origin}/`,
            sameAs: [
              'https://kube-movie.mmmi10na1010.workers.dev/',
              'https://egy-turk.mmmi10na1010.workers.dev/',
              'https://egy-anime.mmmi10na1010.workers.dev/',
            ],
          },
          {
            '@type': 'ItemList',
            name: title,
            numberOfItems: listPreview.length,
            itemListElement: listPreview.map((item, idx) => ({
              '@type': 'ListItem',
              position: idx + 1,
              name: item.title,
              url: `${origin}/watch/${encodeURIComponent(item.id)}`,
            })),
          },
        ],
      },
    };
  }

  const watchMatch = pathname.match(
    /^\/watch\/([^/]+)(?:\/(?:(play)|s\/(\d+)\/ep\/(\d+)|ep\/(\d+)))?\/?$/
  );

  if (watchMatch) {
    const id = decodeURIComponent(watchMatch[1]);
    const item = catalog.find((x) => x.id === id && !x.deleted);
    const sNum = watchMatch[3] ? Number(watchMatch[3]) : null;
    const eNum = watchMatch[4] ? Number(watchMatch[4]) : watchMatch[5] ? Number(watchMatch[5]) : null;

    let validItemAndEp = Boolean(item);
    let seasonObj = null;
    let epObj = null;

    if (item && eNum != null) {
      if (item.type !== 'series' || !Array.isArray(item.seasons) || item.seasons.length === 0) {
        validItemAndEp = false;
      } else {
        seasonObj =
          sNum != null
            ? item.seasons.find((s) => s.seasonNumber === sNum)
            : item.seasons[0];
        if (!seasonObj) {
          validItemAndEp = false;
        } else {
          epObj = (seasonObj.episodes || []).find(
            (e) => (typeof e === 'number' ? e : e.episodeNumber) === eNum
          );
          if (!epObj) {
            validItemAndEp = false;
          }
        }
      }
    }

    if (validItemAndEp && item) {
      matchedItem = item;
      matchedSeason = seasonObj ? seasonObj.seasonNumber : sNum;
      matchedEpisode = eNum;
      matchedSeasonObj = seasonObj;
      matchedEpisodeObj = typeof epObj === 'object' ? epObj : null;
      image = resolveAbsUrl(origin, item.posterUrl);
      canonical = buildWatchUrl(origin, item, matchedSeason, matchedEpisode);

      if (isPlayAlias) {
        robots = 'noindex, follow';
      }

      const { english, arabic, combined } = splitDualTitle(item);
      const isAnimation =
        item.categoryId === 'foreign_cartoons' ||
        (item.genres || []).some((g) => g === 'كرتون' || g === 'أنيميشن');
      const animHint = isAnimation ? 'Animation · أنيميشن ' : '';

      if (item.type === 'series' && eNum != null && seasonObj) {
        const sLabel =
          (item.seasons?.length || 0) > 1 ? `S${seasonObj.seasonNumber} · ${seasonObj.title} ` : '';
        title = `${english}${arabic ? ` — ${arabic}` : ''} ${sLabel}Ep ${eNum} الحلقة ${eNum} | ${SITE_NAME}`;
        description = `Watch ${animHint}${english}${arabic ? ` (${arabic})` : ''} ${sLabel}Episode ${eNum} (الحلقة ${eNum}) subbed/dubbed ${item.quality || 'HD'}. ${matchedEpisodeObj?.description || item.synopsis}`;
        ogType = 'video.episode';

        const sortedEps = [...(seasonObj.episodes || [])].sort(
          (a, b) => (a.episodeNumber ?? a) - (b.episodeNumber ?? b)
        );
        const idx = sortedEps.findIndex((e) => (e.episodeNumber ?? e) === eNum);
        if (idx > 0) {
          const prevNum = sortedEps[idx - 1].episodeNumber ?? sortedEps[idx - 1];
          prevUrl = buildWatchUrl(origin, item, seasonObj.seasonNumber, prevNum);
        }
        if (idx >= 0 && idx < sortedEps.length - 1) {
          const nextNum = sortedEps[idx + 1].episodeNumber ?? sortedEps[idx + 1];
          nextUrl = buildWatchUrl(origin, item, seasonObj.seasonNumber, nextNum);
        }
      } else if (item.type === 'series') {
        title = `${english}${arabic ? ` — ${arabic}` : ''} (${item.year}) ${animHint}Full Series | ${SITE_NAME}`;
        description = `Watch & download ${animHint}${english}${arabic ? ` (${arabic})` : ''} (${item.year}) all seasons & episodes subbed/dubbed ${item.quality || 'HD'}. ${item.synopsis}`;
        ogType = 'video.tv_show';
      } else {
        title = `${english}${arabic ? ` — ${arabic}` : ''} (${item.year}) ${animHint}HD | ${SITE_NAME}`;
        description = `Watch & download ${animHint}${english}${arabic ? ` (${arabic})` : ''} (${item.year}) subbed/dubbed ${item.quality || 'HD'}. ${item.synopsis}`;
        ogType = 'video.movie';
      }

      const catInfo = CATEGORY_MAP[item.categoryId];
      const breadcrumbItems = [
        { '@type': 'ListItem', position: 1, name: 'الرئيسية', item: `${origin}/` },
        ...(catInfo
          ? [
              {
                '@type': 'ListItem',
                position: 2,
                name: catInfo.titleAr,
                item: `${origin}/?tab=${catInfo.tab}`,
              },
            ]
          : []),
        {
          '@type': 'ListItem',
          position: catInfo ? 3 : 2,
          name: combined,
          item: `${origin}/watch/${encodeURIComponent(item.id)}`,
        },
        ...(item.type === 'series' && eNum != null
          ? [
              {
                '@type': 'ListItem',
                position: catInfo ? 4 : 3,
                name: `Episode ${eNum} - الحلقة ${eNum}`,
                item: canonical,
              },
            ]
          : []),
      ];

      const mediaSchema = {
        '@type': item.type === 'series' ? (eNum != null ? 'TVEpisode' : 'TVSeries') : 'Movie',
        name: item.type === 'series' && eNum != null ? `${english} - Episode ${eNum}` : english,
        alternateName: arabic ? [arabic, combined] : combined,
        description,
        ...(image ? { image } : {}),
        datePublished: `${item.year}-01-01`,
        genre: isAnimation ? [...(item.genres || []), 'Animation', 'Cartoon'] : item.genres,
        inLanguage: ['en', 'ar'],
        url: canonical,
        ...(item.cast?.length
          ? { actor: item.cast.map((name) => ({ '@type': 'Person', name })) }
          : {}),
        ...(item.country
          ? { countryOfOrigin: { '@type': 'Country', name: item.country } }
          : {}),
      };

      const isoDur = toIsoDuration(matchedEpisodeObj?.duration || item.duration);
      if (isoDur && (item.type !== 'series' || eNum != null)) {
        mediaSchema.duration = isoDur;
      }

      if (item.type === 'series' && eNum == null && Array.isArray(item.seasons)) {
        mediaSchema.numberOfSeasons = item.seasons.length;
        mediaSchema.numberOfEpisodes = item.seasons.reduce(
          (sum, s) => sum + (s.episodes?.length || 0),
          0
        );
      }

      if (item.type === 'series' && eNum != null && seasonObj) {
        mediaSchema.episodeNumber = eNum;
        mediaSchema.partOfSeason = {
          '@type': 'TVSeason',
          seasonNumber: seasonObj.seasonNumber,
          name: seasonObj.title,
        };
        mediaSchema.partOfSeries = {
          '@type': 'TVSeries',
          name: english,
          alternateName: arabic || english,
          url: `${origin}/watch/${encodeURIComponent(item.id)}`,
        };
      }

      return {
        status,
        isNotFound,
        robots,
        title,
        heading,
        description,
        canonical,
        ogType,
        image,
        prevUrl,
        nextUrl,
        matchedItem,
        matchedSeason,
        matchedEpisode,
        matchedSeasonObj,
        matchedEpisodeObj,
        tab: null,
        jsonLd: {
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'BreadcrumbList',
              itemListElement: breadcrumbItems,
            },
            mediaSchema,
          ],
        },
      };
    }
  }

  // Any unmatched /watch/* or unknown route -> real HTTP 404
  return {
    status: 404,
    isNotFound: true,
    robots: 'noindex, nofollow',
    title: `الصفحة غير موجودة (404) | ${SITE_NAME}`,
    heading: 'الصفحة غير موجودة (404)',
    description: 'عذراً، الصفحة أو العمل المطلوب غير متوفر على منصة ايجي فليكس EGYFLIX.',
    canonical: `${origin}/`,
    ogType: 'website',
    image: '',
    prevUrl: null,
    nextUrl: null,
    matchedItem: null,
    matchedSeason: null,
    matchedEpisode: null,
    matchedSeasonObj: null,
    matchedEpisodeObj: null,
    tab: null,
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      name: `الصفحة غير موجودة (404) | ${SITE_NAME}`,
    },
  };
}

function tgDecodeXml(str = '') {
  return String(str)
    .replace(/^<!\[CDATA\[([\s\S]*?)\]\]>$/, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#39;/g, "'")
    .trim();
}

function tgParseRss(xml) {
  const items = [];
  const matches = xml.matchAll(/<item>([\s\S]*?)<\/item>/gi);
  for (const m of matches) {
    const block = m[1];
    const titleM = block.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    const linkM = block.match(/<link[^>]*>([\s\S]*?)<\/link>/i);
    const descM = block.match(/<description[^>]*>([\s\S]*?)<\/description>/i);
    const encM = block.match(/<enclosure[^>]+url=["']([^"']+)["']/i);
    const title = titleM ? tgDecodeXml(titleM[1]) : '';
    const link = linkM ? tgDecodeXml(linkM[1]) : '';
    const description = descM ? tgDecodeXml(descM[1]) : '';
    const posterUrl = encM ? tgDecodeXml(encM[1]) : '';
    if (title && link) items.push({ title, link, description, posterUrl });
  }
  return items;
}

async function tgPostItem(botToken, chatId, badge, subtitle, item) {
  const cleanDesc = (item.description || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  const shortDesc = cleanDesc.length > 260 ? cleanDesc.slice(0, 257) + '...' : cleanDesc;
  const captionLines = [
    `<b>${escHtml(badge)}</b>`,
    `<i>${escHtml(subtitle)}</i>`,
    '',
    `🎥 <b>${escHtml(item.title)}</b>`,
  ];
  if (shortDesc) captionLines.push('', `📝 ${escHtml(shortDesc)}`);
  captionLines.push('', '🔗 شاهد وحمّل الآن بأعلى جودة 👇');
  const caption = captionLines.join('\n');
  const reply_markup = {
    inline_keyboard: [[{ text: '▶️ مشاهدة وتحميل الآن', url: item.link }]],
  };

  if (item.posterUrl && /^https:\/\//i.test(item.posterUrl)) {
    const photoRes = await fetch(`https://api.telegram.org/bot${botToken}/sendPhoto`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        photo: item.posterUrl,
        caption,
        parse_mode: 'HTML',
        reply_markup,
      }),
    });
    const photoJson = await photoRes.json().catch(() => ({}));
    if (photoRes.ok && photoJson.ok) return;
  }

  await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      chat_id: chatId,
      text: caption,
      parse_mode: 'HTML',
      link_preview_options: { is_disabled: false },
      reply_markup,
    }),
  });
}

async function runTelegramCron(env) {
  const botToken = env?.TELEGRAM_BOT_TOKEN;
  const chatId = env?.TELEGRAM_CHAT_ID || '@egyflixx7';
  if (!botToken) return;

  const slot = Math.floor(Date.now() / (3 * 3600 * 1000));

  try {
    const egyflixCatalog = await fetchLiveSeoCatalog();
    if (egyflixCatalog.length > 0) {
      const picked = egyflixCatalog[slot % egyflixCatalog.length];
      await tgPostItem(botToken, chatId, '🎬 EGYFLIX ايجي فليكس', 'أفلام ومسلسلات وأنيميشن أجنبي', {
        title: `${picked.title} (${picked.year})`,
        link: `https://egyflix.mmmi10na1010.workers.dev/watch/${encodeURIComponent(picked.id)}`,
        description: picked.synopsis || '',
        posterUrl: picked.posterUrl || '',
      });
    }
  } catch (e) {
    console.error('Telegram cron egyflix error:', e);
  }

  const rssSites = [
    {
      badge: '🇹🇷 EGY TURK ايجي تورك',
      subtitle: 'مسلسلات وأفلام تركية مترجمة',
      rssUrl: 'https://egy-turk.mmmi10na1010.workers.dev/rss.xml',
    },
    {
      badge: '⚡ EgyAnime ايجي أنمي',
      subtitle: 'مسلسلات وأفلام أنمي مترجمة',
      rssUrl: 'https://egy-anime.mmmi10na1010.workers.dev/rss.xml',
    },
    {
      badge: '🔥 KuBe Movie كيوبي موفي',
      subtitle: 'أفلام ومسلسلات عربية وأجنبية',
      rssUrl: 'https://kube-movie.mmmi10na1010.workers.dev/rss.xml',
    },
  ];

  for (const s of rssSites) {
    try {
      const res = await fetch(s.rssUrl);
      if (!res.ok) continue;
      const items = tgParseRss(await res.text());
      if (items.length === 0) continue;
      const picked = items[slot % items.length];
      await tgPostItem(botToken, chatId, s.badge, s.subtitle, picked);
    } catch (e) {
      console.error('Telegram cron error:', s.rssUrl, e);
    }
  }
}

function injectHtmlSeo(html, origin, seo, catalog) {
  const headTags = [
    seo.image ? `<meta property="og:image" content="${escHtml(seo.image)}" />` : '',
    seo.image ? `<meta name="twitter:image" content="${escHtml(seo.image)}" />` : '',
    seo.prevUrl ? `<link rel="prev" href="${escHtml(seo.prevUrl)}" />` : '',
    seo.nextUrl ? `<link rel="next" href="${escHtml(seo.nextUrl)}" />` : '',
  ]
    .filter(Boolean)
    .join('\n    ');

  const ssrFallback = buildSsrBody(origin, seo, catalog);

  return html
    .replace(/<title>[\s\S]*?<\/title>/i, `<title>${escHtml(seo.title)}</title>`)
    .replace(
      /<meta\s+name="description"[\s\S]*?\/>/i,
      `<meta name="description" content="${escHtml(seo.description)}" />`
    )
    .replace(
      /<meta\s+name="robots"[\s\S]*?\/>/i,
      `<meta name="robots" content="${escHtml(seo.robots)}" />`
    )
    .replace(
      /<meta\s+name="googlebot"[\s\S]*?\/>/i,
      `<meta name="googlebot" content="${escHtml(seo.robots)}" />`
    )
    .replace(
      /<meta\s+property="og:title"[\s\S]*?\/>/i,
      `<meta property="og:title" content="${escHtml(seo.title)}" />`
    )
    .replace(
      /<meta\s+property="og:description"[\s\S]*?\/>/i,
      `<meta property="og:description" content="${escHtml(seo.description)}" />`
    )
    .replace(
      /<meta\s+name="twitter:title"[\s\S]*?\/>/i,
      `<meta name="twitter:title" content="${escHtml(seo.title)}" />`
    )
    .replace(
      /<meta\s+name="twitter:description"[\s\S]*?\/>/i,
      `<meta name="twitter:description" content="${escHtml(seo.description)}" />`
    )
    .replace(
      /<link\s+rel="canonical"[^>]*>/i,
      `<link rel="canonical" id="egyflix-canonical-link" href="${escHtml(seo.canonical)}" />`
    )
    .replace(
      /<meta\s+property="og:url"[^>]*>/i,
      `<meta property="og:url" content="${escHtml(seo.canonical)}" />`
    )
    .replace(
      /<meta\s+property="og:type"[^>]*>/i,
      `<meta property="og:type" content="${escHtml(seo.ogType)}" />`
    )
    .replace(
      /<script\s+id="egyflix-schema-jsonld"\s+type="application\/ld\+json">[\s\S]*?<\/script>/i,
      `<script id="egyflix-schema-jsonld" type="application/ld+json">${JSON.stringify(seo.jsonLd).replace(/<\/script/gi, '<\\/script')}</script>`
    )
    .replace('</head>', headTags ? `    ${headTags}\n  </head>` : '</head>')
    .replace(
      /<!-- EGYFLIX_SEO_ROOT_START -->[\s\S]*?<!-- EGYFLIX_SEO_ROOT_END -->/i,
      `<!-- EGYFLIX_SEO_ROOT_START --><div id="root">${ssrFallback}</div><!-- EGYFLIX_SEO_ROOT_END -->`
    );
}


const workerAdapter = {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = url.origin;

    if (url.pathname === '/sw.js') {
      const swBody = [
        'self.options = {',
        '    "domain": "5gvci.com",',
        '    "zoneId": 12414183',
        '}',
        'self.lary = ""',
        "importScripts('https://5gvci.com/act/files/service-worker.min.js?r=sw')",
      ].join('\n');
      return new Response(swBody, {
        headers: {
          'content-type': 'application/javascript; charset=utf-8',
          'service-worker-allowed': '/',
          'cache-control': 'public, max-age=3600',
        },
      });
    }

    if (url.pathname === '/googleffea9b8fd09541c4.html') {
      return new Response('google-site-verification: googleffea9b8fd09541c4.html', {
        status: 200,
        headers: {
          'content-type': 'text/html; charset=utf-8',
          'cache-control': 'public, max-age=3600',
        },
      });
    }

    if (url.pathname === '/googled9896eddae45373c.html') {
      return new Response('google-site-verification: googled9896eddae45373c.html', {
        status: 200,
        headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=300' },
      });
    }

    if (url.pathname === `/${INDEXNOW_KEY}.txt`) {
      return new Response(INDEXNOW_KEY, {
        status: 200,
        headers: {
          'content-type': 'text/plain; charset=utf-8',
          'cache-control': 'public, max-age=86400',
        },
      });
    }

    if (url.pathname === '/robots.txt') {
      const body = [
        'User-agent: *',
        'Allow: /',
        'Allow: /assets/',
        'Allow: /src/assets/',
        '',
        'User-agent: Googlebot',
        'Allow: /',
        'Allow: /assets/',
        'Allow: /src/assets/',
        '',
        'User-agent: Bingbot',
        'Allow: /',
        'Allow: /assets/',
        'Allow: /src/assets/',
        '',
        `Sitemap: ${origin}/sitemap.xml`,
        '',
      ].join('\n');
      return new Response(body, {
        status: 200,
        headers: {
          'content-type': 'text/plain; charset=utf-8',
          'cache-control': 'public, max-age=3600',
        },
      });
    }

    if (url.pathname === '/sitemap.xml') {
      const liveCatalog = await fetchLiveSeoCatalog();
      return new Response(buildSitemapXml(origin, liveCatalog), {
        status: 200,
        headers: {
          'content-type': 'application/xml; charset=utf-8',
          'cache-control': 'public, max-age=300',
        },
      });
    }

    const sitemapPageMatch = url.pathname.match(/^\/sitemap-(\d+)\.xml$/);
    if (sitemapPageMatch) {
      const pageNum = Number(sitemapPageMatch[1]);
      if (pageNum >= 1) {
        const liveCatalog = await fetchLiveSeoCatalog();
        const xml = buildSitemapXml(origin, liveCatalog, pageNum);
        if (xml) {
          return new Response(xml, {
            status: 200,
            headers: {
              'content-type': 'application/xml; charset=utf-8',
              'cache-control': 'public, max-age=300',
            },
          });
        }
      }
      return new Response('Sitemap Not Found', { status: 404 });
    }

    if (url.pathname === '/rss.xml' || url.pathname === '/feed.xml') {
      const liveCatalog = await fetchLiveSeoCatalog();
      return new Response(buildRssXml(origin, liveCatalog), {
        status: 200,
        headers: {
          'content-type': 'application/rss+xml; charset=utf-8',
          'cache-control': 'public, max-age=300',
        },
      });
    }

    // Legacy /?watch=<id> redirect to canonical /watch/<id>
    const watchQuery = url.searchParams.get('watch');
    if (watchQuery && (url.pathname === '/' || url.pathname === '/index.html')) {
      const liveCatalog = await fetchLiveSeoCatalog();
      const targetItem = liveCatalog.find((x) => x.id === watchQuery && !x.deleted);
      if (targetItem) {
        const sQ = url.searchParams.get('s');
        const epQ = url.searchParams.get('ep');
        const canonTarget = buildWatchUrl(
          origin,
          targetItem,
          sQ ? Number(sQ) : null,
          epQ ? Number(epQ) : null
        );
        return Response.redirect(canonTarget, 301);
      }
    }

    // Real static file extensions (excluding /watch/*) pass directly to ASSETS without SPA 200 fallback
    const isWatchPath = /^\/watch(\/|$)/.test(url.pathname);
    const hasFileExt = /\.[a-zA-Z0-9]{1,8}$/.test(url.pathname);
    if (hasFileExt && !isWatchPath && url.pathname !== '/index.html') {
      const assetRes = await env.ASSETS.fetch(request);
      if (assetRes.status === 404) {
        return new Response('Not Found', {
          status: 404,
          headers: { 'content-type': 'text/plain; charset=utf-8' },
        });
      }
      return assetRes;
    }

    if (url.pathname === '/index.html') {
      const target = new URL('/', origin);
      if (url.search) target.search = url.search;
      return Response.redirect(target.toString(), 301);
    }

    let indexRes = await env.ASSETS.fetch(
      new Request(`${origin}/`, { method: 'GET', headers: { accept: 'text/html' } })
    );
    if (indexRes.status >= 300 && indexRes.status < 400) {
      const loc = indexRes.headers.get('location');
      if (loc) {
        indexRes = await env.ASSETS.fetch(
          new Request(new URL(loc, origin).toString(), {
            method: 'GET',
            headers: { accept: 'text/html' },
          })
        );
      }
    }
    let baseHtml = indexRes.ok ? await indexRes.text() : '';
    if (!baseHtml || !baseHtml.includes('</head>')) {
      const fallbackRes = await env.ASSETS.fetch(
        new Request(`${origin}/index.html`, {
          method: 'GET',
          headers: { accept: 'text/html' },
        })
      );
      if (fallbackRes.ok) {
        baseHtml = await fallbackRes.text();
      }
    }

    const liveCatalog = await fetchLiveSeoCatalog();
    const seo = resolveRouteSeo(url, liveCatalog);
    const html = injectHtmlSeo(baseHtml, origin, seo, liveCatalog);

    const headers = new Headers();
    headers.set('content-type', 'text/html; charset=utf-8');
    headers.set('x-robots-tag', seo.robots);
    headers.set(
      'cache-control',
      seo.status === 404 ? 'no-store' : 'public, max-age=180'
    );
    return new Response(html, { status: seo.status, headers });
  },
  
};

export default async function handler(req, res) {
  try {
    const rawHost = String(req.headers['x-forwarded-host'] || req.headers.host || 'localhost')
      .split(',')[0]
      .trim();
    const proto =
      String(req.headers['x-forwarded-proto'] || 'https')
        .split(',')[0]
        .trim() || 'https';
    const origin = `${proto}://${rawHost}`;

    const incomingUrl = new URL(req.url || '/', origin);
    const vpathRaw = incomingUrl.searchParams.get('__vpath');
    let targetPath = '/';
    if (vpathRaw !== null) {
      targetPath = vpathRaw.startsWith('/') ? vpathRaw : `/${vpathRaw}`;
    } else if (!incomingUrl.pathname.startsWith('/api/ssr')) {
      targetPath = incomingUrl.pathname || '/';
    }

    const cleanParams = new URLSearchParams(incomingUrl.search);
    cleanParams.delete('__vpath');
    cleanParams.delete('vpath');
    const qs = cleanParams.toString();
    const targetUrl = `${origin}${targetPath}${qs ? `?${qs}` : ''}`;

    const headers = new Headers();
    for (const [k, v] of Object.entries(req.headers || {})) {
      if (v === undefined) continue;
      if (Array.isArray(v)) {
        for (const item of v) headers.append(k, item);
      } else {
        headers.set(k, String(v));
      }
    }

    const method = (req.method || 'GET').toUpperCase();
    const webReq = new Request(targetUrl, {
      method: method === 'HEAD' ? 'GET' : method,
      headers
    });

    const env = {
      ASSETS: {
        async fetch(assetReq) {
          const assetUrl = new URL(typeof assetReq === 'string' ? assetReq : assetReq.url, origin);
          if (assetUrl.pathname === '/' || assetUrl.pathname === '/index.html') {
            return new Response(getShellHtml(), {
              status: 200,
              headers: { 'content-type': 'text/html; charset=utf-8' }
            });
          }
          return new Response('Not Found', {
            status: 404,
            headers: { 'content-type': 'text/plain; charset=utf-8' }
          });
        }
      }
    };

    const webRes = await workerAdapter.fetch(webReq, env);

    res.statusCode = webRes.status;
    webRes.headers.forEach((value, key) => {
      const lower = key.toLowerCase();
      if (lower === 'content-encoding' || lower === 'content-length') return;
      res.setHeader(key, value);
    });

    if (method === 'HEAD') {
      res.end();
      return;
    }

    const buf = Buffer.from(await webRes.arrayBuffer());
    res.end(buf);
  } catch (err) {
    console.error('Vercel SSR error:', err);
    res.statusCode = 200;
    res.setHeader('content-type', 'text/html; charset=utf-8');
    res.end(getShellHtml());
  }
}
