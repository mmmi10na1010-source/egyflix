import SEO_CATALOG from './src/data/seoManifest.json';
import firebaseConfig from './firebase-applet-config.json';

const SITE_NAME = 'EGYFLIX ايجي فليكس';
const INDEXNOW_KEY = "egyflix9f4c2a8e1b7d3056a4e8c2f1";
const DEFAULT_DESC = 'EGYFLIX ايجي فليكس — Watch & download foreign movies, series, and Animation dubbed & subbed in HD & 4K | مشاهدة أحدث الأفلام والمسلسلات والأنيميشن الأجنبي مترجم ومدبلج للعربية.';

const ALL_TABS = [
  { tab: 'marvel', label: 'عالم مارفيل وسبايدرمان' },
  { tab: 'horror', label: 'أفلام ومسلسلات الرعب' },
  { tab: 'cartoons', label: 'Animation & Cartoons — أنيميشن وكرتون مترجم ومدبلج' },
  { tab: 'action', label: 'أكشن وإثارة أجنبية' },
  { tab: 'drama', label: 'دراما أجنبية مترجمة' },
  { tab: 'scifi', label: 'خيال علمي وفانتازيا' },
  { tab: 'movies', label: 'أفلام أجنبية مترجمة' },
  { tab: 'series', label: 'المسلسلات الأجنبية الكاملة' },
];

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
          limit: 500,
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
          const seasons = Array.isArray(docObj.seasons)
            ? docObj.seasons.map((s) => ({
                seasonNumber: Number(s.seasonNumber) || 1,
                title: s.title || `الموسم ${s.seasonNumber || 1}`,
                episodes: Array.isArray(s.episodes)
                  ? s.episodes.map((ep) =>
                      typeof ep === 'number' ? ep : Number(ep.episodeNumber) || 1
                    )
                  : [],
              }))
            : [];

          overrides.set(docObj.id, {
            id: docObj.id,
            type: docObj.type || 'movie',
            title: docObj.title || docObj.id,
            originalTitle: docObj.originalTitle || docObj.title || '',
            year: Number(docObj.year) || 2026,
            rating: Number(docObj.rating) || 8.0,
            genres: Array.isArray(docObj.genres) ? docObj.genres : [],
            synopsis: docObj.synopsis || '',
            posterUrl: docObj.posterUrl || '',
            updatedAt: docObj.updatedAt || new Date().toISOString().slice(0, 10),
            seasons,
            deleted: Boolean(docObj.deleted),
          });
        }
      }
    }
  } catch {
    // fallback gracefully to static manifest
  }

  const additions = [];
  for (const [id, ov] of overrides.entries()) {
    if (!baseIds.has(id) && !ov.deleted) {
      additions.push(ov);
    }
  }

  const mergedBase = [];
  for (const item of SEO_CATALOG) {
    const ov = overrides.get(item.id);
    if (ov) {
      if (!ov.deleted) mergedBase.push(ov);
    } else {
      mergedBase.push(item);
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
  if (item.type === 'series' && epNum != null) {
    if (seasonNum != null && (item.seasons?.length || 0) > 1) {
      return `${origin}/watch/${item.id}/s/${seasonNum}/ep/${epNum}`;
    }
    return `${origin}/watch/${item.id}/ep/${epNum}`;
  }
  return `${origin}/watch/${item.id}`;
}

function buildSitemapXml(origin, catalog) {
  const today = new Date().toISOString().slice(0, 10);
  const urls = [];

  urls.push(
    `  <url><loc>${escXml(origin)}/</loc><lastmod>${today}</lastmod><changefreq>hourly</changefreq><priority>1.0</priority></url>`
  );

  for (const { tab } of ALL_TABS) {
    urls.push(
      `  <url><loc>${escXml(origin)}/?tab=${tab}</loc><lastmod>${today}</lastmod><changefreq>daily</changefreq><priority>0.9</priority></url>`
    );
  }

  for (const item of catalog) {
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

function buildRssXml(origin, catalog) {
  const itemsXml = catalog.slice(0, 50)
    .map((item) => {
      const link = `${origin}/watch/${item.id}`;
      return `    <item>\n      <title>${escXml(`${item.title} (${item.year})`)}</title>\n      <link>${escXml(link)}</link>\n      <guid>${escXml(link)}</guid>\n      <description>${escXml(item.synopsis)}</description>\n    </item>`;
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0">\n  <channel>\n    <title>${escXml(SITE_NAME)}</title>\n    <link>${escXml(origin)}/</link>\n    <description>${escXml(DEFAULT_DESC)}</description>\n    <language>ar</language>\n${itemsXml}\n  </channel>\n</rss>`;
}

function filterByTab(tab, catalog) {
  if (!tab || tab === 'home') return catalog;
  if (tab === 'movies') return catalog.filter((i) => i.type === 'movie');
  if (tab === 'series') return catalog.filter((i) => i.type === 'series');
  if (tab === 'marvel') {
    return catalog.filter((i) => (i.genres || []).includes('مارفيل'));
  }
  if (tab === 'horror') {
    return catalog.filter((i) => (i.genres || []).includes('رعب'));
  }
  if (tab === 'cartoons') {
    return catalog.filter((i) =>
      (i.genres || []).some((g) => g === 'كرتون' || g === 'أنيميشن')
    );
  }
  if (tab === 'drama') {
    return catalog.filter((i) => (i.genres || []).includes('دراما'));
  }
  if (tab === 'scifi') {
    return catalog.filter((i) =>
      (i.genres || []).some((g) => g === 'خيال علمي' || g === 'فانتازيا')
    );
  }
  if (tab === 'action') {
    return catalog.filter((i) =>
      (i.genres || []).some((g) => g === 'أكشن' || g === 'جريمة' || g === 'إثارة')
    );
  }
  return catalog;
}

function buildSsrBody(origin, seo, matchedItem, sNum, eNum, tab, catalog) {
  const navLinks = ALL_TABS.map(
    ({ tab: t, label }) => `<a href="${escHtml(origin)}/?tab=${t}">${escHtml(label)}</a>`
  ).join(' · ') + ` · <a href="https://kube-movie.mmmi10na1010.workers.dev/">KuBe Movie كيوبي موفي</a> · <a href="https://egy-turk.mmmi10na1010.workers.dev/">EGY TURK ايجي تورك</a> · <a href="https://egy-anime.mmmi10na1010.workers.dev/">EgyAnime ايجي أنمي</a>`;

  if (matchedItem) {
    const episodesLinks =
      matchedItem.type === 'series' && Array.isArray(matchedItem.seasons)
        ? matchedItem.seasons
            .map((s) => {
              const eps = (s.episodes || [])
                .map((ep) => {
                  const epUrl = buildWatchUrl(origin, matchedItem, s.seasonNumber, ep);
                  return `<a href="${escHtml(epUrl)}">${escHtml(matchedItem.title)} ${escHtml(s.title || `الموسم ${s.seasonNumber}`)} الحلقة ${ep}</a>`;
                })
                .join(' ');
              return `<section><h2>${escHtml(s.title || `الموسم ${s.seasonNumber}`)}</h2><div>${eps}</div></section>`;
            })
            .join('\n')
        : '';

    const relatedLinks = catalog.filter((x) => x.id !== matchedItem.id)
      .slice(0, 12)
      .map(
        (x) =>
          `<a href="${escHtml(origin)}/watch/${escHtml(x.id)}">${escHtml(x.title)} (${x.year})</a>`
      )
      .join(' · ');

    const heading =
      matchedItem.type === 'series' && eNum != null
        ? `${matchedItem.originalTitle || matchedItem.title} — ${matchedItem.title}${sNum != null ? ` الموسم ${sNum}` : ''} الحلقة ${eNum}`
        : `${matchedItem.title} (${matchedItem.year})`;

    return `<main dir="rtl" lang="ar" style="background:#060608;color:#f4f4f5;padding:16px;font-family:Cairo,sans-serif">
      <header><a href="${escHtml(origin)}/">${escHtml(SITE_NAME)}</a> | ${navLinks}</header>
      <article>
        <h1>${escHtml(heading)}</h1>
        ${matchedItem.posterUrl ? `<img src="${escHtml(matchedItem.posterUrl)}" alt="${escHtml(matchedItem.title)}" width="240" height="360" />` : ''}
        <p>${escHtml(matchedItem.synopsis)}</p>
        <p>${escHtml((matchedItem.genres || []).join('، '))}</p>
        ${episodesLinks}
      </article>
      <aside><h3>أعمال أخرى على EGYFLIX</h3><div>${relatedLinks}</div></aside>
    </main>`;
  }

  const list = filterByTab(tab, catalog);
  const cards = list
    .map(
      (item) => `<article>
        <a href="${escHtml(origin)}/watch/${escHtml(item.id)}">
          ${item.posterUrl ? `<img src="${escHtml(item.posterUrl)}" alt="${escHtml(item.title)}" width="180" height="270" />` : ''}
          <h2>${escHtml(item.title)} (${item.year})</h2>
        </a>
        <p>${escHtml(item.synopsis)}</p>
      </article>`
    )
    .join('\n');

  return `<main dir="rtl" lang="ar" style="background:#060608;color:#f4f4f5;padding:16px;font-family:Cairo,sans-serif">
    <header><a href="${escHtml(origin)}/">${escHtml(SITE_NAME)}</a> | ${navLinks}</header>
    <h1>${escHtml(seo.title)}</h1>
    <p>${escHtml(seo.description)}</p>
    <section>${cards}</section>
  </main>`;
}

function resolveRouteSeo(url, catalog) {
  const origin = url.origin;
  const pathname = url.pathname || '/';
  const tab = url.searchParams.get('tab');
  const search = url.searchParams.get('search');

  let title = `${SITE_NAME} | مشاهدة وتحميل الأفلام والمسلسلات الأجنبية المترجمة`;
  let description = DEFAULT_DESC;
  let canonical = `${origin}/`;
  let ogType = 'website';
  let image = '';
  let matchedItem = null;
  let matchedSeason = null;
  let matchedEpisode = null;

  const listPreview = filterByTab(tab, catalog).slice(0, 30);
  let jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': `${origin}/#website`,
        name: SITE_NAME,
        alternateName: ['EGYFLIX', 'ايجي فليكس', 'إيجي فليكس', 'موقع ايجي فليكس', 'موقع إيجي فليكس', 'Egyflix'],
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
          'https://egy-anime.mmmi10na1010.workers.dev/'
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
          url: `${origin}/watch/${item.id}`,
        })),
      },
    ],
  };

  if (search) {
    title = `نتائج البحث عن "${search}" | ${SITE_NAME}`;
    description = `نتائج البحث عن ${search} في أفلام ومسلسلات ايجي فليكس EGYFLIX الأجنبية المترجمة.`;
    canonical = `${origin}/?search=${encodeURIComponent(search)}`;
  } else if (tab) {
    const tabTitles = {
      marvel: 'أفلام عالم مارفيل وسبايدرمان والمعاقب مترجمة كاملة',
      horror: 'أفلام ومسلسلات الرعب الأجنبية المترجمة',
      cartoons: 'Animation & Cartoons — أفلام ومسلسلات الأنيميشن والكرتون مترجم ومدبلج',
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
      const item = catalog.find((x) => x.id === id);
      if (item) {
        matchedItem = item;
        const sNum = match[3] ? Number(match[3]) : null;
        const eNum = match[4] ? Number(match[4]) : match[5] ? Number(match[5]) : null;
        matchedSeason = sNum;
        matchedEpisode = eNum;
        image = item.posterUrl || '';
        canonical = buildWatchUrl(origin, item, sNum, eNum);

        const englishName = item.originalTitle || item.title;
        const arabicName = item.title.includes(' — ')
          ? item.title.split(' — ').slice(1).join(' — ').trim()
          : item.title;
        const isAnimation =
          item.categoryId === 'foreign_cartoons' ||
          (item.genres || []).some((g) => g === 'كرتون' || g === 'أنيميشن');
        const animHint = isAnimation ? 'Animation · أنيميشن ' : '';

        if (item.type === 'series' && eNum != null) {
          const seasonObj =
            (sNum != null
              ? item.seasons?.find((s) => s.seasonNumber === sNum)
              : item.seasons?.[0]) || item.seasons?.[0];
          const sLabel =
            (item.seasons?.length || 0) > 1 && seasonObj ? `S${seasonObj.seasonNumber} · ${seasonObj.title} ` : '';
          title = `${englishName}${arabicName ? ` — ${arabicName}` : ''} ${sLabel}Ep ${eNum} الحلقة ${eNum} | ${SITE_NAME}`;
          description = `Watch ${animHint}${englishName}${arabicName ? ` (${arabicName})` : ''} ${sLabel}Episode ${eNum} (الحلقة ${eNum}) subbed/dubbed HD. ${item.synopsis}`;
          ogType = 'video.episode';
        } else if (item.type === 'series') {
          title = `${englishName}${arabicName ? ` — ${arabicName}` : ''} (${item.year}) ${animHint}Full Series | ${SITE_NAME}`;
          description = `Watch & download ${animHint}${englishName}${arabicName ? ` (${arabicName})` : ''} (${item.year}) all seasons & episodes subbed/dubbed HD. ${item.synopsis}`;
          ogType = 'video.tv_show';
        } else {
          title = `${englishName}${arabicName ? ` — ${arabicName}` : ''} (${item.year}) ${animHint}HD | ${SITE_NAME}`;
          description = `Watch & download ${animHint}${englishName}${arabicName ? ` (${arabicName})` : ''} (${item.year}) subbed/dubbed HD. ${item.synopsis}`;
          ogType = 'video.movie';
        }

        jsonLd = {
          '@context': 'https://schema.org',
          '@type': item.type === 'series' ? (eNum != null ? 'TVEpisode' : 'TVSeries') : 'Movie',
          name: englishName,
          alternateName: arabicName ? [arabicName, item.title] : item.title,
          description,
          image: item.posterUrl,
          datePublished: `${item.year}-01-01`,
          genre: isAnimation ? [...(item.genres || []), 'Animation', 'Cartoon'] : item.genres,
          inLanguage: ['en', 'ar'],
          url: canonical,
        };
      }
    }
  }

  return {
    title,
    description,
    canonical,
    ogType,
    image,
    jsonLd,
    matchedItem,
    matchedSeason,
    matchedEpisode,
    tab,
  };
}


