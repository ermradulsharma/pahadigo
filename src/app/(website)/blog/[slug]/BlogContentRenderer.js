import React from 'react';
import { Info, Lightbulb, AlertTriangle, ChevronRight } from 'lucide-react';

/**
 * Helper to slugify a heading title for anchor links
 */
export function slugifyHeading(text) {
    return text
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)+/g, '');
}

/**
 * Extract H2 and H3 headings for Table of Contents
 */
export function extractHeadings(markdown) {
    if (!markdown) return [];
    const headings = [];
    const lines = markdown.split('\n');

    for (const line of lines) {
        const trimmed = line.trim();
        if (trimmed.startsWith('## ')) {
            const title = trimmed.replace(/^##\s+/, '').trim();
            headings.push({ id: slugifyHeading(title), title, level: 2 });
        } else if (trimmed.startsWith('### ')) {
            const title = trimmed.replace(/^###\s+/, '').trim();
            headings.push({ id: slugifyHeading(title), title, level: 3 });
        }
    }
    return headings;
}

function escapeHtml(text) {
    return String(text)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function sanitizeMarkdownUrl(rawUrl) {
    if (typeof rawUrl !== 'string') return '#';
    const trimmed = rawUrl.trim();
    if (trimmed.startsWith('/') || trimmed.startsWith('#')) return trimmed;
    try {
        const parsed = new URL(trimmed);
        if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
            return trimmed;
        }
    } catch {
        return '#';
    }
    return '#';
}

/**
 * Helper to parse inline markdown (bold, emphasis, code, links)
 */
function parseInlineMarkdown(text) {
    if (!text) return '';

    let formatted = escapeHtml(text);

    formatted = formatted.replace(/\*\*(.*?)\*\*/g, '<strong class="font-semibold text-gray-900">$1</strong>');
    formatted = formatted.replace(/(?<!\*)\*(?!\*)(.*?)(?<!\*)\*(?!\*)/g, '<span class="font-medium text-gray-900">$1</span>');
    formatted = formatted.replace(/`([^`]+)`/g, '<code class="px-1.5 py-0.5 rounded bg-gray-100 text-primary-700 font-mono text-xs border border-gray-200/80">$1</code>');
    formatted = formatted.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, label, url) => {
        const safeHref = escapeHtml(sanitizeMarkdownUrl(url));
        return `<a href="${safeHref}" class="text-primary-700 font-medium hover:text-primary-800 underline decoration-primary-300 hover:decoration-primary-600 transition-colors" target="_blank" rel="noopener noreferrer">${label}</a>`;
    });

    return formatted;
}

/**
 * Main Markdown to JSX Content Renderer
 */
export default function BlogContentRenderer({ content }) {
    if (!content) return null;

    const lines = content.split('\n');
    const elements = [];
    let inTable = false;
    let tableRows = [];
    let inList = false;
    let listItems = [];
    let listType = 'ul';
    let inCallout = false;
    let calloutType = 'note';
    let calloutLines = [];

    const flushTable = (key) => {
        if (!inTable || tableRows.length === 0) return null;
        inTable = false;
        const currentRows = [...tableRows];
        tableRows = [];

        const headerRow = currentRows[0];
        const bodyRows = currentRows.slice(2);

        return (
            <div key={`table-${key}`} className="my-8 overflow-x-auto rounded-xl border border-gray-200 bg-white">
                <table className="w-full text-left text-sm border-collapse tabular-nums">
                    <thead className="bg-gray-50 border-b border-gray-200 text-xs font-semibold text-gray-900 font-display">
                        <tr>
                            {headerRow.map((cell, cIdx) => (
                                <th key={cIdx} className="px-4 py-3" dangerouslySetInnerHTML={{ __html: parseInlineMarkdown(cell) }} />
                            ))}
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 text-gray-700">
                        {bodyRows.map((row, rIdx) => (
                            <tr key={rIdx} className={rIdx % 2 === 0 ? 'bg-white' : 'bg-gray-50/60'}>
                                {row.map((cell, cIdx) => (
                                    <td key={cIdx} className="px-4 py-3 leading-relaxed" dangerouslySetInnerHTML={{ __html: parseInlineMarkdown(cell) }} />
                                ))}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        );
    };

    const flushList = (key) => {
        if (!inList || listItems.length === 0) return null;
        inList = false;
        const currentItems = [...listItems];
        listItems = [];

        if (listType === 'ol') {
            return (
                <ol key={`ol-${key}`} className="my-6 space-y-3 pl-0 list-none">
                    {currentItems.map((item, iIdx) => (
                        <li key={iIdx} className="flex items-start gap-3 text-base text-gray-700 leading-relaxed">
                            <span className="flex-shrink-0 w-6 h-6 rounded-md bg-primary-50 text-primary-700 font-medium text-xs flex items-center justify-center mt-0.5 font-mono tabular-nums border border-primary-200/70">
                                {iIdx + 1}
                            </span>
                            <span className="flex-1" dangerouslySetInnerHTML={{ __html: parseInlineMarkdown(item) }} />
                        </li>
                    ))}
                </ol>
            );
        }

        return (
            <ul key={`ul-${key}`} className="my-6 space-y-2.5 pl-0 list-none">
                {currentItems.map((item, iIdx) => (
                    <li key={iIdx} className="flex items-start gap-3 text-base text-gray-700 leading-relaxed">
                        <span className="w-1.5 h-1.5 rounded-full bg-primary-600 mt-2.5 shrink-0" aria-hidden="true" />
                        <span className="flex-1" dangerouslySetInnerHTML={{ __html: parseInlineMarkdown(item) }} />
                    </li>
                ))}
            </ul>
        );
    };

    const flushCallout = (key) => {
        if (!inCallout || calloutLines.length === 0) return null;
        inCallout = false;
        const text = calloutLines.join(' ');
        calloutLines = [];

        const calloutStyles = {
            note: {
                bg: 'bg-gray-50 border-primary-600 text-gray-800',
                icon: <Info className="w-4 h-4 text-primary-600 shrink-0 mt-0.5" strokeWidth={1.5} />,
                label: 'Field advisory'
            },
            tip: {
                bg: 'bg-primary-50/60 border-primary-600 text-gray-800',
                icon: <Lightbulb className="w-4 h-4 text-primary-700 shrink-0 mt-0.5" strokeWidth={1.5} />,
                label: 'Trekker tip'
            },
            warning: {
                bg: 'bg-amber-50/70 border-amber-600 text-amber-950',
                icon: <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" strokeWidth={1.5} />,
                label: 'Safety warning'
            }
        };

        const currentStyle = calloutStyles[calloutType] || calloutStyles.note;

        return (
            <div key={`callout-${key}`} className={`my-6 p-4 sm:p-5 rounded-xl border border-gray-200/80 border-l-4 flex items-start gap-3 ${currentStyle.bg}`}>
                {currentStyle.icon}
                <div className="flex-1">
                    <span className="block text-xs font-semibold mb-1 font-display text-gray-900">
                        {currentStyle.label}
                    </span>
                    <p className="text-sm leading-relaxed" dangerouslySetInnerHTML={{ __html: parseInlineMarkdown(text) }} />
                </div>
            </div>
        );
    };

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        const trimmed = line.trim();

        if (trimmed.startsWith('|') && trimmed.endsWith('|')) {
            if (inList) elements.push(flushList(i));
            if (inCallout) elements.push(flushCallout(i));
            inTable = true;
            const cells = trimmed
                .slice(1, -1)
                .split('|')
                .map((c) => c.trim());
            tableRows.push(cells);
            continue;
        } else if (inTable) {
            elements.push(flushTable(i));
        }

        if (trimmed.startsWith('> [!NOTE]')) {
            if (inList) elements.push(flushList(i));
            if (inTable) elements.push(flushTable(i));
            inCallout = true;
            calloutType = 'note';
            continue;
        } else if (trimmed.startsWith('> [!TIP]')) {
            if (inList) elements.push(flushList(i));
            if (inTable) elements.push(flushTable(i));
            inCallout = true;
            calloutType = 'tip';
            continue;
        } else if (trimmed.startsWith('> [!WARNING]')) {
            if (inList) elements.push(flushList(i));
            if (inTable) elements.push(flushTable(i));
            inCallout = true;
            calloutType = 'warning';
            continue;
        } else if (inCallout && trimmed.startsWith('>')) {
            calloutLines.push(trimmed.replace(/^>\s*/, ''));
            continue;
        } else if (inCallout) {
            elements.push(flushCallout(i));
        }

        if (trimmed.startsWith('>') ) {
            if (inList) elements.push(flushList(i));
            if (inTable) elements.push(flushTable(i));
            const quoteText = trimmed.replace(/^>\s*/, '');
            elements.push(
                <blockquote key={`quote-${i}`} className="my-6 pl-5 py-2 border-l-2 border-primary-600 bg-gray-50 rounded-r-xl text-gray-700 text-base leading-relaxed">
                    <p dangerouslySetInnerHTML={{ __html: parseInlineMarkdown(quoteText) }} />
                </blockquote>
            );
            continue;
        }

        if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
            if (inTable) elements.push(flushTable(i));
            if (!inList || listType !== 'ul') {
                if (inList) elements.push(flushList(i));
                inList = true;
                listType = 'ul';
            }
            listItems.push(trimmed.slice(2));
            continue;
        }

        if (/^\d+\.\s+/.test(trimmed)) {
            if (inTable) elements.push(flushTable(i));
            if (!inList || listType !== 'ol') {
                if (inList) elements.push(flushList(i));
                inList = true;
                listType = 'ol';
            }
            listItems.push(trimmed.replace(/^\d+\.\s+/, ''));
            continue;
        }

        if (inList) {
            elements.push(flushList(i));
        }

        if (trimmed === '---' || trimmed === '***') {
            elements.push(<hr key={`hr-${i}`} className="my-8 border-t border-gray-200" />);
            continue;
        }

        if (trimmed.startsWith('# ')) {
            const headingText = trimmed.replace(/^#\s+/, '').trim();
            elements.push(
                <h1 key={`h1-${i}`} className="text-3xl sm:text-4xl font-semibold text-gray-900 font-display tracking-tight mt-8 mb-5">
                    {headingText}
                </h1>
            );
            continue;
        }

        if (trimmed.startsWith('## ')) {
            const headingText = trimmed.replace(/^##\s+/, '').trim();
            const id = slugifyHeading(headingText);
            elements.push(
                <h2
                    key={`h2-${i}`}
                    id={id}
                    className="text-2xl sm:text-3xl font-semibold text-gray-900 font-display tracking-tight mt-10 mb-4 pb-3 border-b border-gray-100 flex items-center justify-between group"
                >
                    <span className="flex items-center gap-3">
                        <span className="w-1 h-6 rounded-full bg-primary-600 shrink-0" aria-hidden="true" />
                        <span>{headingText}</span>
                    </span>
                    <a href={`#${id}`} className="text-gray-300 hover:text-primary-600 text-sm opacity-0 group-hover:opacity-100 transition-opacity duration-150 font-mono" aria-label={`Link to ${headingText}`}>
                        #
                    </a>
                </h2>
            );
            continue;
        }

        if (trimmed.startsWith('### ')) {
            const headingText = trimmed.replace(/^###\s+/, '').trim();
            const id = slugifyHeading(headingText);
            elements.push(
                <h3
                    key={`h3-${i}`}
                    id={id}
                    className="text-xl font-semibold text-gray-900 font-display tracking-tight mt-8 mb-3 flex items-center gap-2"
                >
                    <ChevronRight className="w-4 h-4 text-primary-600 shrink-0" strokeWidth={1.5} />
                    <span>{headingText}</span>
                </h3>
            );
            continue;
        }

        if (trimmed.length > 0) {
            elements.push(
                <p
                    key={`p-${i}`}
                    className="text-base text-gray-700 leading-relaxed my-4 font-normal selection:bg-primary-100"
                    dangerouslySetInnerHTML={{ __html: parseInlineMarkdown(trimmed) }}
                />
            );
        }
    }

    if (inList) elements.push(flushList('eof'));
    if (inTable) elements.push(flushTable('eof'));
    if (inCallout) elements.push(flushCallout('eof'));

    return <div className="space-y-1">{elements}</div>;
}
