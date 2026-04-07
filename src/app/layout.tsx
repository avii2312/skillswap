import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Epilogue, Plus_Jakarta_Sans, Space_Grotesk } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { AuthProvider } from "@/lib/auth-context";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const epilogue = Epilogue({
  variable: "--font-headline",
  subsets: ["latin"],
  weight: ["400", "700", "800", "900"],
});

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-body",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const spaceGrotesk = Space_Grotesk({
  variable: "--font-label",
  subsets: ["latin"],
  weight: ["500", "700"],
});

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://seekho.com'

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Seekho ~ swap skills, grow together",
    template: "%s | Seekho",
  },
  description: "Match with people who teach what you wanna learn. Swap skills, earn aura, level up. No money needed — just your skills & curiosity.",
  keywords: ["Seekho", "skill exchange", "learn", "teach", "Gen Z", "peer learning", "aura", "skill swap", "mentorship", "free learning"],
  authors: [{ name: "Seekho", url: SITE_URL }],
  creator: "Seekho",
  publisher: "Visanet",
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
  openGraph: {
    title: "Seekho ~ swap skills, grow together",
    description: "Match with people who teach what you wanna learn. Swap skills, earn aura, level up.",
    siteName: "Seekho",
    type: "website",
    locale: "en_US",
    url: SITE_URL,
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'Seekho — swap skills, grow together',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: "Seekho ~ swap skills, grow together",
    description: "Match with people who teach what you wanna learn. Swap skills, earn aura, level up.",
    images: ['/og-image.png'],
  },
  icons: {
    icon: '/seekho.png',
    apple: '/seekho.png',
  },
  manifest: '/manifest.json',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200&display=swap" />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} ${epilogue.variable} ${plusJakarta.variable} ${spaceGrotesk.variable} antialiased bg-background text-foreground`}
      >
        <AuthProvider>
          {children}
        </AuthProvider>
        <Toaster />
      </body>
    </html>
  );
}
