import { Editor } from '@tiptap/core';
import Image from '@tiptap/extension-image';
import Link from '@tiptap/extension-link';
import Placeholder from '@tiptap/extension-placeholder';
import { Markdown } from '@tiptap/markdown';
import StarterKit from '@tiptap/starter-kit';
import { stringify as stringifyYaml } from 'yaml';

const todayIso = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

function slugify(input) {
  return String(input ?? '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/['’"]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-{2,}/g, '-');
}

const state = {
  originalSlug: '',
  slugManuallyEdited: false,
  selectedTags: new Set(),
  cover: '',
  coverUrl: '',
  allTags: [],
  allPosts: [],
  allMedia: [],
  viewMode: 'rich', // 'rich' | 'markdown'
  dirty: false,
  imageModalMode: 'inline', // 'inline' | 'cover'
  pendingImageUrl: '',
  pendingImageCover: '',
};

// DOM references
const el = {
  dirtyIndicator: document.getElementById('dirty-indicator'),
  postCount: document.getElementById('post-count'),
  toast: document.getElementById('toast'),
  btnOpenPosts: document.getElementById('btn-open-posts'),
  btnNewPost: document.getElementById('btn-new-post'),
  tabRich: document.getElementById('tab-rich'),
  tabMarkdown: document.getElementById('tab-markdown'),
  btnSaveDraft: document.getElementById('btn-save-draft'),
  btnSavePublish: document.getElementById('btn-save-publish'),

  title: document.getElementById('fm-title'),
  description: document.getElementById('fm-description'),
  slug: document.getElementById('fm-slug'),
  slugFilePreview: document.getElementById('slug-file-preview'),
  pubDate: document.getElementById('fm-pubDate'),
  updatedDate: document.getElementById('fm-updatedDate'),
  canonicalURL: document.getElementById('fm-canonicalURL'),
  draft: document.getElementById('fm-draft'),
  draftLabel: document.getElementById('fm-draft-label'),
  hideCover: document.getElementById('fm-hideCover'),
  coverAlt: document.getElementById('fm-coverAlt'),

  tagsList: document.getElementById('tags-list'),
  newTagInput: document.getElementById('new-tag-input'),
  btnAddTag: document.getElementById('btn-add-tag'),

  coverDropzone: document.getElementById('cover-dropzone'),
  coverEmpty: document.getElementById('cover-empty'),
  coverPreviewWrap: document.getElementById('cover-preview-wrap'),
  coverPreviewImg: document.getElementById('cover-preview-img'),
  coverPathLabel: document.getElementById('cover-path-label'),
  coverFileInput: document.getElementById('cover-file-input'),
  coverReplaceInput: document.getElementById('cover-replace-input'),
  btnPickCover: document.getElementById('btn-pick-cover'),
  btnPickCover2: document.getElementById('btn-pick-cover-2'),
  btnClearCover: document.getElementById('btn-clear-cover'),

  richToolbarBand: document.getElementById('rich-toolbar-band'),
  richPane: document.getElementById('rich-pane'),
  markdownPane: document.getElementById('markdown-pane'),
  editorSurface: document.getElementById('editor-surface'),
  wordCount: document.getElementById('word-count'),
  mdBodyTextarea: document.getElementById('md-body-textarea'),
  mdFullPreview: document.getElementById('md-full-preview'),
  btnCopyMd: document.getElementById('btn-copy-md'),
  btnInsertLink: document.getElementById('btn-insert-link'),
  btnInsertImage: document.getElementById('btn-insert-image'),

  postsDialog: document.getElementById('posts-dialog'),
  postsSearch: document.getElementById('posts-search'),
  postsList: document.getElementById('posts-list'),

  linkDialog: document.getElementById('link-dialog'),
  linkForm: document.getElementById('link-form'),
  linkText: document.getElementById('link-text'),
  linkUrl: document.getElementById('link-url'),
  linkInternalSelect: document.getElementById('link-internal-select'),
  btnRemoveLink: document.getElementById('btn-remove-link'),

  imageDialog: document.getElementById('image-dialog'),
  imageDialogTitle: document.getElementById('image-dialog-title'),
  imgTabUrlBtn: document.getElementById('img-tab-url-btn'),
  imgPanelUpload: document.getElementById('img-panel-upload'),
  imgPanelLibrary: document.getElementById('img-panel-library'),
  imgPanelUrl: document.getElementById('img-panel-url'),
  modalUploadDrop: document.getElementById('modal-upload-drop'),
  modalFileInput: document.getElementById('modal-file-input'),
  modalUploadStatus: document.getElementById('modal-upload-status'),
  mediaSearch: document.getElementById('media-search'),
  mediaGrid: document.getElementById('media-grid'),
  imgUrlInput: document.getElementById('img-url-input'),
  imgAltInput: document.getElementById('img-alt-input'),
  imgSelectedPreview: document.getElementById('img-selected-preview'),
  imgSelectedThumb: document.getElementById('img-selected-thumb'),
  imgSelectedUrl: document.getElementById('img-selected-url'),
  btnConfirmImage: document.getElementById('btn-confirm-image'),
};

let toastTimer = null;
function showToast(message, isError = false) {
  el.toast.textContent = message;
  el.toast.classList.toggle('is-error', isError);
  el.toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.toast.hidden = true;
  }, isError ? 5500 : 3200);
}

