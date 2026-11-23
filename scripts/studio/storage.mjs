import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  statSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs';
import { basename, extname, join, resolve } from 'node:path';
import { parse as parseYaml, stringify as stringifyYaml } from 'yaml';

export const ALLOWED_IMAGE_EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif', '.avif']);
const MAX_UPLOAD_BYTES = 15 * 1024 * 1024;
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function getPaths(rootDir) {
  return {
    rootDir,
    blogDir: join(rootDir, 'src/content/blog'),
    assetsDir: join(rootDir, 'src/content/blog/_assets'),
    uploadsDir: join(rootDir, 'public/uploads'),
    imagesDir: join(rootDir, 'public/images'),
    tagsPath: join(rootDir, 'src/data/tags.json'),
  };
}

export function slugify(input) {
  return String(input ?? '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/['’"]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-{2,}/g, '-');
}

export function isValidSlug(slug) {
  return typeof slug === 'string' && slug.length > 0 && slug.length <= 120 && SLUG_RE.test(slug);
}

export function sanitizeImageFilename(originalName, prefix = '') {
  const rawExt = extname(originalName || '').toLowerCase();
  const ext = ALLOWED_IMAGE_EXTS.has(rawExt) ? rawExt : '';
  if (!ext) {
    throw new Error(`Unsupported image type "${rawExt || 'unknown'}". Allowed: JPG, PNG, WebP, GIF, AVIF.`);
  }
  const stem = basename(originalName, rawExt)
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64) || 'image';

  const cleanPrefix = prefix ? slugify(prefix).slice(0, 40) : '';
  const base = cleanPrefix && !stem.startsWith(cleanPrefix) ? `${cleanPrefix}-${stem}` : stem;
  return { base, ext };
}

export function uniqueFilename(dirs, base, ext) {
  let candidate = `${base}${ext}`;
  let counter = 2;
  while (dirs.some((dir) => existsSync(join(dir, candidate)))) {
    candidate = `${base}-${counter}${ext}`;
    counter += 1;
  }
  return candidate;
}

export function formatIsoDate(value) {
  if (!value) return '';
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString().slice(0, 10);
  }
  const str = String(value).trim();
  const match = str.match(/^(\d{4}-\d{2}-\d{2})/);
  if (match) return match[1];
  const parsed = new Date(str);
  if (!Number.isNaN(parsed.getTime())) return parsed.toISOString().slice(0, 10);
  return '';
}

export function parseMarkdownFile(raw) {
  const normalized = raw.replace(/\r\n/g, '\n');
  const match = normalized.match(/^---\n([\s\S]*?)\n---(?:\n([\s\S]*))?$/);
  if (!match) {
    return { frontmatter: {}, body: normalized.trimStart() };
  }
  const data = parseYaml(match[1]) ?? {};
  const body = (match[2] ?? '').replace(/^\n+/, '');
  return { frontmatter: data, body };
}

export function serializeMarkdownFile(frontmatter, body) {
  const ordered = {};
  ordered.title = String(frontmatter.title ?? '').trim();
  ordered.description = String(frontmatter.description ?? '').trim();
  ordered.pubDate = formatIsoDate(frontmatter.pubDate) || new Date().toISOString().slice(0, 10);

  if (frontmatter.updatedDate) {
    const updated = formatIsoDate(frontmatter.updatedDate);
    if (updated) ordered.updatedDate = updated;
  }

  ordered.tags = Array.isArray(frontmatter.tags)
    ? [...new Set(frontmatter.tags.map((t) => slugify(t)).filter(Boolean))]
    : [];

  if (frontmatter.cover) {
    ordered.cover = String(frontmatter.cover).trim();
  }
  if (frontmatter.coverUrl) {
    ordered.coverUrl = String(frontmatter.coverUrl).trim();
  }
  if (frontmatter.coverAlt && (frontmatter.cover || frontmatter.coverUrl)) {
    ordered.coverAlt = String(frontmatter.coverAlt).trim();
  }

  ordered.hideCover = Boolean(frontmatter.hideCover);

  if (frontmatter.canonicalURL && String(frontmatter.canonicalURL).trim()) {
    ordered.canonicalURL = String(frontmatter.canonicalURL).trim();
  }

  if (frontmatter.draft) {
    ordered.draft = true;
  }

  const yaml = stringifyYaml(ordered, {
    defaultStringType: 'QUOTE_DOUBLE',
    defaultKeyType: 'PLAIN',
    lineWidth: 0,
  }).trimEnd();

  const cleanBody = String(body ?? '').replace(/\r\n/g, '\n').replace(/^\n+/, '').trimEnd();
  return `---\n${yaml}\n---\n\n${cleanBody ? `${cleanBody}\n` : ''}`;
}

