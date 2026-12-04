import './globals.css';
import Script from 'next/script';
import { ToastProvider } from '@/components/ui/ToastContext.js';
import { Plus_Jakarta_Sans, Outfit } from 'next/font/google';

const plusJakartaSans = Plus_Jakarta_Sans({
    subsets: ['latin'],
    variable: '--font-sans',
    display: 'swap',
    preload: true,
});

const outfit = Outfit({
    subsets: ['latin'],
    variable: '--font-display',
    display: 'swap',
    preload: true,
});

const siteUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://pahadigo.co.in';

const organizationJsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
        {
            '@type': 'Organization',
            '@id': `${siteUrl}/#organization`,
            name: 'PahadiGo',
            url: siteUrl,
            logo: `${siteUrl}/logo.png`,
            sameAs: [
                'https://www.instagram.com/pahadigo',
                'https://www.facebook.com/pahadigo'
            ],
            contactPoint: {
                '@type': 'ContactPoint',
                contactType: 'customer support',
                email: 'support@pahadigo.co.in',
                areaServed: 'IN',
                availableLanguage: ['English', 'Hindi']
            }
        },
        {
            '@type': 'WebSite',
            '@id': `${siteUrl}/#website`,
            url: siteUrl,
            name: 'PahadiGo',
            description: 'Premier Himalayan & Mountain Travel Platform',
            publisher: {
                '@id': `${siteUrl}/#organization`
            },
            potentialAction: {
                '@type': 'SearchAction',
                target: `${siteUrl}/packages?q={search_term_string}`,
                'query-input': 'required name=search_term_string'
            }
        }
    ]
};

/** @type {import('next').Metadata} */
export const metadata = {
    metadataBase: new URL(siteUrl),
    title: {
        template: '%s | PahadiGo',
        default: 'PahadiGo - Book Tour Packages, Cabs & Homestays',
    },
    description: 'Discover and book verified homestays, hotels, cab rentals for Spiti, Manali, Char Dham, trekking, camping, and adventure activities across Himachal Pradesh & Uttarakhand with PahadiGo.',
    applicationName: 'PahadiGo',
    authors: [{ name: 'PahadiGo Team', url: siteUrl }],
    creator: 'PahadiGo',
    publisher: 'PahadiGo',
    formatDetection: {
        email: false,
        address: false,
        telephone: false,
    },
    keywords: [
        'PahadiGo',
        'Himachal Tour Packages',
        'Uttarakhand Tour Packages',
        'Manali Tour Packages',
        'Spiti Valley Trip',
        'Char Dham Tour',
        'Kasol Homestays',
        'Himachal Cab Rental',
        'Trekking in Himalayas'
    ],
    alternates: {
        canonical: '/',
    },
    icons: {
        icon: [
            { url: '/favicon.ico', sizes: 'any' },
            { url: '/icon.png', type: 'image/png', sizes: '512x512' },
            { url: '/favicon-32x32.png', type: 'image/png', sizes: '32x32' },
            { url: '/favicon-16x16.png', type: 'image/png', sizes: '16x16' },
        ],
        apple: [
            { url: '/apple-icon.png', sizes: '180x180', type: 'image/png' },
        ],
        shortcut: '/favicon.ico',
    },
    openGraph: {
        title: {
            template: '%s | PahadiGo',
            default: 'PahadiGo - Book Tour Packages, Cabs & Homestays',
        },
        description: 'Discover and book verified homestays, hotels, cab rentals for Spiti, Manali, Char Dham, trekking, camping, and adventure activities across Himachal Pradesh & Uttarakhand with PahadiGo.',
        url: '/',
        siteName: 'PahadiGo',
        images: [
            {
                url: '/logo.png',
                width: 1200,
                height: 630,
                alt: 'PahadiGo - Tour Packages, Cabs & Homestays',
            }
        ],
        locale: 'en_IN',
        type: 'website',
    },
    twitter: {
        card: 'summary_large_image',
        title: {
            template: '%s | PahadiGo',
            default: 'PahadiGo - Book Tour Packages, Cabs & Homestays',
        },
        description: 'Discover and book verified homestays, hotels, cab rentals for Spiti, Manali, Char Dham, trekking, camping, and adventure activities across Himachal Pradesh & Uttarakhand with PahadiGo.',
        images: ['/logo.png'],
    },
    robots: {
        index: true,
        follow: true,
        googleBot: {
            index: true,
            follow: true,
            'max-video-preview': -1,
            'max-image-preview': 'large',
            'max-snippet': -1,
        },
    },
};

/** @type {import('next').Viewport} */
export const viewport = {
    themeColor: [
        { media: '(prefers-color-scheme: light)', color: '#ffffff' },
        { media: '(prefers-color-scheme: dark)', color: '#0f172a' },
    ],
    width: 'device-width',
    initialScale: 1,
    maximumScale: 5,
};

export default function RootLayout({ children }) {
    return (
        <html lang="en" className={`${plusJakartaSans.variable} ${outfit.variable}`} suppressHydrationWarning>
            <head>
                <script
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd) }}
                />
            </head>
            <body className="antialiased font-sans">
                <ToastProvider>
                    {children}
                </ToastProvider>
                {/* Google Tag Manager (gtm.js) */}
                <Script
                    src="https://www.googletagmanager.com/gtm.js?id=GTM-WGVP8DC2"
                    strategy="afterInteractive"
                />
                <Script id="google-tag-manager" strategy="afterInteractive">
                    {`
                      window.dataLayer = window.dataLayer || [];
                      function gtag(){dataLayer.push(arguments);}
                      gtag('js', new Date());
                    `}
                </Script>
            </body>
        </html>
    );
}
