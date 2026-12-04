import Link from 'next/link';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import {
    Calendar, ArrowRight, Compass, Clock, MapPin, ShieldCheck, Mountain,
    MessageCircle, Phone, CheckCircle2, ChevronRight
} from 'lucide-react';
import dbConnect from '@/core/Config/db.js';
import { getBlogBy, getBlogsBy } from '@/core/Helpers/queryHelpers.js';
import createMetadata from '@/core/Helpers/metadata.js';
import api from '@/core/Api/public/index.js';
import BlogContentRenderer, { extractHeadings } from './BlogContentRenderer.js';
import {
    ReadingProgressBar, ShareToolbar, TableOfContents, ArticleFeedback
} from './BlogClientWidgets.js';

const siteUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://tripdhara.in';

export async function generateMetadata({ params }) {
    const { slug } = await params;
    try {
        await dbConnect();
        const blog = await getBlogBy({ slug, status: 'published' }) || await getBlogBy({ slug });
        if (!blog) return createMetadata({ title: 'Guide Not Found', noIndex: true });

        return createMetadata({
            title: `${blog.title} - Himalayan Travel Guide | Tripdhara`,
            description: blog.excerpt || `Read ${blog.title} on Tripdhara. Authentic Himalayan field insights.`,
            image: blog.coverImage || '/img/background.png',
            path: `/blog/${blog.slug}`,
            keywords: blog.tags || ['Himalayan Guide', 'Tripdhara Blog', 'Uttarakhand Trek']
        });
    } catch {
        return createMetadata({ title: 'Travel Guide', noIndex: true });
    }
}