async function api(url, options = {}) {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

function readFileAsBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const idx = result.indexOf(',');
      resolve(idx >= 0 ? result.slice(idx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Could not read file.'));
    reader.readAsDataURL(file);
  });
}

async function uploadImageFile(file, kind = 'inline') {
  const dataBase64 = await readFileAsBase64(file);
  const slug = slugify(el.slug.value || el.title.value);
  const { uploaded } = await api('/api/upload', {
    method: 'POST',
    body: JSON.stringify({
      filename: file.name || 'pasted-image.png',
      dataBase64,
      kind,
      slug,
    }),
  });
  await refreshMedia();
  return uploaded;
}

// Initialize Tiptap rich-text editor with Markdown parsing + serialization
const editor = new Editor({
  element: el.editorSurface,
  extensions: [
    StarterKit.configure({
      heading: { levels: [2, 3, 4] },
      link: false,
    }),
    Link.configure({
      openOnClick: false,
      autolink: true,
      HTMLAttributes: {
        rel: null,
        target: null,
      },
    }),
    Image.configure({
      inline: false,
      allowBase64: false,
    }),
    Placeholder.configure({
      placeholder: 'Start writing your post here. Use the toolbar above for headings, lists, links, code blocks, and images — or paste/drop an image directly onto the page.',
    }),
    Markdown.configure({
      markedOptions: { gfm: true, breaks: false },
    }),
  ],
  content: '',
  contentType: 'markdown',
  onUpdate: () => {
    markDirty();
    updateToolbarState();
    updateWordCount();
  },
  onSelectionUpdate: () => {
    updateToolbarState();
  },
});

function getCurrentBodyMarkdown() {
  if (state.viewMode === 'markdown') {
    return el.mdBodyTextarea.value;
  }
  return editor.getMarkdown().replace(/\n{3,}/g, '\n\n').trimEnd();
}

function collectFrontmatter(overrideDraft) {
  const isDraft = typeof overrideDraft === 'boolean' ? overrideDraft : el.draft.checked;
  const fm = {
    title: el.title.value.trim(),
    description: el.description.value.trim(),
    pubDate: el.pubDate.value || todayIso(),
    tags: [...state.selectedTags],
    hideCover: el.hideCover.checked,
    draft: isDraft,
  };
  if (el.updatedDate.value) fm.updatedDate = el.updatedDate.value;
  if (state.cover) fm.cover = state.cover;
  if (state.coverUrl) fm.coverUrl = state.coverUrl;
  if (el.coverAlt.value.trim() && (state.cover || state.coverUrl)) {
    fm.coverAlt = el.coverAlt.value.trim();
  }
  if (el.canonicalURL.value.trim()) fm.canonicalURL = el.canonicalURL.value.trim();
  return fm;
}

function buildFullMarkdownPreview() {
  const fm = collectFrontmatter();
  const ordered = {
    title: fm.title,
    description: fm.description,
    pubDate: fm.pubDate,
  };
  if (fm.updatedDate) ordered.updatedDate = fm.updatedDate;
  ordered.tags = fm.tags;
  if (fm.cover) ordered.cover = fm.cover;
  if (fm.coverUrl) ordered.coverUrl = fm.coverUrl;
  if (fm.coverAlt) ordered.coverAlt = fm.coverAlt;
  ordered.hideCover = fm.hideCover;
  if (fm.canonicalURL) ordered.canonicalURL = fm.canonicalURL;
  if (fm.draft) ordered.draft = true;

  const yaml = stringifyYaml(ordered, {
    defaultStringType: 'QUOTE_DOUBLE',
    defaultKeyType: 'PLAIN',
    lineWidth: 0,
  }).trimEnd();

  const body = getCurrentBodyMarkdown();
  return `---\n${yaml}\n---\n\n${body ? `${body}\n` : ''}`;
}

function updateMarkdownPreview() {
  if (state.viewMode === 'markdown') {
    el.mdFullPreview.textContent = buildFullMarkdownPreview();
  }
}

