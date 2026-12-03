import SEO_CATALOG from './src/data/seoManifest.json';

const SITE_NAME = 'ايجي فليكس EGYFLIX';
const DEFAULT_DESC =
  'منصة ايجي فليكس EGYFLIX لمشاهدة وتحميل أحدث الأفلام والمسلسلات الأجنبية المترجمة للعربية (أكشن، دراما، خيال علمي، فانتازيا) كاملة مجاناً وبأعلى جودة 1080p FHD و 4K.';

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
  if (item.type === 'series' && epNum != null) {
    if (seasonNum != null && (item.seasons?.length || 0) > 1) {
      return `${origin}/watch/${item.id}/s/${seasonNum}/ep/${epNum}`;
    }
    return `${origin}/watch/${item.id}/ep/${epNum}`;
  }
  return `${origin}/watch/${item.id}`;
}

function buildSitemapXml(origin) {
  const today = new Date().toISOString().slice(0, 10);
  const urls = [];

  urls.push(
    `  <url><loc>${escXml(origin)}/</loc><lastmod>${today}</lastmod><changefreq>hourly</changefreq><priority>1.0</priority></url>`
  );

  for (const tab of ['action', 'drama', 'scifi', 'movies', 'series']) {
    urls.push(
      `  <url><loc>${escXml(origin)}/?tab=${tab}</loc><lastmod>${today}</lastmod><changefreq>daily</changefreq><priority>0.9</priority></url>`
    );
  }

  for (const item of SEO_CATALOG) {
    const baseLoc = `${origin}/watch/${item.id}`;
    const imgBlock = item.posterUrl
      ? `<image:image><image:loc>${escXml(item.posterUrl)}</image:loc><image:title>${escXml(item.title)}</image:title></image:image>`
      : '';
    urls.push(
      `  <url><loc>${escXml(baseLoc)}</loc><lastmod>${item.updatedAt || today}</lastmod><changefreq>weekly</changefreq><priority>0.9</priority>${imgBlock}</url>`
    );

    if (item.type === 'series' && Array.isArray(item.seasons)) {
      for (const s of item.seasons) {
        for (const epNum of s.episodes || []) {
          const epLoc = buildWatchUrl(origin, item, s.seasonNumber, epNum);
          urls.push(
            `  <url><loc>${escXml(epLoc)}</loc><lastmod>${item.updatedAt || today}</lastmod><changefreq>weekly</changefreq><priority>0.8</priority>${imgBlock}</url>`
          );
        }
      }
    }
  }

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${urls.join('\n')}\n</urlset>`;
}

function buildRssXml(origin) {
  const itemsXml = SEO_CATALOG.slice(0, 25)
    .map((item) => {
      const link = `${origin}/watch/${item.id}`;
      return `    <item>\n      <title>${escXml(`${item.title} (${item.year})`)}</title>\n      <link>${escXml(link)}</link>\n      <guid>${escXml(link)}</guid>\n      <description>${escXml(item.synopsis)}</description>\n    </item>`;
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0">\n  <channel>\n    <title>${escXml(SITE_NAME)}</title>\n    <link>${escXml(origin)}/</link>\n    <description>${escXml(DEFAULT_DESC)}</description>\n    <language>ar</language>\n${itemsXml}\n  </channel>\n</rss>`;
}

