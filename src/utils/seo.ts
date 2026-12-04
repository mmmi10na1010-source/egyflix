import { CATEGORIES } from '../data/catalog';
import { MediaItem, NavTab } from '../types/media';

interface SeoInput {
  mode: 'home' | 'watch';
  tab: NavTab;
  searchQuery: string;
  item: MediaItem | null;
  seasonNumber: number | null;
  episodeNumber: number | null;
  autoplay: boolean;
}

const SITE_NAME = 'ايجي فليكس EGYFLIX';
const DEFAULT_DESCRIPTION =
  'منصة ايجي فليكس EGYFLIX لمشاهدة وتحميل أحدث الأفلام والمسلسلات الأجنبية المترجمة للعربية (أكشن، دراما، خيال علمي، فانتازيا) كاملة مجاناً وبأعلى جودة 1080p FHD و 4K بدون إعلانات مزعجة.';

function upsertMeta(attr: 'name' | 'property', key: string, content: string) {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertLink(rel: string, href: string | null) {
  const existing = document.head.querySelector(`link[rel="${rel}"]`) as HTMLLinkElement | null;
  if (!href) {
    if (existing) existing.remove();
    return;
  }
  if (existing) {
    existing.href = href;
  } else {
    const link = document.createElement('link');
    link.rel = rel;
    link.href = href;
    document.head.appendChild(link);
  }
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

export function buildWatchPath(
  item: MediaItem,
  autoplay = false,
  seasonNumber: number | null = null,
  episodeNumber: number | null = null
): string {
  if (item.type === 'series' && episodeNumber !== null) {
    if (seasonNumber !== null && (item.seasons?.length || 0) > 1) {
      return `/watch/${item.id}/s/${seasonNumber}/ep/${episodeNumber}`;
    }
    return `/watch/${item.id}/ep/${episodeNumber}`;
  }
  if (item.type === 'movie' && autoplay) {
    return `/watch/${item.id}/play`;
  }
  return `/watch/${item.id}`;
}

export function updateSeoMetadata(input: SeoInput) {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;

  const origin = window.location.origin;
  const tabMeta: Record<NavTab, { title: string; desc: string }> = {
    home: {
      title: `${SITE_NAME} | مشاهدة وتحميل الأفلام والمسلسلات الأجنبية المترجمة`,
      desc: DEFAULT_DESCRIPTION,
    },
    marvel: {
      title: `أفلام عالم مارفيل وسبايدرمان والمعاقب مترجمة كاملة | ${SITE_NAME}`,
      desc: 'شاهد وحمل جميع أفلام مارفيل MCU وأفلام سبايدرمان بجميع نسخه وفيلم المعاقب Punisher مترجمة كاملة بأعلى جودة 1080p FHD و 4K.',
    },
    horror: {
      title: `أفلام ومسلسلات الرعب الأجنبية المترجمة | ${SITE_NAME}`,
      desc: 'مشاهدة وتحميل أقوى أفلام ومسلسلات الرعب والغموض الأجنبية المترجمة للعربية كاملة بجودة عالية بدون إعلانات مزعجة.',
    },
    cartoons: {
      title: `أفلام ومسلسلات كرتون وأنيميشن مترجم ومدبلج | ${SITE_NAME}`,
      desc: 'شاهد أجمل أفلام ومسلسلات الكرتون والأنيميشن العالمية المترجمة والمدبلجة للعربية بجودة عالية HD.',
    },
    action: {
      title: `أفلام ومسلسلات الأكشن والإثارة الأجنبية المترجمة | ${SITE_NAME}`,
      desc: 'شاهد وحمل أقوى أفلام ومسلسلات الأكشن والجريمة والإثارة الأجنبية المترجمة للعربية بأعلى جودة 1080p FHD.',
    },
    drama: {
      title: `مسلسلات وأفلام الدراما الأجنبية المترجمة | ${SITE_NAME}`,
      desc: 'مشاهدة أحدث مسلسلات وأفلام الدراما العالمية المترجمة كاملة بجودة عالية على ايجي فليكس EGYFLIX.',
    },
    scifi: {
      title: `أعمال الخيال العلمي والفانتازيا الأجنبية المترجمة | ${SITE_NAME}`,
      desc: 'استمتع بأضخم مسلسلات وأفلام الخيال العلمي والفانتازيا والملاحم العالمية المترجمة بجودة 4K و FHD.',
    },
    movies: {
      title: `الأفلام الأجنبية المترجمة 2024 - 2026 | ${SITE_NAME}`,
      desc: 'مشاهدة وتحميل أحدث أفلام هوليوود والأفلام الأجنبية المترجمة 2024 و 2025 و 2026 كاملة بجودة عالية.',
    },
    series: {
      title: `المسلسلات الأجنبية المترجمة كاملة المواسم | ${SITE_NAME}`,
      desc: 'شاهد جميع مواسم وحلقات أشهر المسلسلات الأجنبية المترجمة للعربية بسيرفرات سريعة بدون إعلانات مزعجة.',
    },
    mylist: {
      title: `قائمتي الخاصة | ${SITE_NAME}`,
      desc: 'قائمة الأفلام والمسلسلات الأجنبية المحفوظة للمشاهدة لاحقاً على ايجي فليكس EGYFLIX.',
    },
  };

  let title = tabMeta[input.tab].title;
  let description = tabMeta[input.tab].desc;
  let keywords = [
    'ايجي فليكس',
    'EGYFLIX',
    'افلام اجنبية مترجمة',
    'مسلسلات اجنبية مترجمة',
    'افلام 2025',
    'افلام 2024',
    'افلام 2026',
    'مشاهدة بدون اعلانات',
  ];
  let ogType = 'website';
  let image = `${origin}/og-cover.jpg`;
  let canonicalUrl = origin + (input.tab === 'home' ? '/' : `/?tab=${input.tab}`);
  let prevUrl: string | null = null;
  let nextUrl: string | null = null;

  if (input.searchQuery.trim() && input.mode === 'home') {
    const q = input.searchQuery.trim();
    title = `نتائج البحث عن "${q}" | ${SITE_NAME}`;
    description = `نتائج البحث عن ${q} في أفلام ومسلسلات ايجي فليكس EGYFLIX الأجنبية المترجمة بجودة عالية HD.`;
    canonicalUrl = `${origin}/?search=${encodeURIComponent(q)}`;
    keywords.unshift(q, `مشاهدة ${q}`, `تحميل ${q}`);
  } else if (input.mode === 'watch' && input.item) {
    const item = input.item;
    const isSeries = item.type === 'series';
    const seasonObj =
      isSeries && item.seasons?.length
        ? item.seasons.find((s) => s.seasonNumber === input.seasonNumber) || item.seasons[0]
        : null;
    const epObj =
      isSeries && seasonObj && input.episodeNumber !== null
        ? seasonObj.episodes.find((e) => e.episodeNumber === input.episodeNumber) ||
          seasonObj.episodes[0]
        : null;

    image = item.posterUrl || image;
    canonicalUrl =
      origin +
      buildWatchPath(
        item,
        input.autoplay,
        seasonObj?.seasonNumber ?? null,
        epObj?.episodeNumber ?? null
      );

    if (isSeries && epObj && seasonObj) {
      const seasonLabel = (item.seasons?.length || 0) > 1 ? `${seasonObj.title} ` : '';
      title = `مشاهدة مسلسل ${item.title} ${seasonLabel}الحلقة ${epObj.episodeNumber} مترجمة HD | ${SITE_NAME}`;
      description = `مشاهدة وتحميل مسلسل ${item.title} (${item.originalTitle}) ${seasonLabel}الحلقة ${epObj.episodeNumber} مترجمة للعربية بأعلى جودة ${item.quality}. ${item.synopsis}`;
      ogType = 'video.episode';

      const sortedEps = [...seasonObj.episodes].sort(
        (a, b) => a.episodeNumber - b.episodeNumber
      );
      const idx = sortedEps.findIndex((e) => e.episodeNumber === epObj.episodeNumber);
      if (idx > 0) {
        prevUrl =
          origin +
          buildWatchPath(
            item,
            true,
            seasonObj.seasonNumber,
            sortedEps[idx - 1].episodeNumber
          );
      }
      if (idx >= 0 && idx < sortedEps.length - 1) {
        nextUrl =
          origin +
          buildWatchPath(
            item,
            true,
            seasonObj.seasonNumber,
            sortedEps[idx + 1].episodeNumber
          );
      }
    } else if (isSeries) {
      title = `مشاهدة مسلسل ${item.title} جميع المواسم والحلقات مترجم | ${SITE_NAME}`;
      description = `شاهد وحمل جميع مواسم وحلقات مسلسل ${item.title} (${item.originalTitle}) مترجم للعربية بجودة ${item.quality}. ${item.synopsis}`;
      ogType = 'video.tv_show';
    } else {
      title = `مشاهدة فيلم ${item.title} (${item.year}) مترجم كامل HD | ${SITE_NAME}`;
      description = `مشاهدة وتحميل فيلم ${item.title} (${item.originalTitle}) ${item.year} مترجم للعربية كامل بأعلى جودة ${item.quality}. ${item.synopsis}`;
      ogType = 'video.movie';
    }

    keywords = [
      item.title,
      item.originalTitle,
      `مشاهدة ${item.originalTitle} مترجم`,
      `فيلم ${item.title}`,
      ...(item.keywords || []),
      ...item.genres,
      String(item.year),
      SITE_NAME,
    ];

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
        name: item.title,
        item: `${origin}/watch/${item.id}`,
      },
      ...(isSeries && epObj
        ? [
            {
              '@type': 'ListItem',
              position: categoryMeta ? 4 : 3,
              name: `الحلقة ${epObj.episodeNumber}`,
              item: canonicalUrl,
            },
          ]
        : []),
    ];

    const mediaSchema: Record<string, unknown> = {
      '@type': isSeries ? (epObj ? 'TVEpisode' : 'TVSeries') : 'Movie',
      name: item.title,
      alternateName: item.originalTitle,
      description: item.synopsis,
      image: item.posterUrl,
      datePublished: `${item.year}-01-01`,
      genre: item.genres,
      inLanguage: 'ar',
      url: canonicalUrl,
      aggregateRating: {
        '@type': 'AggregateRating',
        ratingValue: item.rating.toFixed(1),
        bestRating: '10',
        worstRating: '1',
        ratingCount: Math.max(120, Math.round(item.views / 120)),
      },
      actor: item.cast.map((name) => ({ '@type': 'Person', name })),
    };

    if (isSeries && epObj && seasonObj) {
      mediaSchema.episodeNumber = epObj.episodeNumber;
      mediaSchema.partOfSeason = {
        '@type': 'TVSeason',
        seasonNumber: seasonObj.seasonNumber,
        name: seasonObj.title,
      };
      mediaSchema.partOfSeries = {
        '@type': 'TVSeries',
        name: item.title,
        alternateName: item.originalTitle,
        url: `${origin}/watch/${item.id}`,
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
        {
          '@type': 'VideoObject',
          name: title,
          description,
          thumbnailUrl: item.posterUrl ? [item.posterUrl] : [],
          uploadDate: `${item.updatedAt}T00:00:00Z`,
          embedUrl: canonicalUrl,
        },
      ],
    });
  } else {
    upsertJsonLd({
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: SITE_NAME,
      url: `${origin}/`,
      description,
      inLanguage: 'ar',
      potentialAction: {
        '@type': 'SearchAction',
        target: `${origin}/?search={search_term_string}`,
        'query-input': 'required name=search_term_string',
      },
    });
  }

  document.title = title;
  upsertMeta('name', 'description', description);
  upsertMeta('name', 'keywords', Array.from(new Set(keywords)).join(', '));
  upsertMeta('name', 'robots', 'index, follow, max-image-preview:large');
  upsertMeta('property', 'og:site_name', SITE_NAME);
  upsertMeta('property', 'og:locale', 'ar_AR');
  upsertMeta('property', 'og:type', ogType);
  upsertMeta('property', 'og:title', title);
  upsertMeta('property', 'og:description', description);
  upsertMeta('property', 'og:url', canonicalUrl);
  upsertMeta('property', 'og:image', image);
  upsertMeta('name', 'twitter:card', 'summary_large_image');
  upsertMeta('name', 'twitter:title', title);
  upsertMeta('name', 'twitter:description', description);
  upsertMeta('name', 'twitter:image', image);
  upsertLink('canonical', canonicalUrl);
  upsertLink('prev', prevUrl);
  upsertLink('next', nextUrl);
}