function updateWordCount() {
  const text = state.viewMode === 'markdown'
    ? el.mdBodyTextarea.value
    : editor.getText();
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  el.wordCount.textContent = `${words} ${words === 1 ? 'word' : 'words'}`;
}

function setDirty(isDirty, statusText) {
  state.dirty = isDirty;
  el.dirtyIndicator.classList.toggle('is-dirty', isDirty);
  el.dirtyIndicator.classList.toggle('is-saved', !isDirty && Boolean(state.originalSlug));
  if (statusText) {
    el.dirtyIndicator.textContent = statusText;
  } else if (isDirty) {
    el.dirtyIndicator.textContent = state.originalSlug
      ? `Unsaved changes — ${state.originalSlug}.md`
      : 'Unsaved new post';
  } else if (state.originalSlug) {
    el.dirtyIndicator.textContent = `Saved — ${state.originalSlug}.md`;
  } else {
    el.dirtyIndicator.textContent = 'New post';
  }
}

function markDirty() {
  if (!state.dirty) setDirty(true);
  updateMarkdownPreview();
}

function syncDraftLabel() {
  el.draftLabel.textContent = el.draft.checked
    ? 'Draft (hidden in production build)'
    : 'Published (included in build)';
}

function syncSlugPreview() {
  const s = slugify(el.slug.value) || 'new-post';
  el.slugFilePreview.textContent = s;
}

function renderCoverUi() {
  const previewSrc = state.coverUrl
    || (state.cover && state.cover.startsWith('./_assets/')
      ? `/_assets/${state.cover.slice('./_assets/'.length)}`
      : '');

  if (previewSrc) {
    el.coverEmpty.hidden = true;
    el.coverPreviewWrap.hidden = false;
    el.coverPreviewImg.src = previewSrc;
    el.coverPreviewImg.alt = el.coverAlt.value || '';
    el.coverPathLabel.textContent = `${state.cover || '(no _assets)'}  ·  ${state.coverUrl || ''}`;
  } else {
    el.coverEmpty.hidden = false;
    el.coverPreviewWrap.hidden = true;
    el.coverPreviewImg.removeAttribute('src');
    el.coverPathLabel.textContent = '';
  }
}

function renderTags() {
  el.tagsList.innerHTML = '';
  for (const tag of state.allTags) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'tag-toggle';
    const selected = state.selectedTags.has(tag.slug);
    btn.classList.toggle('is-selected', selected);
    btn.setAttribute('aria-pressed', String(selected));
    btn.textContent = tag.name;
    btn.title = `Slug: ${tag.slug}`;
    btn.addEventListener('click', () => {
      if (state.selectedTags.has(tag.slug)) {
        state.selectedTags.delete(tag.slug);
      } else {
        state.selectedTags.add(tag.slug);
      }
      renderTags();
      markDirty();
    });
    el.tagsList.appendChild(btn);
  }
}

function populateInternalLinkSelect() {
  el.linkInternalSelect.innerHTML = '<option value="">— Choose a post —</option>';
  for (const post of state.allPosts) {
    const opt = document.createElement('option');
    opt.value = `/posts/${post.slug}/`;
    opt.textContent = `${post.title} (${post.pubDate || 'no date'})`;
    opt.dataset.title = post.title;
    el.linkInternalSelect.appendChild(opt);
  }
}

function renderPostsList(filter = '') {
  const q = filter.trim().toLowerCase();
  const filtered = state.allPosts.filter((p) => {
    if (!q) return true;
    return (
      p.title.toLowerCase().includes(q)
      || p.slug.toLowerCase().includes(q)
      || p.tags.some((t) => t.toLowerCase().includes(q))
    );
  });

  el.postsList.innerHTML = '';
  if (!filtered.length) {
    const li = document.createElement('li');
    li.className = 'field-help';
    li.style.padding = '1rem 0';
    li.textContent = 'No matching posts.';
    el.postsList.appendChild(li);
    return;
  }

  for (const post of filtered) {
    const li = document.createElement('li');
    li.className = 'post-item';

    const dateSpan = document.createElement('span');
    dateSpan.className = 'post-item-date';
    dateSpan.textContent = post.pubDate || '—';

    const info = document.createElement('div');
    const titleP = document.createElement('p');
    titleP.className = 'post-item-title';
    titleP.textContent = post.title;
    if (post.draft) {
      const badge = document.createElement('span');
      badge.className = 'draft-badge';
      badge.textContent = 'Draft';
      titleP.appendChild(badge);
    }
    const slugDiv = document.createElement('div');
    slugDiv.className = 'post-item-slug';
    slugDiv.textContent = `/posts/${post.slug}/`;
    info.append(titleP, slugDiv);

    const openBtn = document.createElement('button');
    openBtn.type = 'button';
    openBtn.className = 'btn btn-secondary btn-sm';
    openBtn.textContent = post.slug === state.originalSlug ? 'Current' : 'Open';
    openBtn.addEventListener('click', async () => {
      if (state.dirty && !window.confirm('Discard unsaved changes and open this post?')) return;
      await loadPost(post.slug);
      el.postsDialog.close();
    });

    li.append(dateSpan, info, openBtn);
    el.postsList.appendChild(li);
  }
}

