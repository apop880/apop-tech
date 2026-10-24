import { marked } from 'marked';

export async function markdownToHtml(source: string | null | undefined): Promise<string> {
  if (!source) return '';
  return await marked.parse(source, { gfm: true, breaks: false });
}