function resolveRouteSeo(url) {
  const origin = url.origin;
  const pathname = url.pathname || '/';
  const tab = url.searchParams.get('tab');
  const search = url.searchParams.get('search');

  let title = `${SITE_NAME} | مشاهدة وتحميل الأفلام والمسلسلات الأجنبية المترجمة`;
  let description = DEFAULT_DESC;
  let canonical = `${origin}/`;
  let ogType = 'website';
  let image = '';
  let jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: SITE_NAME,
    url: `${origin}/`,
    description: DEFAULT_DESC,
    inLanguage: 'ar',
    potentialAction: {
      '@type': 'SearchAction',
      target: `${origin}/?search={search_term_string}`,
      'query-input': 'required name=search_term_string',
    },
  };

  if (search) {
    title = `نتائج البحث عن "${search}" | ${SITE_NAME}`;
    description = `نتائج البحث عن ${search} في أفلام ومسلسلات ايجي فليكس EGYFLIX الأجنبية المترجمة.`;
    canonical = `${origin}/?search=${encodeURIComponent(search)}`;
  } else if (tab) {
    const tabTitles = {
      action: 'أفلام ومسلسلات الأكشن والإثارة الأجنبية المترجمة',
      drama: 'مسلسلات وأفلام الدراما الأجنبية المترجمة',
      scifi: 'أعمال الخيال العلمي والفانتازيا الأجنبية المترجمة',
      movies: 'الأفلام الأجنبية المترجمة 2024 - 2026',
      series: 'المسلسلات الأجنبية المترجمة كاملة المواسم',
    };
    if (tabTitles[tab]) {
      title = `${tabTitles[tab]} | ${SITE_NAME}`;
      canonical = `${origin}/?tab=${tab}`;
    }
  } else {
    const match = pathname.match(
      /^\/watch\/([^/]+)(?:\/(?:(play)|s\/(\d+)\/ep\/(\d+)|ep\/(\d+)))?\/?$/
    );
    if (match) {
      const id = decodeURIComponent(match[1]);
      const item = SEO_CATALOG.find((x) => x.id === id);
      if (item) {
        const sNum = match[3] ? Number(match[3]) : null;
        const eNum = match[4] ? Number(match[4]) : match[5] ? Number(match[5]) : null;
        image = item.posterUrl || '';
        canonical = buildWatchUrl(origin, item, sNum, eNum);

        if (item.type === 'series' && eNum != null) {
          const seasonObj =
            (sNum != null
              ? item.seasons?.find((s) => s.seasonNumber === sNum)
              : item.seasons?.[0]) || item.seasons?.[0];
          const sLabel =
            (item.seasons?.length || 0) > 1 && seasonObj ? `${seasonObj.title} ` : '';
          title = `مشاهدة مسلسل ${item.title} ${sLabel}الحلقة ${eNum} مترجمة HD | ${SITE_NAME}`;
          description = `مشاهدة وتحميل مسلسل ${item.title} (${item.originalTitle}) ${sLabel}الحلقة ${eNum} مترجمة للعربية بأعلى جودة. ${item.synopsis}`;
          ogType = 'video.episode';
        } else if (item.type === 'series') {
          title = `مشاهدة مسلسل ${item.title} جميع المواسم والحلقات مترجم | ${SITE_NAME}`;
          description = `شاهد وحمل جميع مواسم وحلقات مسلسل ${item.title} (${item.originalTitle}) مترجم للعربية. ${item.synopsis}`;
          ogType = 'video.tv_show';
        } else {
          title = `مشاهدة فيلم ${item.title} (${item.year}) مترجم كامل HD | ${SITE_NAME}`;
          description = `مشاهدة وتحميل فيلم ${item.title} (${item.originalTitle}) ${item.year} مترجم للعربية كامل بأعلى جودة. ${item.synopsis}`;
          ogType = 'video.movie';
        }

        jsonLd = {
          '@context': 'https://schema.org',
          '@type': item.type === 'series' ? (eNum != null ? 'TVEpisode' : 'TVSeries') : 'Movie',
          name: item.title,
          alternateName: item.originalTitle,
          description: item.synopsis,
          image: item.posterUrl,
          datePublished: `${item.year}-01-01`,
          genre: item.genres,
          url: canonical,
        };
      }
    }
  }

  return { title, description, canonical, ogType, image, jsonLd };
}

export default {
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

    if (url.pathname === '/robots.txt') {
      const body = [
        'User-agent: *',
        'Allow: /',
        'User-agent: Googlebot',
        'Allow: /',
        'User-agent: Bingbot',
        'Allow: /',
        `Sitemap: ${origin}/sitemap.xml`,
      ].join('\n');
      return new Response(body, {
        headers: { 'content-type': 'text/plain; charset=utf-8' },
      });
    }

    if (url.pathname === '/sitemap.xml') {
      return new Response(buildSitemapXml(origin), {
        headers: {
          'content-type': 'application/xml; charset=utf-8',
          'cache-control': 'public, max-age=3600',
        },
      });
    }

    if (url.pathname === '/rss.xml') {
      return new Response(buildRssXml(origin), {
        headers: {
          'content-type': 'application/rss+xml; charset=utf-8',
          'cache-control': 'public, max-age=3600',
        },
      });
    }

    let res = await env.ASSETS.fetch(request);
    if (res.status === 404 && !url.pathname.includes('.')) {
      res = await env.ASSETS.fetch(new Request(`${origin}/index.html`, request));
    }

    const ct = res.headers.get('content-type') || '';
    if (!ct.includes('text/html')) {
      return res;
    }

    const seo = resolveRouteSeo(url);
    let html = await res.text();
    const headTags = [
      `<link rel="canonical" href="${escHtml(seo.canonical)}" />`,
      `<meta property="og:url" content="${escHtml(seo.canonical)}" />`,
      `<meta property="og:type" content="${escHtml(seo.ogType)}" />`,
      seo.image ? `<meta property="og:image" content="${escHtml(seo.image)}" />` : '',
      seo.image ? `<meta name="twitter:image" content="${escHtml(seo.image)}" />` : '',
      `<script id="egyflix-schema-jsonld" type="application/ld+json">${JSON.stringify(seo.jsonLd)}</script>`,
    ]
      .filter(Boolean)
      .join('\n    ');

    html = html
      .replace(/<title>[\s\S]*?<\/title>/i, `<title>${escHtml(seo.title)}</title>`)
      .replace(
        /<meta\s+name="description"[\s\S]*?\/>/i,
        `<meta name="description" content="${escHtml(seo.description)}" />`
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
      .replace('</head>', `    ${headTags}\n  </head>`);

    const headers = new Headers(res.headers);
    headers.set('content-type', 'text/html; charset=utf-8');
    return new Response(html, { status: res.status, headers });
  },
};