export function readTags(rootDir) {
  const { tagsPath } = getPaths(rootDir);
  const raw = readFileSync(tagsPath, 'utf8');
  const parsed = JSON.parse(raw);
  return [...parsed].sort((a, b) => a.name.localeCompare(b.name));
}

export function addTag(rootDir, name) {
  const cleanName = String(name ?? '').trim();
  const slug = slugify(cleanName);
  if (!cleanName || !isValidSlug(slug)) {
    throw new Error('Provide a valid tag name.');
  }
  const { tagsPath } = getPaths(rootDir);
  const tags = JSON.parse(readFileSync(tagsPath, 'utf8'));
  const existing = tags.find((t) => t.slug === slug);
  if (existing) return existing;

  const maxId = tags.reduce((max, t) => Math.max(max, Number(t.id) || 0), 0);
  const next = {
    id: maxId + 1,
    name: cleanName,
    slug,
    title: null,
    subtitle: null,
    singlePage: false,
  };
  tags.push(next);
  writeFileSync(tagsPath, `${JSON.stringify(tags, null, 2)}\n`, 'utf8');
  return next;
}

export function listPosts(rootDir) {
  const { blogDir } = getPaths(rootDir);
  const files = readdirSync(blogDir).filter((file) => file.endsWith('.md'));
  const posts = files.map((file) => {
    const slug = file.slice(0, -3);
    const fullPath = join(blogDir, file);
    const { frontmatter } = parseMarkdownFile(readFileSync(fullPath, 'utf8'));
    return {
      slug,
      title: String(frontmatter.title ?? slug),
      description: String(frontmatter.description ?? ''),
      pubDate: formatIsoDate(frontmatter.pubDate),
      updatedDate: formatIsoDate(frontmatter.updatedDate),
      tags: Array.isArray(frontmatter.tags) ? frontmatter.tags : [],
      cover: frontmatter.cover ? String(frontmatter.cover) : '',
      coverUrl: frontmatter.coverUrl ? String(frontmatter.coverUrl) : '',
      draft: Boolean(frontmatter.draft),
    };
  });

  return posts.sort((a, b) => (b.pubDate || '').localeCompare(a.pubDate || '') || a.slug.localeCompare(b.slug));
}

export function getPost(rootDir, slug) {
  if (!isValidSlug(slug)) {
    throw new Error(`Invalid post slug "${slug}".`);
  }
  const { blogDir } = getPaths(rootDir);
  const filePath = resolve(blogDir, `${slug}.md`);
  if (!filePath.startsWith(resolve(blogDir) + '/') || !existsSync(filePath)) {
    return null;
  }
  const raw = readFileSync(filePath, 'utf8');
  const { frontmatter, body } = parseMarkdownFile(raw);
  return {
    slug,
    frontmatter: {
      title: String(frontmatter.title ?? ''),
      description: String(frontmatter.description ?? ''),
      pubDate: formatIsoDate(frontmatter.pubDate),
      updatedDate: formatIsoDate(frontmatter.updatedDate),
      tags: Array.isArray(frontmatter.tags) ? frontmatter.tags.map(String) : [],
      cover: frontmatter.cover ? String(frontmatter.cover) : '',
      coverUrl: frontmatter.coverUrl ? String(frontmatter.coverUrl) : '',
      coverAlt: frontmatter.coverAlt ? String(frontmatter.coverAlt) : '',
      hideCover: Boolean(frontmatter.hideCover),
      canonicalURL: frontmatter.canonicalURL ? String(frontmatter.canonicalURL) : '',
      draft: Boolean(frontmatter.draft),
    },
    body,
    raw,
  };
}

