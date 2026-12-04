import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, BookOpen, Calendar, Clock, Compass } from 'lucide-react';
import dbConnect from '@/core/Config/db.js';
import { getBlogsBy } from '@/core/Helpers/queryHelpers.js';
import createMetadata from '@/core/Helpers/metadata.js';

export const metadata = createMetadata({
    title: 'Himalayan Travel Guides, Stories & Field Reports | Tripdhara',
    description: 'Practical guides, high-altitude acclimatization tips, village homestay etiquette, and trekking insights by verified Himalayan locals and expedition leaders.',
    path: '/blog',
    keywords: [
        'Himalayan Travel Blog',
        'Trekking Guides India',
        'Chopta Tungnath Trek Guide',
        'Spiti Valley Road Trip Advice',
        'Kedarnath Travel Tips',
        'Jibhi Homestays'
    ]
});

function getReadTimeMinutes(content = '') {
    const words = String(content).trim().split(/\s+/).filter(Boolean).length;
    return Math.max(2, Math.ceil(words / 200));
}

function formatBlogDate(dateValue, monthFormat = 'short') {
    if (!dateValue) return '';
    return new Date(dateValue).toLocaleDateString('en-IN', {
        day: 'numeric',
        month: monthFormat,
        year: 'numeric'
    });
}

