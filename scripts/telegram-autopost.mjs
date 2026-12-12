import fs from 'node:fs';
import path from 'node:path';

const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN || '';
const CHAT_ID = process.env.TELEGRAM_CHAT_ID || '';
const MAX_PER_SITE = Math.max(1, Math.min(5, Number(process.env.MAX_PER_SITE || 1) || 1));
const DRY_RUN = process.env.DRY_RUN === 'true';

const STATE_PATH = path.resolve(process.cwd(), '.github', 'telegram-posted.json');
const MANIFEST_PATH = path.resolve(process.cwd(), 'src', 'data', 'seoManifest.json');
const FIREBASE_CFG_PATH = path.resolve(process.cwd(), 'firebase-applet-config.json');

const SITES = [
  {
    key: 'egyflix',
    badge: '🎬 EGYFLIX ايجي فليكس',
    subtitle: 'أفلام ومسلسلات وأنيميشن أجنبي',
    rssUrl: 'https://egyflix.mmmi10na1010.workers.dev/rss.xml'
  },
  {
    key: 'egy-turk',
    badge: '🇹🇷 EGY TURK ايجي تورك',
    subtitle: 'مسلسلات وأفلام تركية مترجمة',
    rssUrl: 'https://egy-turk.mmmi10na1010.workers.dev/rss.xml'
  },
  {
    key: 'egy-anime',
    badge: '⚡ EgyAnime ايجي أنمي',
    subtitle: 'مسلسلات وأفلام أنمي مترجمة',
    rssUrl: 'https://egy-anime.mmmi10na1010.workers.dev/rss.xml'
  },
  {
    key: 'kube-movie',
    badge: '🔥 KuBe Movie كيوبي موفي',
    subtitle: 'أفلام ومسلسلات عربية وأجنبية',
    rssUrl: 'https://kube-movie.mmmi10na1010.workers.dev/rss.xml'
  }
];

function decodeXml(str = '') {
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

function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function extractTag(block, tag) {
  const m = block.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i'));
  return m ? decodeXml(m[1]) : '';
}

function extractEnclosureUrl(block) {
  const m = block.match(/<enclosure[^>]+url=["']([^"']+)["']/i);
  return m ? decodeXml(m[1]) : '';
}

function parseRssItems(xml) {
  const items = [];
  const matches = xml.matchAll(/<item>([\s\S]*?)<\/item>/gi);
  for (const m of matches) {
    const block = m[1];
    const title = extractTag(block, 'title');
    const link = extractTag(block, 'link');
    const guid = extractTag(block, 'guid') || link;
    const description = extractTag(block, 'description');
    const posterUrl = extractEnclosureUrl(block);
    if (title && link) {
      items.push({ title, link, guid, description, posterUrl });
    }
  }
  return items;
}

async function loadEgyflixPosterMap() {
  const map = new Map();
  try {
    if (fs.existsSync(MANIFEST_PATH)) {
      const list = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
      for (const item of list) {
        if (item?.id && item?.posterUrl) {
          map.set(item.id, item.posterUrl);
        }
      }
    }
  } catch {
    // ignore manifest read failure
  }

  try {
    if (fs.existsSync(FIREBASE_CFG_PATH)) {
      const cfg = JSON.parse(fs.readFileSync(FIREBASE_CFG_PATH, 'utf8'));
      if (cfg?.projectId && cfg?.firestoreDatabaseId && cfg?.apiKey) {
        const endpoint = `https://firestore.googleapis.com/v1/projects/${cfg.projectId}/databases/${cfg.firestoreDatabaseId}/documents:runQuery?key=${cfg.apiKey}`;
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            structuredQuery: {
              from: [{ collectionId: 'egyflix_media_items' }],
              limit: 300
            }
          }),
          signal: AbortSignal.timeout(10000)
        });
        if (res.ok) {
          const rows = await res.json();
          if (Array.isArray(rows)) {
            for (const row of rows) {
              const fields = row?.document?.fields;
              const id = fields?.id?.stringValue;
              const posterUrl = fields?.posterUrl?.stringValue;
              if (id && posterUrl) {
                map.set(id, posterUrl);
              }
            }
          }
        }
      }
    }
  } catch {
    // ignore firestore failure
  }
  return map;
}