function tgDecodeXml(str = "") {
  return String(str)
    .replace(/^<!\[CDATA\[([\s\S]*?)\]\]>$/, "$1")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, "\"")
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
    const title = titleM ? tgDecodeXml(titleM[1]) : "";
    const link = linkM ? tgDecodeXml(linkM[1]) : "";
    const description = descM ? tgDecodeXml(descM[1]) : "";
    const posterUrl = encM ? tgDecodeXml(encM[1]) : "";
    if (title && link) items.push({ title, link, description, posterUrl });
  }
  return items;
}

async function tgPostItem(botToken, chatId, badge, subtitle, item) {
  const cleanDesc = (item.description || "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
  const shortDesc = cleanDesc.length > 260 ? cleanDesc.slice(0, 257) + "..." : cleanDesc;
  const captionLines = [
    `<b>${escHtml(badge)}</b>`,
    `<i>${escHtml(subtitle)}</i>`,
    "",
    `🎥 <b>${escHtml(item.title)}</b>`
  ];
  if (shortDesc) captionLines.push("", `📝 ${escHtml(shortDesc)}`);
  captionLines.push("", "🔗 شاهد وحمّل الآن بأعلى جودة 👇");
  const caption = captionLines.join("\n");
  const reply_markup = {
    inline_keyboard: [[{ text: "▶️ مشاهدة وتحميل الآن", url: item.link }]]
  };

  if (item.posterUrl && /^https:\/\//i.test(item.posterUrl)) {
    const photoRes = await fetch(`https://api.telegram.org/bot${botToken}/sendPhoto`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, photo: item.posterUrl, caption, parse_mode: "HTML", reply_markup })
    });
    const photoJson = await photoRes.json().catch(() => ({}));
    if (photoRes.ok && photoJson.ok) return;
  }

  await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      chat_id: chatId,
      text: caption,
      parse_mode: "HTML",
      link_preview_options: { is_disabled: false },
      reply_markup
    })
  });
}