function renderMediaGrid(filter = '') {
  const q = filter.trim().toLowerCase();
  const filtered = state.allMedia.filter((m) => !q || m.name.toLowerCase().includes(q) || m.url.toLowerCase().includes(q));
  el.mediaGrid.innerHTML = '';

  if (!filtered.length) {
    const p = document.createElement('p');
    p.className = 'field-help';
    p.textContent = 'No images found.';
    el.mediaGrid.appendChild(p);
    return;
  }

  for (const item of filtered) {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'media-card';
    card.classList.toggle('is-selected', state.pendingImageUrl === item.url);

    const img = document.createElement('img');
    img.src = item.url;
    img.alt = item.name;
    img.loading = 'lazy';

    const label = document.createElement('span');
    label.textContent = item.name;
    label.title = item.url;

    card.append(img, label);
    card.addEventListener('click', () => {
      selectPendingImage(item.url, item.coverPath);
      renderMediaGrid(el.mediaSearch.value);
    });
    el.mediaGrid.appendChild(card);
  }
}

function selectPendingImage(url, coverPath = '') {
  state.pendingImageUrl = url.trim();
  state.pendingImageCover = coverPath;
  if (state.pendingImageUrl) {
    el.imgSelectedPreview.hidden = false;
    el.imgSelectedThumb.src = state.pendingImageUrl;
    el.imgSelectedUrl.textContent = state.pendingImageUrl;
    el.btnConfirmImage.disabled = false;
  } else {
    el.imgSelectedPreview.hidden = true;
    el.imgSelectedThumb.removeAttribute('src');
    el.imgSelectedUrl.textContent = '';
    el.btnConfirmImage.disabled = true;
  }
}

function resetToNewPost() {
  state.originalSlug = '';
  state.slugManuallyEdited = false;
  state.selectedTags.clear();
  state.cover = '';
  state.coverUrl = '';

  el.title.value = '';
  el.description.value = '';
  el.slug.value = '';
  el.pubDate.value = todayIso();
  el.updatedDate.value = '';
  el.canonicalURL.value = '';
  el.draft.checked = true;
  el.hideCover.checked = false;
  el.coverAlt.value = '';

  syncDraftLabel();
  syncSlugPreview();
  renderTags();
  renderCoverUi();

  editor.commands.setContent('', { contentType: 'markdown' });
  el.mdBodyTextarea.value = '';
  updateWordCount();
  updateMarkdownPreview();
  setDirty(false, 'New post');
  el.title.focus();
}

async function loadPost(slug) {
  const { post } = await api(`/api/posts/${encodeURIComponent(slug)}`);
  const fm = post.frontmatter;
  state.originalSlug = post.slug;
  state.slugManuallyEdited = true;
  state.selectedTags = new Set(fm.tags || []);
  state.cover = fm.cover || '';
  state.coverUrl = fm.coverUrl || '';

  // Ensure any post tags not in tags.json still show up
  for (const slugTag of state.selectedTags) {
    if (!state.allTags.some((t) => t.slug === slugTag)) {
      state.allTags.push({ slug: slugTag, name: slugTag });
    }
  }

  el.title.value = fm.title || '';
  el.description.value = fm.description || '';
  el.slug.value = post.slug;
  el.pubDate.value = fm.pubDate || todayIso();
  el.updatedDate.value = fm.updatedDate || '';
  el.canonicalURL.value = fm.canonicalURL || '';
  el.draft.checked = Boolean(fm.draft);
  el.hideCover.checked = Boolean(fm.hideCover);
  el.coverAlt.value = fm.coverAlt || '';

  syncDraftLabel();
  syncSlugPreview();
  renderTags();
  renderCoverUi();

  editor.commands.setContent(post.body || '', { contentType: 'markdown' });
  el.mdBodyTextarea.value = post.body || '';
  updateWordCount();
  updateMarkdownPreview();
  setDirty(false, `Loaded — ${post.slug}.md`);
  showToast(`Opened ${post.slug}.md`);
}