export function savePost(rootDir, payload) {
  const slug = slugify(payload.slug || payload.frontmatter?.title);
  if (!isValidSlug(slug)) {
    throw new Error('Slug must use lowercase letters, numbers, and hyphens.');
  }

  const title = String(payload.frontmatter?.title ?? '').trim();
  const description = String(payload.frontmatter?.description ?? '').trim();
  const pubDate = formatIsoDate(payload.frontmatter?.pubDate);
  if (!title) throw new Error('Title is required.');
  if (!description) throw new Error('Description is required.');
  if (!pubDate) throw new Error('Publication date (YYYY-MM-DD) is required.');

  const { blogDir, assetsDir, uploadsDir } = getPaths(rootDir);
  const originalSlug = payload.originalSlug ? String(payload.originalSlug).trim() : '';
  const targetPath = resolve(blogDir, `${slug}.md`);
  if (!targetPath.startsWith(resolve(blogDir) + '/')) {
    throw new Error('Invalid target path.');
  }

  if (originalSlug && originalSlug !== slug) {
    if (!isValidSlug(originalSlug)) {
      throw new Error('Invalid original slug.');
    }
    if (existsSync(targetPath)) {
      throw new Error(`A post with slug "${slug}" already exists.`);
    }
  } else if (!originalSlug && existsSync(targetPath) && !payload.overwrite) {
    throw new Error(`A post with slug "${slug}" already exists. Open it to edit or choose another slug.`);
  }

  // If coverUrl points to /uploads/<file> and cover is empty or matches, ensure _assets copy exists
  const fm = { ...payload.frontmatter, title, description, pubDate };
  if (fm.cover && fm.cover.startsWith('./_assets/')) {
    const coverFile = basename(fm.cover);
    const assetFile = join(assetsDir, coverFile);
    const uploadFile = join(uploadsDir, coverFile);
    if (!existsSync(assetFile) && existsSync(uploadFile)) {
      mkdirSync(assetsDir, { recursive: true });
      writeFileSync(assetFile, readFileSync(uploadFile));
    }
    if (!fm.coverUrl && existsSync(uploadFile)) {
      fm.coverUrl = `/uploads/${coverFile}`;
    }
  } else if (!fm.cover && fm.coverUrl && fm.coverUrl.startsWith('/uploads/')) {
    const coverFile = basename(fm.coverUrl);
    const uploadFile = join(uploadsDir, coverFile);
    if (existsSync(uploadFile)) {
      mkdirSync(assetsDir, { recursive: true });
      const assetFile = join(assetsDir, coverFile);
      if (!existsSync(assetFile)) {
        writeFileSync(assetFile, readFileSync(uploadFile));
      }
      fm.cover = `./_assets/${coverFile}`;
    }
  }

  const markdown = serializeMarkdownFile(fm, payload.body ?? '');

  if (originalSlug && originalSlug !== slug) {
    const oldPath = resolve(blogDir, `${originalSlug}.md`);
    if (existsSync(oldPath)) {
      renameSync(oldPath, targetPath);
    }
  }

  writeFileSync(targetPath, markdown, 'utf8');
  return {
    slug,
    path: `src/content/blog/${slug}.md`,
    frontmatter: fm,
    raw: markdown,
  };
}

export function deletePost(rootDir, slug) {
  if (!isValidSlug(slug)) {
    throw new Error(`Invalid post slug "${slug}".`);
  }
  const { blogDir } = getPaths(rootDir);
  const filePath = resolve(blogDir, `${slug}.md`);
  if (!filePath.startsWith(resolve(blogDir) + '/') || !existsSync(filePath)) {
    throw new Error(`Post "${slug}" not found.`);
  }
  unlinkSync(filePath);
  return { deleted: slug };
}