export default async function BlogPostPage({ params }) {
    const { slug } = await params;

    let blog = null;
    let relatedBlogs = [];
    let suggestedPackages = [];

    try {
        await dbConnect();
        const raw = await getBlogBy({ slug, status: 'published' }) || await getBlogBy({ slug });
        if (raw) {
            blog = JSON.parse(JSON.stringify(raw));
        }

        if (blog) {
            const rawRelated = await getBlogsBy(
                { slug: { $ne: slug }, status: 'published' },
                'title slug excerpt coverImage tags publishedAt createdAt',
                null,
                { publishedAt: -1, createdAt: -1 },
                { limit: 3 }
            );
            relatedBlogs = JSON.parse(JSON.stringify(rawRelated || []));
        }

        try {
            const pkgResult = await api.package.getBrowse({ limit: 3, format: 'flat' });
            suggestedPackages = pkgResult?.data || [];
        } catch {
            suggestedPackages = [];
        }
    } catch {
        blog = null;
    }

    if (!blog) notFound();

    const headings = extractHeadings(blog.content);
    const wordCount = (blog.content || '').trim().split(/\s+/).filter(Boolean).length;
    const readingTime = Math.max(2, Math.ceil(wordCount / 200));

    const jsonLd = {
        '@context': 'https://schema.org',
        '@graph': [
            {
                '@type': 'BlogPosting',
                '@id': `${siteUrl}/blog/${blog.slug}#article`,
                headline: blog.title,
                description: blog.excerpt,
                image: blog.coverImage || `${siteUrl}/img/background.png`,
                datePublished: blog.publishedAt || blog.createdAt,
                dateModified: blog.updatedAt || blog.createdAt,
                author: {
                    '@type': 'Organization',
                    name: 'Tripdhara Mountain Editorial Desk',
                    url: siteUrl
                },
                publisher: {
                    '@type': 'Organization',
                    name: 'Tripdhara',
                    url: siteUrl,
                    logo: {
                        '@type': 'ImageObject',
                        url: `${siteUrl}/logo.png`
                    }
                },
                mainEntityOfPage: {
                    '@type': 'WebPage',
                    '@id': `${siteUrl}/blog/${blog.slug}`
                }
            },
            {
                '@type': 'BreadcrumbList',
                itemListElement: [
                    {
                        '@type': 'ListItem',
                        position: 1,
                        name: 'Home',
                        item: siteUrl
                    },
                    {
                        '@type': 'ListItem',
                        position: 2,
                        name: 'Himalayan Guides',
                        item: `${siteUrl}/blog`
                    },
                    {
                        '@type': 'ListItem',
                        position: 3,
                        name: blog.title,
                        item: `${siteUrl}/blog/${blog.slug}`
                    }
                ]
            }
        ]
    };

    return (
        <div className="bg-gray-50 min-h-screen font-sans selection:bg-primary-600 selection:text-white pb-20">
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
            />

            <ReadingProgressBar />

            {/* Article Hero matching Tripdhara dark header transition */}
            <header className="relative min-h-[460px] sm:min-h-[520px] w-full overflow-hidden bg-gray-950 text-white flex items-end pb-14 sm:pb-16 pt-32 sm:pt-36">
                <Image
                    src={blog.coverImage || '/img/background.png'}
                    alt={blog.title}
                    fill
                    priority
                    loading="eager"
                    sizes="100vw"
                    className="object-cover object-center opacity-35"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-gray-950 via-gray-950/70 to-black/50" />

                <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 relative z-10">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                            <span className="inline-flex items-center px-3 py-1 rounded-full bg-primary-600 text-white font-medium">
                                {blog.tags?.[0] ? `${blog.tags[0]} guide` : 'Field report'}
                            </span>

                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-gray-100 font-medium border border-white/15">
                                <ShieldCheck className="w-3.5 h-3.5 text-primary-300" strokeWidth={1.5} />
                                Verified field dispatch
                            </span>

                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/40 text-gray-200 border border-white/15 tabular-nums">
                                <Clock className="w-3.5 h-3.5 text-gray-300" strokeWidth={1.5} />
                                {readingTime} min read
                            </span>
                        </div>

                        <nav aria-label="Breadcrumb" className="flex items-center text-xs text-gray-300 gap-1.5">
                            <Link href="/" className="hover:text-white transition-colors duration-150">Home</Link>
                            <span>/</span>
                            <Link href="/blog" className="hover:text-white transition-colors duration-150">Guides</Link>
                            <span>/</span>
                            <span className="text-white font-medium truncate max-w-[160px] sm:max-w-[220px]">
                                {blog.tags?.[0] || 'Article'}
                            </span>
                        </nav>
                    </div>

                    <h1 className="text-3xl sm:text-5xl lg:text-[3.25rem] font-semibold text-white font-display tracking-tight leading-[1.12] mb-4 max-w-5xl">
                        {blog.title}
                    </h1>

                    {blog.excerpt && (
                        <p className="text-base sm:text-lg text-gray-200 max-w-3xl font-normal leading-relaxed mb-6">
                            {blog.excerpt}
                        </p>
                    )}

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-5 border-t border-white/15">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center text-primary-300 shrink-0">
                                <Mountain className="w-5 h-5" strokeWidth={1.5} />
                            </div>
                            <div>
                                <span className="block text-sm font-medium text-white font-display">
                                    Tripdhara Mountain Desk
                                </span>
                                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gray-300 tabular-nums">
                                    <span className="inline-flex items-center gap-1.5">
                                        <Calendar className="w-3.5 h-3.5 text-gray-400" strokeWidth={1.5} />
                                        {new Date(blog.publishedAt || blog.createdAt).toLocaleDateString('en-IN', {
                                            day: 'numeric',
                                            month: 'long',
                                            year: 'numeric'
                                        })}
                                    </span>
                                    <span>&bull;</span>
                                    <span>Rishikesh &amp; Dehradun, Uttarakhand</span>
                                </div>
                            </div>
                        </div>

                        <ShareToolbar
                            title={blog.title}
                            url={`${siteUrl}/blog/${blog.slug}`}
                            excerpt={blog.excerpt}
                        />
                    </div>
                </div>
            </header>

            {/* Main Content Layout */}
            <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 sm:pt-12">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">

                    {/* Left Column: Article Body */}
                    <article className="lg:col-span-8">
                        <div className="bg-white rounded-2xl p-6 sm:p-10 border border-gray-200/80 shadow-sm">

                            {/chopta|tungnath/i.test(`${blog.slug || ''} ${blog.title || ''}`) && (
                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-5 bg-gray-50 rounded-xl border border-gray-200/80 mb-8 tabular-nums">
                                    <div className="space-y-1">
                                        <span className="text-xs text-gray-500 block">
                                            Summit elevation
                                        </span>
                                        <span className="text-base font-semibold text-gray-900 font-display flex items-center gap-1.5">
                                            <Mountain className="w-4 h-4 text-primary-600" strokeWidth={1.5} /> 13,123 ft
                                        </span>
                                    </div>
                                    <div className="space-y-1">
                                        <span className="text-xs text-gray-500 block">
                                            Trek distance
                                        </span>
                                        <span className="text-base font-semibold text-gray-900 font-display">
                                            10 km roundtrip
                                        </span>
                                    </div>
                                    <div className="space-y-1">
                                        <span className="text-xs text-gray-500 block">
                                            Difficulty level
                                        </span>
                                        <span className="text-base font-semibold text-emerald-700 font-display">
                                            Easy to moderate
                                        </span>
                                    </div>
                                    <div className="space-y-1">
                                        <span className="text-xs text-gray-500 block">
                                            Best season
                                        </span>
                                        <span className="text-base font-semibold text-gray-900 font-display">
                                            Apr–Jun, Sep–Nov
                                        </span>
                                    </div>
                                </div>
                            )}

                            <BlogContentRenderer content={blog.content} />

                            {blog.tags && blog.tags.length > 0 && (
                                <div className="mt-10 pt-6 border-t border-gray-100">
                                    <span className="text-xs font-medium text-gray-500 block mb-3">
                                        Topics covered
                                    </span>
                                    <div className="flex flex-wrap gap-2">
                                        {blog.tags.map((tag, idx) => (
                                            <Link
                                                key={idx}
                                                href={`/blog?tag=${encodeURIComponent(tag)}`}
                                                className="px-3 py-1 rounded-lg bg-gray-100 hover:bg-primary-50 hover:text-primary-700 text-gray-700 text-xs font-medium transition-colors duration-150"
                                            >
                                                {tag}
                                            </Link>
                                        ))}
                                    </div>
                                </div>
                            )}

                            <ArticleFeedback />

                            {/* Mountain Desk Author Bio */}
                            <div className="mt-10 p-6 sm:p-8 rounded-2xl bg-gray-900 text-white border border-gray-800 flex flex-col sm:flex-row sm:items-center gap-6">
                                <div className="w-12 h-12 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center shrink-0">
                                    <Compass className="w-6 h-6 text-primary-300" strokeWidth={1.5} />
                                </div>
                                <div className="flex-1">
                                    <span className="text-xs text-primary-300 font-medium block mb-1">
                                        Editorial dispatch
                                    </span>
                                    <h2 className="text-lg font-semibold font-display text-white">
                                        Tripdhara Mountain Travel Desk
                                    </h2>
                                    <p className="text-xs text-gray-300 mt-1 leading-relaxed">
                                        Reviewed with certified trek leaders and Pahadi hosts across Uttarakhand and Himachal Pradesh for route conditions, transport, and stay availability.
                                    </p>
                                </div>
                                <Link
                                    href="/packages"
                                    className="px-4 py-2.5 rounded-xl bg-primary-600 hover:bg-primary-500 active:scale-[0.98] text-white text-xs font-medium transition-[background-color,transform] duration-150 shrink-0 text-center"
                                >
                                    Browse packages
                                </Link>
                            </div>
                        </div>
                    </article>

                    {/* Right Column: Sticky Sidebar */}
                    <aside className="lg:col-span-4 space-y-6 lg:sticky lg:top-24">

                        {headings.length > 0 && (
                            <TableOfContents items={headings} />
                        )}

                        {/* Coordinator Assistance Card */}
                        <div className="bg-gray-900 rounded-2xl p-6 text-white border border-gray-800">
                            <span className="text-xs font-medium text-primary-300 block mb-1">
                                Local travel desk
                            </span>
                            <h3 className="text-lg font-semibold font-display text-white mb-2">
                                Planning this route?
                            </h3>
                            <p className="text-xs text-gray-300 leading-relaxed mb-5">
                                Check live trail conditions, shared cab timings, or homestay availability with our Uttarakhand and Himachal coordinators.
                            </p>

                            <div className="space-y-2.5">
                                <a
                                    href={`https://api.whatsapp.com/send?phone=919412096459&text=${encodeURIComponent(`Hi Tripdhara Team, I read "${blog.title}" and would like trip planning assistance.`)}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="w-full py-2.5 px-4 rounded-xl bg-primary-600 hover:bg-primary-500 active:scale-[0.98] text-white font-medium text-xs flex items-center justify-center gap-2 transition-[background-color,transform] duration-150"
                                >
                                    <MessageCircle className="w-4 h-4" strokeWidth={1.5} />
                                    <span>Chat on WhatsApp</span>
                                </a>

                                <Link
                                    href="/contact"
                                    className="w-full py-2.5 px-4 rounded-xl bg-white/10 hover:bg-white/15 active:scale-[0.98] text-white font-medium text-xs flex items-center justify-center gap-2 transition-[background-color,transform] duration-150 border border-white/15"
                                >
                                    <Phone className="w-3.5 h-3.5" strokeWidth={1.5} />
                                    <span>Request custom itinerary</span>
                                </Link>
                            </div>
                        </div>

                        {/* Verified Packages */}
                        <div className="bg-white rounded-2xl p-6 border border-gray-200/80 shadow-sm">
                            <div className="flex items-center justify-between pb-3 mb-4 border-b border-gray-100">
                                <h3 className="text-sm font-semibold text-gray-900 font-display">
                                    Verified packages
                                </h3>
                                <Link
                                    href="/packages"
                                    className="text-xs text-primary-700 hover:text-primary-800 font-medium inline-flex items-center gap-1"
                                >
                                    <span>View all</span>
                                    <ChevronRight className="w-3.5 h-3.5" strokeWidth={1.5} />
                                </Link>
                            </div>

                            <div className="space-y-3">
                                {suggestedPackages.length > 0 ? (
                                    suggestedPackages.slice(0, 3).map((pkg, idx) => {
                                        const rawPhoto = Array.isArray(pkg.photos) ? pkg.photos[0] : pkg.photos;
                                        const photoUrl = (typeof rawPhoto === 'string' ? rawPhoto : rawPhoto?.url) || '/img/background.png';
                                        return (
                                            <Link
                                                key={pkg._id || idx}
                                                href={`/packages/${pkg._id || pkg.id}`}
                                                className="group flex gap-3 items-center p-2 rounded-xl hover:bg-gray-50 transition-colors duration-150"
                                            >
                                                <div className="relative w-16 h-16 rounded-lg overflow-hidden bg-gray-100 shrink-0">
                                                    <Image
                                                        src={photoUrl}
                                                        alt={pkg.title || 'Himalayan Tour'}
                                                        fill
                                                        sizes="64px"
                                                        className="object-cover"
                                                    />
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <span className="text-xs font-medium text-primary-700 block">
                                                        {pkg.category_name || 'Expedition'}
                                                    </span>
                                                    <h4 className="text-xs font-semibold text-gray-900 truncate group-hover:text-primary-700 transition-colors duration-150">
                                                        {pkg.title}
                                                    </h4>
                                                    <p className="text-xs text-gray-500 truncate flex items-center gap-1 mt-0.5">
                                                        <MapPin className="w-3 h-3 text-gray-400 shrink-0" strokeWidth={1.5} />
                                                        <span className="truncate">{pkg.address || 'Uttarakhand'}</span>
                                                    </p>
                                                    <p className="text-xs font-semibold text-gray-900 mt-0.5 tabular-nums">
                                                        ₹{(pkg.pricing?.sellingPrice || 0).toLocaleString('en-IN')}
                                                        <span className="text-xs font-normal text-gray-500"> / person</span>
                                                    </p>
                                                </div>
                                            </Link>
                                        );
                                    })
                                ) : (
                                    [
                                        {
                                            title: 'Chopta Tungnath & Deoriatal 3D/2N Trek',
                                            location: 'Chopta, Uttarakhand',
                                            price: '₹5,999',
                                            category: 'Trekking'
                                        },
                                        {
                                            title: 'Kedarnath Yatra & Rudraprayag Tour',
                                            location: 'Kedarnath, Uttarakhand',
                                            price: '₹14,500',
                                            category: 'Pilgrimage'
                                        },
                                        {
                                            title: 'Rishikesh to Chopta Private SUV Cab',
                                            location: 'Rishikesh / Chopta',
                                            price: '₹6,500',
                                            category: 'Cab Rental'
                                        }
                                    ].map((item, idx) => (
                                        <Link
                                            key={idx}
                                            href="/packages"
                                            className="group flex gap-3 items-center p-2 rounded-xl hover:bg-gray-50 transition-colors duration-150"
                                        >
                                            <div className="relative w-14 h-14 rounded-lg bg-primary-50 shrink-0 flex items-center justify-center text-primary-700">
                                                <Mountain className="w-5 h-5" strokeWidth={1.5} />
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <span className="text-xs font-medium text-primary-700 block">
                                                    {item.category}
                                                </span>
                                                <h4 className="text-xs font-semibold text-gray-900 truncate group-hover:text-primary-700 transition-colors duration-150">
                                                    {item.title}
                                                </h4>
                                                <p className="text-xs text-gray-500 truncate mt-0.5">
                                                    {item.location}
                                                </p>
                                                <p className="text-xs font-semibold text-gray-900 mt-0.5 tabular-nums">
                                                    {item.price}
                                                </p>
                                            </div>
                                        </Link>
                                    ))
                                )}
                            </div>
                        </div>

                        {/* Tripdhara Standards */}
                        <div className="bg-white rounded-2xl p-5 space-y-3 border border-gray-200/80 text-xs">
                            <span className="text-xs font-medium text-gray-500 block">
                                Tripdhara standards
                            </span>
                            <div className="flex items-start gap-2.5 text-gray-700">
                                <CheckCircle2 className="w-4 h-4 text-primary-600 shrink-0 mt-0.5" strokeWidth={1.5} />
                                <span><strong className="font-medium text-gray-900">Verified local hosts:</strong> Direct booking with Pahadi families with transparent pricing.</span>
                            </div>
                            <div className="flex items-start gap-2.5 text-gray-700">
                                <ShieldCheck className="w-4 h-4 text-primary-600 shrink-0 mt-0.5" strokeWidth={1.5} />
                                <span><strong className="font-medium text-gray-900">High-altitude safety:</strong> Partner trek teams carry first-aid and acclimatization gear.</span>
                            </div>
                            <div className="flex items-start gap-2.5 text-gray-700">
                                <Compass className="w-4 h-4 text-primary-600 shrink-0 mt-0.5" strokeWidth={1.5} />
                                <span><strong className="font-medium text-gray-900">Low-impact trails:</strong> Zero single-use plastic across supported Himalayan routes.</span>
                            </div>
                        </div>
                    </aside>
                </div>

                {/* Related Guides */}
                {relatedBlogs.length > 0 && (
                    <section className="mt-16 pt-10 border-t border-gray-200">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                            <div>
                                <span className="text-xs font-medium text-primary-700 block mb-1">
                                    Continue reading
                                </span>
                                <h2 className="text-2xl sm:text-3xl font-semibold font-display text-gray-900 tracking-tight">
                                    More Himalayan field guides
                                </h2>
                            </div>
                            <Link
                                href="/blog"
                                className="inline-flex items-center gap-1.5 text-xs font-medium text-primary-700 hover:text-primary-800 hover:underline"
                            >
                                <span>Explore all field reports</span>
                                <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
                            </Link>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            {relatedBlogs.map((rel) => (
                                <Link
                                    key={rel._id || rel.slug}
                                    href={`/blog/${rel.slug}`}
                                    className="group block h-full rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
                                >
                                    <article className="h-full flex flex-col bg-white rounded-2xl overflow-hidden border border-gray-200/80 shadow-sm hover:border-gray-300 hover:shadow-md transition-[border-color,box-shadow] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]">
                                        <div className="relative aspect-[16/10] w-full bg-gray-100 overflow-hidden">
                                            <Image
                                                src={rel.coverImage || '/img/background.png'}
                                                alt={rel.title}
                                                fill
                                                sizes="(max-width: 768px) 100vw, 33vw"
                                                className="object-cover"
                                            />
                                            {rel.tags?.[0] && (
                                                <span className="absolute bottom-3 left-3 text-xs font-medium text-white bg-gray-950/75 px-2.5 py-1 rounded-md">
                                                    {rel.tags[0]}
                                                </span>
                                            )}
                                        </div>

                                        <div className="p-6 flex-1 flex flex-col justify-between">
                                            <div>
                                                <div className="flex items-center gap-1.5 text-xs text-gray-500 mb-2 tabular-nums">
                                                    <Calendar className="w-3.5 h-3.5 text-gray-400" strokeWidth={1.5} />
                                                    <span>
                                                        {new Date(rel.publishedAt || rel.createdAt).toLocaleDateString('en-IN', {
                                                            day: 'numeric',
                                                            month: 'short',
                                                            year: 'numeric'
                                                        })}
                                                    </span>
                                                </div>
                                                <h3 className="text-base font-semibold text-gray-900 group-hover:text-primary-700 transition-colors duration-150 line-clamp-2 font-display mb-2">
                                                    {rel.title}
                                                </h3>
                                                <p className="text-xs text-gray-600 line-clamp-2 leading-relaxed">
                                                    {rel.excerpt}
                                                </p>
                                            </div>

                                            <footer className="pt-4 mt-4 border-t border-gray-100 flex items-center justify-between text-xs font-medium text-primary-700">
                                                <span>Read guide</span>
                                                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform duration-150" strokeWidth={1.5} />
                                            </footer>
                                        </div>
                                    </article>
                                </Link>
                            ))}
                        </div>
                    </section>
                )}

                {/* Grounded Bottom Call-to-Action */}
                <section className="mt-16 bg-gray-900 rounded-2xl p-8 sm:p-12 text-white border border-gray-800">
                    <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8">
                        <div className="max-w-2xl space-y-3">
                            <span className="inline-flex items-center gap-2 text-xs font-medium text-primary-300">
                                <span className="w-4 h-px bg-primary-400" aria-hidden="true" />
                                Authentic Himalayan adventures
                            </span>
                            <h2 className="text-2xl sm:text-4xl font-semibold font-display tracking-tight leading-snug text-white">
                                Plan your Uttarakhand and Himachal itinerary with locals
                            </h2>
                            <p className="text-gray-300 text-sm sm:text-base leading-relaxed">
                                Verified homestays, mountain cabs, and certified trek partners without commercial middleman markup.
                            </p>
                        </div>

                        <div className="flex flex-wrap gap-3 shrink-0">
                            <Link
                                href="/packages"
                                className="px-5 py-3 bg-primary-600 hover:bg-primary-500 active:scale-[0.98] text-white rounded-xl font-medium text-sm transition-[background-color,transform] duration-150"
                            >
                                Explore packages
                            </Link>
                            <a
                                href="https://api.whatsapp.com/send?phone=919412096459&text=Hello%20Tripdhara!%20I%20am%20interested%20in%20a%20Himalayan%20tour%20package."
                                target="_blank"
                                rel="noopener noreferrer"
                                className="px-5 py-3 bg-white/10 hover:bg-white/15 active:scale-[0.98] text-white rounded-xl font-medium text-sm border border-white/15 inline-flex items-center gap-2 transition-[background-color,transform] duration-150"
                            >
                                <MessageCircle className="w-4 h-4 text-primary-300" strokeWidth={1.5} />
                                <span>Talk to local guide</span>
                            </a>
                        </div>
                    </div>
                </section>
            </main>
        </div>
    );
}