async function saveCurrentPost(overrideDraft) {
  if (typeof overrideDraft === 'boolean') {
    el.draft.checked = overrideDraft;
    syncDraftLabel();
  }

  const slug = slugify(el.slug.value || el.title.value);
  if (!el.slug.value && slug) {
    el.slug.value = slug;
    syncSlugPreview();
  }

  const frontmatter = collectFrontmatter(overrideDraft);
  if (!frontmatter.title) {
    el.title.focus();
    showToast('Add a title before saving.', true);
    return;
  }
  if (!frontmatter.description) {
    el.description.focus();
    showToast('Add a short description before saving.', true);
    return;
  }
  if (!slug) {
    el.slug.focus();
    showToast('Provide a valid URL slug.', true);
    return;
  }

  const body = getCurrentBodyMarkdown();
  el.btnSaveDraft.disabled = true;
  el.btnSavePublish.disabled = true;

  try {
    const { saved } = await api('/api/posts', {
      method: 'POST',
      body: JSON.stringify({
        slug,
        originalSlug: state.originalSlug,
        overwrite: Boolean(state.originalSlug && state.originalSlug === slug),
        frontmatter,
        body,
      }),
    });

    state.originalSlug = saved.slug;
    state.slugManuallyEdited = true;
    el.slug.value = saved.slug;
    if (saved.frontmatter.cover) state.cover = saved.frontmatter.cover;
    if (saved.frontmatter.coverUrl) state.coverUrl = saved.frontmatter.coverUrl;
    syncSlugPreview();
    renderCoverUi();
    await refreshPosts();
    setDirty(false, `Saved — ${saved.slug}.md`);
    updateMarkdownPreview();
    showToast(
      frontmatter.draft
        ? `Saved draft to ${saved.path}`
        : `Saved published post to ${saved.path}`,
    );
  } catch (err) {
    showToast(err.message || 'Save failed.', true);
  } finally {
    el.btnSaveDraft.disabled = false;
    el.btnSavePublish.disabled = false;
  }
}

function switchView(mode) {
  if (mode === state.viewMode) return;
  if (mode === 'markdown') {
    el.mdBodyTextarea.value = editor.getMarkdown().replace(/\n{3,}/g, '\n\n').trimEnd();
    state.viewMode = 'markdown';
    el.richPane.hidden = true;
    el.richToolbarBand.hidden = true;
    el.markdownPane.hidden = false;
    el.tabRich.classList.remove('is-active');
    el.tabRich.setAttribute('aria-selected', 'false');
    el.tabMarkdown.classList.add('is-active');
    el.tabMarkdown.setAttribute('aria-selected', 'true');
    updateMarkdownPreview();
  } else {
    editor.commands.setContent(el.mdBodyTextarea.value, { contentType: 'markdown' });
    state.viewMode = 'rich';
    el.markdownPane.hidden = true;
    el.richPane.hidden = false;
    el.richToolbarBand.hidden = false;
    el.tabMarkdown.classList.remove('is-active');
    el.tabMarkdown.setAttribute('aria-selected', 'false');
    el.tabRich.classList.add('is-active');
    el.tabRich.setAttribute('aria-selected', 'true');
    updateToolbarState();
  }
  updateWordCount();
}

function updateToolbarState() {
  const buttons = document.querySelectorAll('.tb-btn[data-cmd]');
  const checks = {
    heading2: () => editor.isActive('heading', { level: 2 }),
    heading3: () => editor.isActive('heading', { level: 3 }),
    heading4: () => editor.isActive('heading', { level: 4 }),
    bold: () => editor.isActive('bold'),
    italic: () => editor.isActive('italic'),
    strike: () => editor.isActive('strike'),
    code: () => editor.isActive('code'),
    bulletList: () => editor.isActive('bulletList'),
    orderedList: () => editor.isActive('orderedList'),
    blockquote: () => editor.isActive('blockquote'),
    codeBlock: () => editor.isActive('codeBlock'),
  };
  buttons.forEach((btn) => {
    const cmd = btn.dataset.cmd;
    const active = checks[cmd] ? checks[cmd]() : false;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', String(active));
  });
  const linkActive = editor.isActive('link');
  el.btnInsertLink.classList.toggle('is-active', linkActive);
}

// Toolbar actions
document.querySelectorAll('.tb-btn[data-cmd]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const cmd = btn.dataset.cmd;
    const chain = editor.chain().focus();
    switch (cmd) {
      case 'heading2': chain.toggleHeading({ level: 2 }).run(); break;
      case 'heading3': chain.toggleHeading({ level: 3 }).run(); break;
      case 'heading4': chain.toggleHeading({ level: 4 }).run(); break;
      case 'bold': chain.toggleBold().run(); break;
      case 'italic': chain.toggleItalic().run(); break;
      case 'strike': chain.toggleStrike().run(); break;
      case 'code': chain.toggleCode().run(); break;
      case 'bulletList': chain.toggleBulletList().run(); break;
      case 'orderedList': chain.toggleOrderedList().run(); break;
      case 'blockquote': chain.toggleBlockquote().run(); break;
      case 'codeBlock': chain.toggleCodeBlock().run(); break;
      case 'horizontalRule': chain.setHorizontalRule().run(); break;
      case 'undo': chain.undo().run(); break;
      case 'redo': chain.redo().run(); break;
    }
    updateToolbarState();
  });
});