function buildCaption(site, item) {
  const cleanTitle = item.title.trim();
  const cleanDesc = (item.description || '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const shortDesc = cleanDesc.length > 260 ? `${cleanDesc.slice(0, 257)}...` : cleanDesc;

  const lines = [
    `<b>${escapeHtml(site.badge)}</b>`,
    `<i>${escapeHtml(site.subtitle)}</i>`,
    '',
    `🎥 <b>${escapeHtml(cleanTitle)}</b>`
  ];
  if (shortDesc) {
    lines.push('', `📝 ${escapeHtml(shortDesc)}`);
  }
  lines.push('', '🔗 شاهد وحمّل الآن بأعلى جودة 👇');
  return lines.join('\n');
}

async function telegramApi(method, payload) {
  const res = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/${method}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(15000)
  });
  const data = await res.json();
  if (!res.ok || !data.ok) {
    throw new Error(`Telegram ${method} failed: ${data.description || res.status}`);
  }
  return data.result;
}

async function sendItemToTelegram(site, item) {
  const caption = buildCaption(site, item);
  const replyMarkup = {
    inline_keyboard: [[{ text: '▶️ مشاهدة وتحميل الآن', url: item.link }]]
  };

  if (DRY_RUN) {
    console.log(`[DRY_RUN] ${site.key}: ${item.title} -> ${item.link} (poster: ${item.posterUrl || 'none'})`);
    return;
  }

  if (item.posterUrl && /^https:\/\//i.test(item.posterUrl)) {
    try {
      await telegramApi('sendPhoto', {
        chat_id: CHAT_ID,
        photo: item.posterUrl,
        caption,
        parse_mode: 'HTML',
        reply_markup: replyMarkup
      });
      return;
    } catch (err) {
      console.warn(`sendPhoto failed for ${item.link}, falling back to sendMessage: ${err.message}`);
    }
  }

  await telegramApi('sendMessage', {
    chat_id: CHAT_ID,
    text: caption,
    parse_mode: 'HTML',
    link_preview_options: { is_disabled: false },
    reply_markup: replyMarkup
  });
}

function loadState() {
  try {
    if (fs.existsSync(STATE_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(STATE_PATH, 'utf8'));
      if (Array.isArray(parsed?.posted)) {
        return parsed.posted;
      }
    }
  } catch {
    // start fresh
  }
  return [];
}

function saveState(postedArr) {
  fs.mkdirSync(path.dirname(STATE_PATH), { recursive: true });
  const trimmed = postedArr.slice(-2500);
  fs.writeFileSync(STATE_PATH, JSON.stringify({ posted: trimmed, updatedAt: new Date().toISOString() }, null, 2) + '\n', 'utf8');
}

async function main() {
  if (!DRY_RUN && (!BOT_TOKEN || !CHAT_ID)) {
    throw new Error('TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID must be set');
  }

  const postedList = loadState();
  const postedSet = new Set(postedList);
  const egyflixPosters = await loadEgyflixPosterMap();

  let sentCount = 0;

  for (const site of SITES) {
    try {
      const res = await fetch(site.rssUrl, { signal: AbortSignal.timeout(15000) });
      if (!res.ok) {
        console.warn(`RSS fetch failed for ${site.key}: HTTP ${res.status}`);
        continue;
      }
      const xml = await res.text();
      const items = parseRssItems(xml);

      const unposted = items.filter((item) => !postedSet.has(item.guid) && !postedSet.has(item.link));
      const batch = unposted.slice(0, MAX_PER_SITE);

      for (const item of batch) {
        if (!item.posterUrl && site.key === 'egyflix') {
          const match = item.link.match(/\/watch\/([^/?#]+)/);
          if (match) {
            const id = decodeURIComponent(match[1]);
            item.posterUrl = egyflixPosters.get(id) || '';
          }
        }
        await sendItemToTelegram(site, item);
        postedSet.add(item.guid);
        postedList.push(item.guid);
        sentCount += 1;
        console.log(`Posted [${site.key}]: ${item.title}`);
        if (!DRY_RUN) {
          await new Promise((r) => setTimeout(r, 1500));
        }
      }
    } catch (err) {
      console.error(`Error processing ${site.key}:`, err.message);
    }
  }

  if (!DRY_RUN && sentCount > 0) {
    saveState(postedList);
  }
  console.log(`Done. Total posted: ${sentCount}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