async function runTelegramCron(env) {
  const botToken = env?.TELEGRAM_BOT_TOKEN;
  const chatId = env?.TELEGRAM_CHAT_ID || "@egyflixx7";
  if (!botToken) return;

  const slot = Math.floor(Date.now() / (3 * 3600 * 1000));

  try {
    const egyflixCatalog = await fetchLiveSeoCatalog();
    if (egyflixCatalog.length > 0) {
      const picked = egyflixCatalog[slot % egyflixCatalog.length];
      await tgPostItem(botToken, chatId, "🎬 EGYFLIX ايجي فليكس", "أفلام ومسلسلات وأنيميشن أجنبي", {
        title: `${picked.title} (${picked.year})`,
        link: `https://egyflix.mmmi10na1010.workers.dev/watch/${picked.id}`,
        description: picked.synopsis || "",
        posterUrl: picked.posterUrl || ""
      });
    }
  } catch (e) {
    console.error("Telegram cron egyflix error:", e);
  }

  const rssSites = [
    {
      badge: "🇹🇷 EGY TURK ايجي تورك",
      subtitle: "مسلسلات وأفلام تركية مترجمة",
      rssUrl: "https://egy-turk.mmmi10na1010.workers.dev/rss.xml"
    },
    {
      badge: "⚡ EgyAnime ايجي أنمي",
      subtitle: "مسلسلات وأفلام أنمي مترجمة",
      rssUrl: "https://egy-anime.mmmi10na1010.workers.dev/rss.xml"
    },
    {
      badge: "🔥 KuBe Movie كيوبي موفي",
      subtitle: "أفلام ومسلسلات عربية وأجنبية",
      rssUrl: "https://kube-movie.mmmi10na1010.workers.dev/rss.xml"
    }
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
      console.error("Telegram cron error:", s.rssUrl, e);
    }
  }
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

        if (url.pathname === "/googleffea9b8fd09541c4.html") {
      return new Response("google-site-verification: googleffea9b8fd09541c4.html", {
        status: 200,
        headers: {
          "content-type": "text/html; charset=utf-8",
          "cache-control": "public, max-age=3600",
        },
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

    if (url.pathname === '/googled9896eddae45373c.html') {
      return new Response('google-site-verification: googled9896eddae45373c.html', {
        headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=300' },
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
      const liveCatalog = await fetchLiveSeoCatalog();
      return new Response(buildSitemapXml(origin, liveCatalog), {
        headers: {
          'content-type': 'application/xml; charset=utf-8',
          'cache-control': 'public, max-age=300',
        },
      });
    }

    if (url.pathname === '/rss.xml' || url.pathname === '/feed.xml') {
      const liveCatalog = await fetchLiveSeoCatalog();
      return new Response(buildRssXml(origin, liveCatalog), {
        headers: {
          'content-type': 'application/rss+xml; charset=utf-8',
          'cache-control': 'public, max-age=300',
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

    const liveCatalog = await fetchLiveSeoCatalog();
    const seo = resolveRouteSeo(url, liveCatalog);
    let html = await res.text();
    const headTags = [
      seo.image ? `<meta property="og:image" content="${escHtml(seo.image)}" />` : '',
      seo.image ? `<meta name="twitter:image" content="${escHtml(seo.image)}" />` : '',
    ]
      .filter(Boolean)
      .join('\n    ');

    const ssrFallback = buildSsrBody(
      origin,
      seo,
      seo.matchedItem,
      seo.matchedSeason,
      seo.matchedEpisode,
      seo.tab,
      liveCatalog
    );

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
      .replace(/<link\s+rel="canonical"[^>]*>/i, `<link rel="canonical" id="egyflix-canonical-link" href="${escHtml(seo.canonical)}" />`)
      .replace(/<meta\s+property="og:url"[^>]*>/i, `<meta property="og:url" content="${escHtml(seo.canonical)}" />`)
      .replace(/<meta\s+property="og:type"[^>]*>/i, `<meta property="og:type" content="${escHtml(seo.ogType)}" />`)
      .replace(/<script\s+id="egyflix-schema-jsonld"\s+type="application\/ld\+json">[\s\S]*?<\/script>/i, `<script id="egyflix-schema-jsonld" type="application/ld+json">${JSON.stringify(seo.jsonLd).replace(/<\/script/gi, "<\\/script")}</script>`)
      .replace('</head>', headTags ? `    ${headTags}\n  </head>` : '</head>')
      .replace(/<!-- EGYFLIX_SEO_ROOT_START -->[\s\S]*?<!-- EGYFLIX_SEO_ROOT_END -->/i, `<!-- EGYFLIX_SEO_ROOT_START --><div id="root">${ssrFallback}</div><!-- EGYFLIX_SEO_ROOT_END -->`);

    const headers = new Headers(res.headers);
    headers.set('content-type', 'text/html; charset=utf-8');
    headers.set('x-robots-tag', 'index, follow, max-image-preview:large');
    return new Response(html, { status: res.status, headers });
  },
  async scheduled(_event, env, ctx) {
    ctx.waitUntil(runTelegramCron(env));
  },
};