// Link Modal
function openLinkDialog() {
  const { from, to } = editor.state.selection;
  const selectedText = editor.state.doc.textBetween(from, to, ' ');
  const currentHref = editor.getAttributes('link').href || '';

  el.linkText.value = selectedText;
  el.linkUrl.value = currentHref;
  el.linkInternalSelect.value = '';
  el.btnRemoveLink.hidden = !currentHref;
  el.linkDialog.showModal();
  el.linkUrl.focus();
}

el.btnInsertLink.addEventListener('click', openLinkDialog);

el.linkInternalSelect.addEventListener('change', () => {
  const val = el.linkInternalSelect.value;
  if (!val) return;
  el.linkUrl.value = val;
  if (!el.linkText.value.trim()) {
    const opt = el.linkInternalSelect.selectedOptions[0];
    if (opt?.dataset.title) el.linkText.value = opt.dataset.title;
  }
});

el.btnRemoveLink.addEventListener('click', () => {
  editor.chain().focus().extendMarkRange('link').unsetLink().run();
  el.linkDialog.close();
  markDirty();
});

el.linkForm.addEventListener('submit', (e) => {
  e.preventDefault();
  let href = el.linkUrl.value.trim();
  if (!href) return;
  if (!/^(https?:\/\/|mailto:|\/|#)/i.test(href)) {
    href = `https://${href}`;
  }
  const text = el.linkText.value.trim();
  const { from, to } = editor.state.selection;
  const hasSelection = to > from;

  if (editor.isActive('link') && !text) {
    editor.chain().focus().extendMarkRange('link').setLink({ href }).run();
  } else if (hasSelection && (!text || text === editor.state.doc.textBetween(from, to, ' '))) {
    editor.chain().focus().setLink({ href }).run();
  } else {
    const label = text || href;
    editor
      .chain()
      .focus()
      .insertContent({
        type: 'text',
        text: label,
        marks: [{ type: 'link', attrs: { href } }],
      })
      .run();
  }
  el.linkDialog.close();
  markDirty();
});

// Image Modal (inline + cover picker)
function setImageModalTab(tab) {
  document.querySelectorAll('[data-img-tab]').forEach((b) => {
    b.classList.toggle('is-active', b.dataset.imgTab === tab);
  });
  el.imgPanelUpload.hidden = tab !== 'upload';
  el.imgPanelLibrary.hidden = tab !== 'library';
  el.imgPanelUrl.hidden = tab !== 'url';
}

function openImageDialog(mode = 'inline', initialTab = 'upload') {
  state.imageModalMode = mode;
  selectPendingImage('', '');
  el.modalUploadStatus.textContent = '';
  el.imgUrlInput.value = '';
  el.imgAltInput.value = mode === 'cover' ? el.coverAlt.value : '';
  el.mediaSearch.value = '';

  const isCover = mode === 'cover';
  el.imageDialogTitle.textContent = isCover ? 'Choose cover image' : 'Insert inline image';
  el.btnConfirmImage.textContent = isCover ? 'Set cover image' : 'Insert image';
  el.imgTabUrlBtn.hidden = isCover; // Astro cover image() requires a local file in _assets/
  setImageModalTab(initialTab);
  renderMediaGrid('');
  el.imageDialog.showModal();
}

document.querySelectorAll('[data-img-tab]').forEach((btn) => {
  btn.addEventListener('click', () => setImageModalTab(btn.dataset.imgTab));
});

el.btnInsertImage.addEventListener('click', () => openImageDialog('inline', 'upload'));
el.btnPickCover.addEventListener('click', () => openImageDialog('cover', 'library'));
el.btnPickCover2.addEventListener('click', () => openImageDialog('cover', 'library'));

el.mediaSearch.addEventListener('input', () => renderMediaGrid(el.mediaSearch.value));

el.imgUrlInput.addEventListener('input', () => {
  selectPendingImage(el.imgUrlInput.value, '');
});

async function handleModalUpload(file) {
  if (!file) return;
  el.modalUploadStatus.textContent = `Uploading ${file.name}…`;
  try {
    const kind = state.imageModalMode === 'cover' ? 'cover' : 'inline';
    const uploaded = await uploadImageFile(file, kind);
    el.modalUploadStatus.textContent = `Uploaded to ${uploaded.url}`;
    selectPendingImage(uploaded.url, uploaded.cover || '');
    if (!el.imgAltInput.value.trim()) {
      const niceAlt = file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim();
      el.imgAltInput.value = niceAlt;
    }
  } catch (err) {
    el.modalUploadStatus.textContent = err.message || 'Upload failed.';
    showToast(err.message || 'Upload failed.', true);
  }
}

el.modalFileInput.addEventListener('change', () => {
  const file = el.modalFileInput.files?.[0];
  el.modalFileInput.value = '';
  handleModalUpload(file);
});

el.modalUploadDrop.addEventListener('dragover', (e) => {
  e.preventDefault();
  el.modalUploadDrop.classList.add('is-dragover');
});
el.modalUploadDrop.addEventListener('dragleave', () => {
  el.modalUploadDrop.classList.remove('is-dragover');
});
el.modalUploadDrop.addEventListener('drop', (e) => {
  e.preventDefault();
  el.modalUploadDrop.classList.remove('is-dragover');
  const file = e.dataTransfer?.files?.[0];
  if (file) handleModalUpload(file);
});

el.btnConfirmImage.addEventListener('click', async () => {
  const url = state.pendingImageUrl;
  if (!url) return;
  const alt = el.imgAltInput.value.trim();

  if (state.imageModalMode === 'cover') {
    try {
      const { cover } = await api('/api/cover/use-existing', {
        method: 'POST',
        body: JSON.stringify({ url }),
      });
      state.cover = cover.cover;
      state.coverUrl = cover.coverUrl;
      if (alt) el.coverAlt.value = alt;
      renderCoverUi();
      markDirty();
      el.imageDialog.close();
      showToast('Cover image updated.');
    } catch (err) {
      showToast(err.message || 'Could not set cover image.', true);
    }
  } else {
    editor.chain().focus().setImage({ src: url, alt }).run();
    el.imageDialog.close();
    markDirty();
    showToast('Inserted inline image.');
  }
});

// Direct Cover Image Upload & Drag-and-Drop
async function handleCoverFile(file) {
  if (!file) return;
  try {
    const uploaded = await uploadImageFile(file, 'cover');
    state.cover = uploaded.cover;
    state.coverUrl = uploaded.coverUrl;
    if (!el.coverAlt.value.trim()) {
      el.coverAlt.value = file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim();
    }
    renderCoverUi();
    markDirty();
    showToast(`Cover uploaded (${uploaded.name})`);
  } catch (err) {
    showToast(err.message || 'Cover upload failed.', true);
  }
}

el.coverFileInput.addEventListener('change', () => {
  const f = el.coverFileInput.files?.[0];
  el.coverFileInput.value = '';
  handleCoverFile(f);
});

el.coverReplaceInput.addEventListener('change', () => {
  const f = el.coverReplaceInput.files?.[0];
  el.coverReplaceInput.value = '';
  handleCoverFile(f);
});

el.coverDropzone.addEventListener('dragover', (e) => {
  e.preventDefault();
  el.coverDropzone.classList.add('is-dragover');
});
el.coverDropzone.addEventListener('dragleave', () => {
  el.coverDropzone.classList.remove('is-dragover');
});
el.coverDropzone.addEventListener('drop', (e) => {
  e.preventDefault();
  el.coverDropzone.classList.remove('is-dragover');
  const file = e.dataTransfer?.files?.[0];
  if (file) handleCoverFile(file);
});

el.btnClearCover.addEventListener('click', () => {
  state.cover = '';
  state.coverUrl = '';
  el.coverAlt.value = '';
  renderCoverUi();
  markDirty();
});

// Drag-and-drop & paste images directly into the rich-text editor
el.editorSurface.addEventListener('dragover', (e) => {
  if (e.dataTransfer?.types?.includes('Files')) {
    e.preventDefault();
    el.editorSurface.classList.add('is-dragover');
  }
});
el.editorSurface.addEventListener('dragleave', () => {
  el.editorSurface.classList.remove('is-dragover');
});
el.editorSurface.addEventListener('drop', async (e) => {
  const files = [...(e.dataTransfer?.files || [])].filter((f) => f.type.startsWith('image/'));
  if (!files.length) return;
  e.preventDefault();
  el.editorSurface.classList.remove('is-dragover');
  for (const file of files) {
    try {
      const uploaded = await uploadImageFile(file, 'inline');
      const alt = file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim();
      editor.chain().focus().setImage({ src: uploaded.url, alt }).run();
      markDirty();
      showToast(`Uploaded & inserted ${uploaded.name}`);
    } catch (err) {
      showToast(err.message || 'Image upload failed.', true);
    }
  }
});

el.editorSurface.addEventListener('paste', async (e) => {
  const items = [...(e.clipboardData?.items || [])];
  const imageItem = items.find((item) => item.type.startsWith('image/'));
  if (!imageItem) return;
  const file = imageItem.getAsFile();
  if (!file) return;
  e.preventDefault();
  try {
    const uploaded = await uploadImageFile(file, 'inline');
    editor.chain().focus().setImage({ src: uploaded.url, alt: '' }).run();
    markDirty();
    showToast(`Pasted image saved to ${uploaded.url}`);
  } catch (err) {
    showToast(err.message || 'Image paste failed.', true);
  }
});

// Frontmatter inputs
el.title.addEventListener('input', () => {
  if (!state.slugManuallyEdited) {
    el.slug.value = slugify(el.title.value);
    syncSlugPreview();
  }
  markDirty();
});

el.slug.addEventListener('input', () => {
  state.slugManuallyEdited = el.slug.value.trim().length > 0;
  syncSlugPreview();
  markDirty();
});

[el.description, el.pubDate, el.updatedDate, el.canonicalURL, el.coverAlt].forEach((input) => {
  input.addEventListener('input', () => {
    if (input === el.coverAlt) renderCoverUi();
    markDirty();
  });
});

el.draft.addEventListener('change', () => {
  syncDraftLabel();
  markDirty();
});

el.hideCover.addEventListener('change', () => markDirty());

el.mdBodyTextarea.addEventListener('input', () => {
  markDirty();
  updateWordCount();
});

// Add new tag
async function handleAddTag() {
  const name = el.newTagInput.value.trim();
  if (!name) return;
  try {
    const { tag, tags } = await api('/api/tags', {
      method: 'POST',
      body: JSON.stringify({ name }),
    });
    state.allTags = tags;
    state.selectedTags.add(tag.slug);
    el.newTagInput.value = '';
    renderTags();
    markDirty();
    showToast(`Added tag "${tag.name}" to src/data/tags.json`);
  } catch (err) {
    showToast(err.message || 'Could not add tag.', true);
  }
}

el.btnAddTag.addEventListener('click', handleAddTag);
el.newTagInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    handleAddTag();
  }
});

