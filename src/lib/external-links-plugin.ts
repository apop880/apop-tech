import type { HastPluginDefinition } from 'satteri';

export interface ExternalLinksPluginOptions {
  siteOrigin: string;
}

function normalizeHostname(hostname: string): string {
  return hostname.toLowerCase().replace(/^www\./, '');
}

function isExternalHref(href: string, siteHostname: string): boolean {
  const trimmed = href.trim();
  if (!trimmed) return false;

  let candidate: string;
  if (trimmed.startsWith('//')) {
    candidate = `https:${trimmed}`;
  } else if (/^https?:\/\//i.test(trimmed)) {
    candidate = trimmed;
  } else {
    return false;
  }

  try {
    const url = new URL(candidate);
    return normalizeHostname(url.hostname) !== siteHostname;
  } catch {
    return false;
  }
}

function mergeRel(existing: unknown, required: string[]): string {
  const tokens: string[] = [];
  if (Array.isArray(existing)) {
    for (const item of existing) {
      if (typeof item === 'string') {
        tokens.push(...item.split(/\s+/).filter(Boolean));
      }
    }
  } else if (typeof existing === 'string') {
    tokens.push(...existing.split(/\s+/).filter(Boolean));
  }

  const seen = new Set(tokens.map((token) => token.toLowerCase()));
  for (const req of required) {
    if (!seen.has(req)) {
      tokens.push(req);
      seen.add(req);
    }
  }
  return tokens.join(' ');
}

function rewriteRawAnchors(html: string, siteHostname: string): string {
  if (!/<a\b/i.test(html)) return html;

  return html.replace(/<a\b([^>]*)>/gi, (fullMatch, attrs: string) => {
    const hrefMatch = attrs.match(/\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);
    const href = hrefMatch?.[1] ?? hrefMatch?.[2] ?? hrefMatch?.[3];
    if (!href || !isExternalHref(href, siteHostname)) return fullMatch;

    let nextAttrs = attrs;
    if (/\btarget\s*=/i.test(nextAttrs)) {
      nextAttrs = nextAttrs.replace(/\btarget\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/i, 'target="_blank"');
    } else {
      nextAttrs += ' target="_blank"';
    }

    const relMatch = nextAttrs.match(/\brel\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);
    if (relMatch) {
      const existingRel = relMatch[1] ?? relMatch[2] ?? relMatch[3] ?? '';
      const merged = mergeRel(existingRel, ['noopener', 'noreferrer']);
      nextAttrs = nextAttrs.replace(/\brel\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/i, `rel="${merged}"`);
    } else {
      nextAttrs += ' rel="noopener noreferrer"';
    }

    return `<a${nextAttrs}>`;
  });
}

export function externalLinksPlugin(options: ExternalLinksPluginOptions): HastPluginDefinition {
  const siteHostname = normalizeHostname(new URL(options.siteOrigin).hostname);

  return {
    name: 'external-links',
    element: {
      filter: ['a'],
      visit(node, ctx) {
        const href = typeof node.properties?.href === 'string' ? node.properties.href : undefined;
        if (!href || !isExternalHref(href, siteHostname)) return;

        ctx.setProperty(node, 'target', '_blank');
        ctx.setProperty(node, 'rel', mergeRel(node.properties?.rel, ['noopener', 'noreferrer']));
      },
    },
    raw(node, ctx) {
      const updated = rewriteRawAnchors(node.value, siteHostname);
      if (updated !== node.value) {
        ctx.setField(node, 'value', updated);
      }
    },
  };
}
