import { marked } from 'marked';
// Inline/small Markdown used in YAML fields (FAQ answers etc.)
export const md = (s = '') => marked.parse(s, { async: false }) as string;
export const mdInline = (s = '') => marked.parseInline(s, { async: false }) as string;
