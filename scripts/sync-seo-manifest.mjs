import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const catalogTsPath = path.join(rootDir, 'src', 'data', 'catalog.ts');
const manifestPath = path.join(rootDir, 'src', 'data', 'seoManifest.json');

// Load catalog.ts dynamically using tsx when available or regex/esbuild fallback
const { build } = await import('esbuild');
const bundled = await build({
  entryPoints: [catalogTsPath],
  bundle: true,
  platform: 'node',
  format: 'esm',
  write: false,
});
const code = bundled.outputFiles[0].text;
const tmpModule = path.join(rootDir, '.tmp_catalog_export.mjs');
fs.writeFileSync(tmpModule, code, 'utf8');
try {
  const mod = await import(`${tmpModule}?t=${Date.now()}`);
  const catalog = mod.INITIAL_CATALOG || [];
  const manifest = catalog.map((item) => ({
    id: item.id,
    type: item.type,
    categoryId: item.categoryId,
    title: item.title,
    originalTitle: item.originalTitle || '',
    year: item.year,
    rating: item.rating,
    quality: item.quality || '1080p FHD',
    duration: item.duration || '',
    country: item.country || '',
    genres: item.genres || [],
    synopsis: item.synopsis || '',
    cast: item.cast || [],
    posterUrl: item.posterUrl || '',
    backdropUrl: item.backdropUrl || '',
    updatedAt: item.updatedAt || new Date().toISOString().slice(0, 10),
    seasons: Array.isArray(item.seasons)
      ? item.seasons.map((s) => ({
          seasonNumber: Number(s.seasonNumber) || 1,
          title: s.title || `الموسم ${s.seasonNumber || 1}`,
          episodes: Array.isArray(s.episodes)
            ? s.episodes.map((ep) => ({
                episodeNumber: Number(ep.episodeNumber) || 1,
                title: ep.title || `الحلقة ${ep.episodeNumber || 1}`,
                duration: ep.duration || '',
                description: ep.description || '',
              }))
            : [],
        }))
      : [],
  }));
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n', 'utf8');
  console.log(`Synced seoManifest.json: ${manifest.length} items (${fs.statSync(manifestPath).size} bytes)`);
} finally {
  fs.rmSync(tmpModule, { force: true });
}