export function listMedia(rootDir) {
  const { uploadsDir, imagesDir } = getPaths(rootDir);
  const items = [];

  const collect = (dir, urlPrefix, group) => {
    if (!existsSync(dir)) return;
    for (const file of readdirSync(dir)) {
      if (file.startsWith('thumbnail_') || file.startsWith('small_') || file.startsWith('medium_') || file.startsWith('large_')) {
        continue;
      }
      const ext = extname(file).toLowerCase();
      if (!ALLOWED_IMAGE_EXTS.has(ext)) continue;
      const fullPath = join(dir, file);
      const st = statSync(fullPath);
      if (!st.isFile()) continue;
      items.push({
        name: file,
        url: `${urlPrefix}/${file}`,
        coverPath: group === 'uploads' ? `./_assets/${file}` : '',
        group,
        mtimeMs: st.mtimeMs,
        size: st.size,
      });
    }
  };

  collect(uploadsDir, '/uploads', 'uploads');
  collect(imagesDir, '/images', 'images');

  return items.sort((a, b) => b.mtimeMs - a.mtimeMs || a.name.localeCompare(b.name));
}

export function saveUploadedImage(rootDir, { filename, dataBase64, kind = 'inline', slug = '' }) {
  if (!filename || !dataBase64) {
    throw new Error('Image filename and data are required.');
  }
  const buffer = Buffer.from(dataBase64, 'base64');
  if (!buffer.length) {
    throw new Error('Uploaded image is empty.');
  }
  if (buffer.length > MAX_UPLOAD_BYTES) {
    throw new Error('Image exceeds the 15 MB limit.');
  }

  const { uploadsDir, assetsDir } = getPaths(rootDir);
  mkdirSync(uploadsDir, { recursive: true });
  mkdirSync(assetsDir, { recursive: true });

  const { base, ext } = sanitizeImageFilename(filename, slug);
  const dirs = kind === 'cover' ? [uploadsDir, assetsDir] : [uploadsDir];
  const finalName = uniqueFilename(dirs, base, ext);

  writeFileSync(join(uploadsDir, finalName), buffer);
  if (kind === 'cover') {
    writeFileSync(join(assetsDir, finalName), buffer);
  }

  return {
    name: finalName,
    url: `/uploads/${finalName}`,
    cover: kind === 'cover' ? `./_assets/${finalName}` : '',
    coverUrl: `/uploads/${finalName}`,
    size: buffer.length,
  };
}

export function ensureCoverAsset(rootDir, url) {
  if (!url || typeof url !== 'string') {
    throw new Error('Image URL is required.');
  }
  const { uploadsDir, imagesDir, assetsDir } = getPaths(rootDir);
  let sourcePath = '';
  let fileName = '';

  if (url.startsWith('/uploads/')) {
    fileName = basename(url);
    sourcePath = resolve(uploadsDir, fileName);
    if (!sourcePath.startsWith(resolve(uploadsDir) + '/')) throw new Error('Invalid image path.');
  } else if (url.startsWith('/images/')) {
    fileName = basename(url);
    sourcePath = resolve(imagesDir, fileName);
    if (!sourcePath.startsWith(resolve(imagesDir) + '/')) throw new Error('Invalid image path.');
  } else {
    throw new Error('Cover image must be an uploaded file or in /uploads/ or /images/.');
  }

  if (!existsSync(sourcePath)) {
    throw new Error(`Image "${url}" not found on disk.`);
  }

  mkdirSync(assetsDir, { recursive: true });
  const targetAsset = join(assetsDir, fileName);
  if (!existsSync(targetAsset)) {
    writeFileSync(targetAsset, readFileSync(sourcePath));
  }

  return {
    cover: `./_assets/${fileName}`,
    coverUrl: url,
  };
}