export default async function BlogIndexPage({ searchParams }) {
    const resolvedSearchParams = (await searchParams) || {};
    const activeTag = typeof resolvedSearchParams.tag === 'string' ? resolvedSearchParams.tag.trim() : '';

    let allBlogs = [];
    try {
        await dbConnect();
        const rawBlogs = await getBlogsBy(
            { status: 'published' },
            'title slug excerpt coverImage tags publishedAt createdAt content',
            null,
            { publishedAt: -1, createdAt: -1 }
        );
        allBlogs = JSON.parse(JSON.stringify(rawBlogs || []));
    } catch {
        allBlogs = [];
    }

    const availableTags = [
        ...new Set(
            allBlogs
                .flatMap((b) => (Array.isArray(b.tags) ? b.tags : []))
                .map((t) => String(t).trim())
                .filter(Boolean)
        )
    ].slice(0, 8);

    const blogs = activeTag
        ? allBlogs.filter((b) =>
              Array.isArray(b.tags) && b.tags.some((t) => String(t).trim().toLowerCase() === activeTag.toLowerCase())
          )
        : allBlogs;

    const siteUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://tripdhara.in';

    const blogListJsonLd = {
        '@context': 'https://schema.org',
        '@type': 'Blog',
        name: 'Tripdhara Himalayan Travel Field Guides',
        description: 'Authentic mountain travel dispatches, trekking field guides, and local cultural insights.',
        url: `${siteUrl}/blog`,
        blogPost: allBlogs.map((b) => ({
            '@type': 'BlogPosting',
            headline: b.title,
            description: b.excerpt,
            url: `${siteUrl}/blog/${b.slug}`,
            datePublished: b.publishedAt || b.createdAt
        }))
    };

    const featuredBlog = blogs[0] || null;
    const regularBlogs = blogs.slice(1);

    return (
        <div className="bg-gray-50 min-h-screen font-sans selection:bg-primary-600 selection:text-white pb-20">
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(blogListJsonLd) }}
            />

            {/* Mountain Hero matching Tripdhara subpage transition into gray-50 */}
            <header className="relative bg-gray-950 pt-36 sm:pt-40 pb-20 sm:pb-24 overflow-hidden text-white">
                <Image
                    src="/img/background.png"
                    alt="Himalayan mountain ridges at dawn"
                    fill
                    priority
                    loading="eager"
                    sizes="100vw"
                    className="object-cover opacity-30"
                />
                <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-gray-950/55 to-gray-50" />

                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
                    <div className="max-w-3xl">
                        <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/20 text-white text-xs font-medium mb-5">
                            <BookOpen className="w-3.5 h-3.5 text-primary-300" strokeWidth={1.5} />
                            <span>Mountain Field Guides</span>
                        </span>

                        <h1 className="text-4xl sm:text-5xl lg:text-6xl font-semibold text-white tracking-tight font-display leading-[1.08] mb-4">
                            Himalayan dispatches &amp; field guides
                        </h1>

                        <p className="text-gray-200 text-base sm:text-lg max-w-2xl font-normal leading-relaxed">
                            Practical route advisories, acclimatization notes, and village stay guides written with Pahadi hosts and trek leaders across Himachal and Uttarakhand.
                        </p>
                    </div>
                </div>
            </header>

            {/* Topic filter bar matching Tripdhara subpage -mt-10 card pattern */}
            {availableTags.length > 0 && (
                <section aria-label="Filter guides by topic" className="relative -mt-10 z-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="bg-white p-4 sm:p-5 rounded-2xl border border-gray-200/80 shadow-sm flex flex-wrap items-center justify-between gap-4">
                        <div className="flex flex-wrap items-center gap-2">
                            <Link
                                href="/blog"
                                className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600 ${
                                    !activeTag
                                        ? 'bg-primary-600 text-white'
                                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200/80 hover:text-gray-900'
                                }`}
                            >
                                All dispatches
                            </Link>
                            {availableTags.map((tag) => {
                                const isActive = activeTag.toLowerCase() === tag.toLowerCase();
                                return (
                                    <Link
                                        key={tag}
                                        href={`/blog?tag=${encodeURIComponent(tag)}`}
                                        className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600 ${
                                            isActive
                                                ? 'bg-primary-600 text-white'
                                                : 'bg-gray-100 text-gray-700 hover:bg-primary-50 hover:text-primary-700'
                                        }`}
                                    >
                                        {tag}
                                    </Link>
                                );
                            })}
                        </div>

                        <span className="text-xs text-gray-500 font-mono tabular-nums">
                            {blogs.length} {blogs.length === 1 ? 'guide' : 'guides'}
                        </span>
                    </div>
                </section>
            )}

            {/* Main Content */}
            <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 sm:pt-12">
                {blogs.length > 0 ? (
                    <div className="space-y-12">

                        {/* Lead Featured Dispatch */}
                        {featuredBlog && (
                            <section aria-label="Featured dispatch">
                                <Link
                                    href={`/blog/${featuredBlog.slug}`}
                                    className="group block rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
                                >
                                    <article className="grid grid-cols-1 lg:grid-cols-12 bg-white rounded-2xl overflow-hidden border border-gray-200/80 shadow-sm hover:border-gray-300 hover:shadow-md transition-[border-color,box-shadow] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]">
                                        <div className="lg:col-span-7 relative aspect-[16/10] lg:aspect-auto lg:min-h-[380px] bg-gray-100 overflow-hidden">
                                            <Image
                                                src={featuredBlog.coverImage || '/img/background.png'}
                                                alt={featuredBlog.title}
                                                fill
                                                priority
                                                loading="eager"
                                                sizes="(max-width: 1024px) 100vw, 60vw"
                                                className="object-cover"
                                            />
                                            {featuredBlog.tags?.[0] && (
                                                <span className="absolute top-4 left-4 px-3 py-1 rounded-lg bg-gray-950/75 text-white text-xs font-medium">
                                                    {featuredBlog.tags[0]}
                                                </span>
                                            )}
                                        </div>

                                        <div className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-between">
                                            <div>
                                                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-500 mb-4 tabular-nums">
                                                    <span className="font-medium text-primary-700">Featured dispatch</span>
                                                    <span className="inline-flex items-center gap-1.5">
                                                        <Calendar className="w-3.5 h-3.5 text-gray-400" strokeWidth={1.5} />
                                                        {formatBlogDate(featuredBlog.publishedAt || featuredBlog.createdAt, 'long')}
                                                    </span>
                                                    <span className="inline-flex items-center gap-1.5">
                                                        <Clock className="w-3.5 h-3.5 text-gray-400" strokeWidth={1.5} />
                                                        {getReadTimeMinutes(featuredBlog.content)} min read
                                                    </span>
                                                </div>

                                                <h2 className="text-2xl sm:text-3xl font-semibold text-gray-900 font-display group-hover:text-primary-700 transition-colors duration-150 tracking-tight leading-snug mb-3">
                                                    {featuredBlog.title}
                                                </h2>

                                                {featuredBlog.excerpt && (
                                                    <p className="text-sm sm:text-base text-gray-600 line-clamp-4 leading-relaxed mb-6">
                                                        {featuredBlog.excerpt}
                                                    </p>
                                                )}
                                            </div>

                                            <footer className="pt-5 border-t border-gray-100 flex items-center justify-between text-xs font-medium text-primary-700">
                                                <span>Read field guide</span>
                                                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform duration-150" strokeWidth={1.5} />
                                            </footer>
                                        </div>
                                    </article>
                                </Link>
                            </section>
                        )}

                        {/* Route Reports & Stories Grid */}
                        {regularBlogs.length > 0 && (
                            <section aria-label="Latest route reports">
                                <div className="flex items-center justify-between mb-6 pb-3 border-b border-gray-200">
                                    <div className="flex items-center gap-3">
                                        <span className="w-1 h-5 rounded-full bg-primary-600 shrink-0" aria-hidden="true" />
                                        <h2 className="text-xl sm:text-2xl font-semibold font-display text-gray-900 tracking-tight">
                                            {activeTag ? `${activeTag} reports` : 'Latest route reports'}
                                        </h2>
                                    </div>
                                    <span className="text-xs text-gray-500 font-mono tabular-nums">
                                        {regularBlogs.length} {regularBlogs.length === 1 ? 'article' : 'articles'}
                                    </span>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                    {regularBlogs.map((blog, idx) => {
                                        const readTime = getReadTimeMinutes(blog.content);

                                        return (
                                            <Link
                                                key={blog._id || blog.slug}
                                                href={`/blog/${blog.slug}`}
                                                className="group block h-full rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
                                            >
                                                <article className="h-full flex flex-col bg-white rounded-2xl overflow-hidden border border-gray-200/80 shadow-sm hover:border-gray-300 hover:shadow-md transition-[border-color,box-shadow] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]">
                                                    <div className="relative aspect-[16/10] w-full bg-gray-100 overflow-hidden">
                                                        <Image
                                                            src={blog.coverImage || '/img/background.png'}
                                                            alt={blog.title}
                                                            fill
                                                            priority={idx < 2}
                                                            loading={idx < 2 ? 'eager' : 'lazy'}
                                                            sizes="(max-width: 768px) 100vw, 33vw"
                                                            className="object-cover"
                                                        />
                                                        {blog.tags?.[0] && (
                                                            <span className="absolute bottom-3 left-3 px-2.5 py-1 rounded-md bg-gray-950/75 text-white text-xs font-medium">
                                                                {blog.tags[0]}
                                                            </span>
                                                        )}
                                                    </div>

                                                    <div className="p-6 flex-1 flex flex-col justify-between">
                                                        <div>
                                                            <div className="flex items-center justify-between text-xs text-gray-500 mb-3 tabular-nums">
                                                                <span className="inline-flex items-center gap-1.5">
                                                                    <Calendar className="w-3.5 h-3.5 text-gray-400" strokeWidth={1.5} />
                                                                    {formatBlogDate(blog.publishedAt || blog.createdAt)}
                                                                </span>
                                                                <span className="inline-flex items-center gap-1 font-mono text-gray-500">
                                                                    <Clock className="w-3.5 h-3.5 text-gray-400" strokeWidth={1.5} />
                                                                    {readTime} min read
                                                                </span>
                                                            </div>

                                                            <h3 className="text-lg font-semibold text-gray-900 font-display group-hover:text-primary-700 transition-colors duration-150 line-clamp-2 leading-snug mb-2">
                                                                {blog.title}
                                                            </h3>

                                                            {blog.excerpt && (
                                                                <p className="text-sm text-gray-600 line-clamp-3 leading-relaxed mb-4">
                                                                    {blog.excerpt}
                                                                </p>
                                                            )}
                                                        </div>

                                                        <footer className="pt-4 border-t border-gray-100 flex items-center justify-between text-xs font-medium text-primary-700">
                                                            <span>Read guide</span>
                                                            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform duration-150" strokeWidth={1.5} />
                                                        </footer>
                                                    </div>
                                                </article>
                                            </Link>
                                        );
                                    })}
                                </div>
                            </section>
                        )}
                    </div>
                ) : (
                    /* Empty / Filtered State */
                    <div className="bg-white rounded-2xl p-10 sm:p-12 text-center border border-gray-200/80 max-w-2xl mx-auto shadow-sm">
                        <div className="w-12 h-12 rounded-xl bg-primary-50 text-primary-700 flex items-center justify-center mx-auto mb-5">
                            <Compass className="w-6 h-6" strokeWidth={1.5} />
                        </div>
                        <h2 className="text-2xl font-semibold text-gray-900 font-display mb-2">
                            {activeTag ? `No guides tagged "${activeTag}" yet` : 'Editorial guides in curation'}
                        </h2>
                        <p className="text-sm text-gray-600 leading-relaxed max-w-md mx-auto mb-6">
                            {activeTag
                                ? 'Clear the topic filter to browse all published route advisories, homestay notes, and trekking reports.'
                                : 'Our field coordinators and local Pahadi hosts in Rishikesh and Himachal are preparing route advisories and trekking reports.'}
                        </p>
                        <div className="flex flex-wrap justify-center gap-3">
                            {activeTag ? (
                                <Link
                                    href="/blog"
                                    className="px-5 py-2.5 bg-primary-600 hover:bg-primary-700 active:scale-[0.98] text-white font-medium rounded-xl text-sm transition-[background-color,transform] duration-150"
                                >
                                    View all guides
                                </Link>
                            ) : (
                                <Link
                                    href="/packages"
                                    className="px-5 py-2.5 bg-primary-600 hover:bg-primary-700 active:scale-[0.98] text-white font-medium rounded-xl text-sm transition-[background-color,transform] duration-150"
                                >
                                    Explore verified packages
                                </Link>
                            )}
                            <Link
                                href="/contact"
                                className="px-5 py-2.5 bg-gray-100 hover:bg-gray-200/80 text-gray-800 font-medium rounded-xl text-sm transition-colors duration-150"
                            >
                                Ask our travel desk
                            </Link>
                        </div>
                    </div>
                )}

                {/* Grounded Call-to-Action consistent with Tripdhara footer chrome */}
                <section className="mt-16 bg-gray-900 rounded-2xl p-8 sm:p-12 text-white border border-gray-800">
                    <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8">
                        <div className="max-w-2xl space-y-3">
                            <span className="inline-flex items-center gap-2 text-xs font-medium text-primary-300">
                                <span className="w-4 h-px bg-primary-400" aria-hidden="true" />
                                Travel with mountain locals
                            </span>
                            <h2 className="text-2xl sm:text-4xl font-semibold font-display tracking-tight leading-snug text-white">
                                Plan your stay or trek across Himachal and Uttarakhand
                            </h2>
                            <p className="text-gray-300 text-sm sm:text-base leading-relaxed">
                                Book verified family homestays, mountain cabs, and guided treks directly with local Pahadi hosts.
                            </p>
                        </div>

                        <div className="flex flex-wrap gap-3 shrink-0">
                            <Link
                                href="/packages"
                                className="px-5 py-3 bg-primary-600 hover:bg-primary-500 active:scale-[0.98] text-white rounded-xl font-medium text-sm transition-[background-color,transform] duration-150"
                            >
                                Explore packages
                            </Link>
                            <Link
                                href="/contact"
                                className="px-5 py-3 bg-white/10 hover:bg-white/15 active:scale-[0.98] text-white rounded-xl font-medium text-sm border border-white/15 transition-[background-color,transform] duration-150"
                            >
                                Request itinerary
                            </Link>
                        </div>
                    </div>
                </section>
            </main>
        </div>
    );
}