// Top bar actions
el.tabRich.addEventListener('click', () => switchView('rich'));
el.tabMarkdown.addEventListener('click', () => switchView('markdown'));
el.btnSaveDraft.addEventListener('click', () => saveCurrentPost(true));
el.btnSavePublish.addEventListener('click', () => saveCurrentPost(false));
el.btnNewPost.addEventListener('click', () => {
  if (state.dirty && !window.confirm('Start a new post and discard unsaved changes?')) return;
  resetToNewPost();
});

el.btnOpenPosts.addEventListener('click', async () => {
  await refreshPosts();
  el.postsSearch.value = '';
  renderPostsList('');
  el.postsDialog.showModal();
  el.postsSearch.focus();
});

el.postsSearch.addEventListener('input', () => renderPostsList(el.postsSearch.value));

el.btnCopyMd.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(buildFullMarkdownPreview());
    showToast('Copied full Markdown file to clipboard.');
  } catch {
    showToast('Clipboard copy failed.', true);
  }
});

// Close buttons for dialogs
document.querySelectorAll('[data-close-dialog]').forEach((btn) => {
  btn.addEventListener('click', () => {
    btn.closest('dialog')?.close();
  });
});

// Keyboard shortcuts
window.addEventListener('keydown', (e) => {
  const mod = e.metaKey || e.ctrlKey;
  if (mod && e.key.toLowerCase() === 's') {
    e.preventDefault();
    saveCurrentPost();
  } else if (mod && e.key.toLowerCase() === 'k' && state.viewMode === 'rich') {
    e.preventDefault();
    openLinkDialog();
  }
});

window.addEventListener('beforeunload', (e) => {
  if (state.dirty) {
    e.preventDefault();
    e.returnValue = '';
  }
});

// Initial data load
async function refreshPosts() {
  const { posts } = await api('/api/posts');
  state.allPosts = posts;
  el.postCount.textContent = `(${posts.length})`;
  populateInternalLinkSelect();
}

async function refreshMedia() {
  const { media } = await api('/api/media');
  state.allMedia = media;
}

async function init() {
  try {
    const [{ tags }, , ] = await Promise.all([
      api('/api/tags'),
      refreshPosts(),
      refreshMedia(),
    ]);
    state.allTags = tags;
    resetToNewPost();
  } catch (err) {
    showToast(err.message || 'Failed to initialize studio.', true);
  }
}

init();
