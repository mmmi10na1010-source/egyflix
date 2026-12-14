import { CATEGORIES } from '../data/catalog';
import { MediaItem, NavTab } from '../types/media';

const SITE_NAME = 'EGYFLIX ايجي فليكس';
const DEFAULT_DESCRIPTION =
  'EGYFLIX ايجي فليكس — Watch & download foreign movies, series, and Animation dubbed & subbed in HD & 4K | مشاهدة أحدث الأفلام والمسلسلات والأنيميشن الأجنبي مترجم ومدبلج للعربية.';

export function splitDualTitle(item: Pick<MediaItem, 'title' | 'originalTitle'>): {
  english: string;
  arabic: string;
  combined: string;
} {
  const rawTitle = String(item.title || '').trim();
  const orig = String(item.originalTitle || '').trim();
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

export function buildWatchPath(
  item: MediaItem,
  autoplay = false,
  seasonNumber: number | null = null,
  episodeNumber: number | null = null
): string {
  const safeId = encodeURIComponent(item.id);
  if (item.type === 'series' && episodeNumber !== null) {
    const hasMultiSeasons = (item.seasons?.length || 0) > 1;
    if (hasMultiSeasons && seasonNumber !== null) {
      return `/watch/${safeId}/s/${seasonNumber}/ep/${episodeNumber}`;
    }
    return `/watch/${safeId}/ep/${episodeNumber}`;
  }
  return autoplay ? `/watch/${safeId}/play` : `/watch/${safeId}`;
}

export function buildCanonicalWatchPath(
  item: MediaItem,
  seasonNumber: number | null = null,
  episodeNumber: number | null = null
): string {
  return buildWatchPath(item, false, seasonNumber, episodeNumber);
}

function toIsoDuration(raw?: string): string | undefined {
  if (!raw) return undefined;
  const s = String(raw);
  const hoursMatch = s.match(/(\d+)\s*(?:س|h|hr|hrs)/i);
  const minsMatch = s.match(/(\d+)\s*(?:د|m|min|mins|دقيقة)/i);
  const hrs = hoursMatch ? Number(hoursMatch[1]) : 0;
  const mins = minsMatch ? Number(minsMatch[1]) : 0;
  if (!hrs && !mins) return undefined;
  return `PT${hrs ? `${hrs}H` : ''}${mins ? `${mins}M` : ''}`;
}

function upsertMeta(attr: 'name' | 'property', key: string, content: string) {
  let el = document.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertLink(rel: string, href: string | null) {
  const existing = document.querySelector(`link[rel="${rel}"]`) as HTMLLinkElement | null;
  if (!href) {
    existing?.remove();
    return;
  }
  const el = existing || document.createElement('link');
  el.setAttribute('rel', rel);
  el.setAttribute('href', href);
  if (!existing) document.head.appendChild(el);
}

function upsertJsonLd(data: unknown) {
  const id = 'egyflix-schema-jsonld';
  let script = document.getElementById(id) as HTMLScriptElement | null;
  if (!script) {
    script = document.createElement('script');
    script.id = id;
    script.type = 'application/ld+json';
    document.head.appendChild(script);
  }
  script.textContent = JSON.stringify(data);
}

export function updateSeoMetadata(input: {
  mode: 'home' | 'watch' | 'notfound';
  tab: NavTab;
  searchQuery: string;
  item?: MediaItem | null;
  seasonNumber?: number | null;
  episodeNumber?: number | null;
  autoplay?: boolean;
}) {
  if (typeof document === 'undefined') return;

  const origin = window.location.origin;

  const tabMeta: Record<NavTab, { title: string; desc: string }> = {
    home: {
      title: `${SITE_NAME} | Foreign Movies, Series & Animation — أفلام ومسلسلات وأنيميشن مترجم`,
      desc: DEFAULT_DESCRIPTION,
    },
    marvel: {
      title: `Marvel & Spider-Man Movies — أفلام عالم مارفيل وسبايدرمان مترجمة | ${SITE_NAME}`,
      desc: 'Watch Marvel MCU, Spider-Man & Punisher movies subbed in Arabic FHD & 4K — مشاهدة جميع أفلام مارفيل وسبايدرمان مترجمة كاملة.',
    },
    horror: {
      title: `Horror Movies & Series — أفلام ومسلسلات الرعب الأجنبية المترجمة | ${SITE_NAME}`,
      desc: 'Watch top Horror & Mystery foreign movies and series subbed in HD — مشاهدة وتحميل أقوى أفلام ومسلسلات الرعب الأجنبية المترجمة.',
    },
    cartoons: {
      title: `Animation & Cartoons — أفلام ومسلسلات الأنيميشن والكرتون مترجم ومدبلج | ${SITE_NAME}`,
      desc: 'Watch & download Animation & Cartoon movies and series in English & Arabic (subbed & dubbed) HD — أفلام ومسلسلات أنيميشن وكرتون ديزني وبيكسار مدبلج ومترجم.',
    },
    action: {
      title: `Action & Crime — أفلام ومسلسلات الأكشن والإثارة الأجنبية المترجمة | ${SITE_NAME}`,
      desc: 'Watch Action, Crime & Thriller foreign movies and series subbed in 1080p FHD — مشاهدة أقوى أفلام ومسلسلات الأكشن والجريمة الأجنبية المترجمة.',
    },
    drama: {
      title: `Foreign Drama — مسلسلات وأفلام الدراما الأجنبية المترجمة | ${SITE_NAME}`,
      desc: 'Watch top Foreign Drama series and movies subbed in Arabic HD — مشاهدة أحدث مسلسلات وأفلام الدراما العالمية المترجمة كاملة على ايجي فليكس EGYFLIX.',
    },
    scifi: {
      title: `Sci-Fi & Fantasy — أعمال الخيال العلمي والفانتازيا الأجنبية المترجمة | ${SITE_NAME}`,
      desc: 'Watch Sci-Fi & Fantasy series and epic movies subbed in 4K & FHD — أضخم مسلسلات وأفلام الخيال العلمي والفانتازيا المترجمة.',
    },
    movies: {
      title: `Foreign Movies 2024 - 2026 — الأفلام الأجنبية المترجمة | ${SITE_NAME}`,
      desc: 'Watch Hollywood & international movies 2024, 2025, 2026 subbed in Arabic FHD — مشاهدة وتحميل أحدث الأفلام الأجنبية المترجمة كاملة.',
    },
    series: {
      title: `Foreign Series — المسلسلات الأجنبية المترجمة كاملة المواسم | ${SITE_NAME}`,
      desc: 'Watch all seasons and episodes of top foreign series subbed in Arabic — شاهد جميع مواسم وحلقات أشهر المسلسلات الأجنبية المترجمة.',
    },
    mylist: {
      title: `My Watchlist — قائمتي الخاصة | ${SITE_NAME}`,
      desc: 'قائمة الأفلام والمسلسلات والأنيميشن المحفوظة للمشاهدة لاحقاً على ايجي فليكس EGYFLIX.',
    },
  };

  let title = tabMeta[input.tab].title;
  let description = tabMeta[input.tab].desc;
  let keywords = [
    'EGYFLIX',
    'ايجي فليكس',
    'Foreign Movies',
    'Animation Movies',
    'أفلام أجنبية مترجمة',
    'مسلسلات أجنبية مترجمة',
    'أفلام أنيميشن مدبلجة ومترجمة',
    'كرتون مدبلج',
    'افلام 2025',
    'افلام 2026',
  ];
  let ogType = 'website';
  let image = '';
  let canonicalUrl = origin + (input.tab === 'home' ? '/' : `/?tab=${input.tab}`);
  let robotsDirective =
    'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';
  let prevUrl: string | null = null;
  let nextUrl: string | null = null;

  if (input.mode === 'notfound') {
    title = `الصفحة غير موجودة (404) | ${SITE_NAME}`;
    description = 'عذراً، الصفحة أو العمل المطلوب غير متوفر أو تم حذفه.';
    canonicalUrl = `${origin}/`;
    robotsDirective = 'noindex, nofollow';
    upsertJsonLd({
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      name: title,
      url: window.location.href,
    });
  } else if (input.searchQuery.trim() && input.mode === 'home') {
    const q = input.searchQuery.trim();
    title = `Search "${q}" — نتائج البحث عن ${q} | ${SITE_NAME}`;
    description = `Search results for ${q} — نتائج البحث عن ${q} في أفلام ومسلسلات وأنيميشن ايجي فليكس EGYFLIX.`;
    canonicalUrl = `${origin}/`;
    robotsDirective = 'noindex, follow';
    keywords.unshift(q, `Watch ${q}`, `مشاهدة ${q}`, `تحميل ${q}`);
    upsertJsonLd({
      '@context': 'https://schema.org',
      '@type': 'SearchResultsPage',
      name: title,
      url: `${origin}/?search=${encodeURIComponent(q)}`,
    });
  } else if (input.mode === 'home' && input.tab === 'mylist') {
    canonicalUrl = `${origin}/`;
    robotsDirective = 'noindex, follow';
    upsertJsonLd({
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      name: title,
      url: `${origin}/?tab=mylist`,
    });
  } else if (input.mode === 'watch' && input.item) {
    const item = input.item;
    const isSeries = item.type === 'series';
    const isAnimation =
      item.categoryId === 'foreign_cartoons' ||
      (item.genres || []).some((g) => g === 'كرتون' || g === 'أنيميشن');
    const { english, arabic, combined } = splitDualTitle(item);
    const seasonObj =
      isSeries && item.seasons?.length
        ? item.seasons.find((s) => s.seasonNumber === input.seasonNumber) || item.seasons[0]
        : null;
    const epObj =
      isSeries && seasonObj && input.episodeNumber !== null
        ? seasonObj.episodes.find((e) => e.episodeNumber === input.episodeNumber) ||
          seasonObj.episodes[0]
        : null;

    if (item.posterUrl) {
      image = item.posterUrl.startsWith('http')
        ? item.posterUrl
        : `${origin}${item.posterUrl.startsWith('/') ? '' : '/'}${item.posterUrl}`;
    }

    canonicalUrl =
      origin +
      buildCanonicalWatchPath(
        item,
        seasonObj?.seasonNumber ?? null,
        epObj?.episodeNumber ?? null
      );

    // Prevent indexing alias /watch/<id>/play duplicate URLs
    if (window.location.pathname.endsWith('/play')) {
      robotsDirective = 'noindex, follow';
    }

    if (isSeries && epObj && seasonObj) {
      const seasonLabel =
        (item.seasons?.length || 0) > 1 ? `S${seasonObj.seasonNumber} · ${seasonObj.title} ` : '';
      const animPrefix = isAnimation ? 'Animation Series · أنيميشن ' : '';
      title = `${english}${arabic ? ` — ${arabic}` : ''} ${seasonLabel}Ep ${epObj.episodeNumber} الحلقة ${epObj.episodeNumber} | ${SITE_NAME}`;
      description = `Watch ${animPrefix}${english}${arabic ? ` (${arabic})` : ''} ${seasonLabel}Episode ${epObj.episodeNumber} (الحلقة ${epObj.episodeNumber}) subbed/dubbed in ${item.quality}. ${epObj.description || item.synopsis}`;
      ogType = 'video.episode';

      const sortedEps = [...seasonObj.episodes].sort(
        (a, b) => a.episodeNumber - b.episodeNumber
      );
      const idx = sortedEps.findIndex((e) => e.episodeNumber === epObj.episodeNumber);
      if (idx > 0) {
        prevUrl =
          origin +
          buildCanonicalWatchPath(
            item,
            seasonObj.seasonNumber,
            sortedEps[idx - 1].episodeNumber
          );
      }
      if (idx >= 0 && idx < sortedEps.length - 1) {
        nextUrl =
          origin +
          buildCanonicalWatchPath(
            item,
            seasonObj.seasonNumber,
            sortedEps[idx + 1].episodeNumber
          );
      }
    } else if (isSeries) {
      const animTag = isAnimation ? 'Animation · أنيميشن ' : '';
      title = `${english}${arabic ? ` — ${arabic}` : ''} (${item.year}) ${animTag}Full Series | ${SITE_NAME}`;
      description = `Watch & download ${english}${arabic ? ` (${arabic})` : ''} (${item.year}) all seasons & episodes subbed/dubbed in ${item.quality}. ${item.synopsis}`;
      ogType = 'video.tv_show';
    } else {
      const animTag = isAnimation ? 'Animation & Cartoon · أنيميشن ' : '';
      title = `${english}${arabic ? ` — ${arabic}` : ''} (${item.year}) ${animTag}HD | ${SITE_NAME}`;
      description = `Watch & download ${english}${arabic ? ` (${arabic})` : ''} (${item.year}) ${isAnimation ? 'Animation movie subbed & dubbed in Arabic' : 'full movie subbed in Arabic'} (${item.quality}). ${item.synopsis}`;
      ogType = 'video.movie';
    }

    keywords = [
      english,
      arabic,
      combined,
      `Watch ${english} online`,
      `${english} مترجم`,
      ...(isAnimation
        ? [
            `${english} animation`,
            `${english} dubbed`,
            `${english} مدبلج`,
            `فيلم أنيميشن ${english}`,
            `كرتون ${arabic || english}`,
          ]
        : [`فيلم ${english}`, `مشاهدة ${english} مترجم`]),
      ...(item.keywords || []),
      ...item.genres,
      String(item.year),
      SITE_NAME,
    ].filter(Boolean);

    const categoryMeta = CATEGORIES.find((c) => c.id === item.categoryId);
    const breadcrumbItems = [
      { '@type': 'ListItem', position: 1, name: 'الرئيسية', item: `${origin}/` },
      ...(categoryMeta
        ? [
            {
              '@type': 'ListItem',
              position: 2,
              name: categoryMeta.titleAr,
              item: `${origin}/?tab=${categoryMeta.tab}`,
            },
          ]
        : []),
      {
        '@type': 'ListItem',
        position: categoryMeta ? 3 : 2,
        name: combined,
        item: `${origin}/watch/${encodeURIComponent(item.id)}`,
      },
      ...(isSeries && epObj
        ? [
            {
              '@type': 'ListItem',
              position: categoryMeta ? 4 : 3,
              name: `Episode ${epObj.episodeNumber} - الحلقة ${epObj.episodeNumber}`,
              item: canonicalUrl,
            },
          ]
        : []),
    ];

    const mediaSchema: Record<string, unknown> = {
      '@type': isSeries ? (epObj ? 'TVEpisode' : 'TVSeries') : 'Movie',
      name: isSeries && epObj ? `${english} - Episode ${epObj.episodeNumber}` : english,
      alternateName: arabic ? [arabic, combined] : combined,
      description,
      ...(image ? { image } : {}),
      datePublished: `${item.year}-01-01`,
      genre: isAnimation ? [...item.genres, 'Animation', 'Cartoon'] : item.genres,
      inLanguage: ['en', 'ar'],
      url: canonicalUrl,
      ...(item.cast?.length
        ? { actor: item.cast.map((name) => ({ '@type': 'Person', name })) }
        : {}),
      ...(item.country
        ? { countryOfOrigin: { '@type': 'Country', name: item.country } }
        : {}),
    };

    const isoDur = toIsoDuration(epObj?.duration || item.duration);
    if (isoDur && (!isSeries || epObj)) {
      mediaSchema.duration = isoDur;
    }

    if (isSeries && !epObj && Array.isArray(item.seasons)) {
      mediaSchema.numberOfSeasons = item.seasons.length;
      mediaSchema.numberOfEpisodes = item.seasons.reduce(
        (sum, s) => sum + (s.episodes?.length || 0),
        0
      );
    }

    if (isSeries && epObj && seasonObj) {
      mediaSchema.episodeNumber = epObj.episodeNumber;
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

    upsertJsonLd({
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'BreadcrumbList',
          itemListElement: breadcrumbItems,
        },
        mediaSchema,
      ],
    });
  } else if (input.mode === 'home' && input.tab !== 'home') {
    const activeCat = CATEGORIES.find((c) => c.tab === input.tab);
    upsertJsonLd({
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'الرئيسية', item: `${origin}/` },
            {
              '@type': 'ListItem',
              position: 2,
              name: activeCat?.titleAr || title,
              item: canonicalUrl,
            },
          ],
        },
        {
          '@type': 'CollectionPage',
          name: title,
          description,
          url: canonicalUrl,
          inLanguage: ['ar', 'en'],
        },
      ],
    });
  } else {
    upsertJsonLd({
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'WebSite',
          '@id': `${origin}/#website`,
          name: SITE_NAME,
          alternateName: 'ايجي فليكس EGYFLIX',
          url: `${origin}/`,
          description,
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
        },
      ],
    });
  }

  document.title = title;
  upsertMeta('name', 'description', description);
  upsertMeta('name', 'keywords', Array.from(new Set(keywords)).join(', '));
  upsertMeta('name', 'robots', robotsDirective);
  upsertMeta('name', 'googlebot', robotsDirective);
  upsertMeta('property', 'og:site_name', SITE_NAME);
  upsertMeta('property', 'og:locale', 'ar_AR');
  upsertMeta('property', 'og:type', ogType);
  upsertMeta('property', 'og:title', title);
  upsertMeta('property', 'og:description', description);
  upsertMeta('property', 'og:url', canonicalUrl);
  if (image) {
    upsertMeta('property', 'og:image', image);
    upsertMeta('name', 'twitter:image', image);
  }
  upsertMeta('name', 'twitter:card', 'summary_large_image');
  upsertMeta('name', 'twitter:title', title);
  upsertMeta('name', 'twitter:description', description);
  upsertLink('canonical', canonicalUrl);
  upsertLink('prev', prevUrl);
  upsertLink('next', nextUrl);
}
