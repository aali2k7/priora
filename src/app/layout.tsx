import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/theme-provider";

const geistSans = Geist({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Priora — Precision Inbox Workspace",
  description: "Calm, high-precision email triage and decision workspace.",
};

const themeScript = `
(function() {
  try {
    var root = document.documentElement;
    var mode = localStorage.getItem('priora-theme') === 'gray' ? 'gray' : 'light';
    root.classList.remove('dark', 'light', 'gray');
    root.classList.add(mode);
    root.style.colorScheme = 'light';

    var accent = localStorage.getItem('priora-accent-theme');
    var validAccents = ['alabaster', 'lavender', 'pink', 'hello-kitty', 'cars'];
    root.setAttribute('data-accent-theme', validAccents.indexOf(accent) !== -1 ? accent : 'alabaster');

    var storedGlass = Number(localStorage.getItem('priora-glass-intensity'));
    var intensity = !isNaN(storedGlass) && storedGlass >= 0 && storedGlass <= 100 ? storedGlass : 75;
    var ratio = intensity / 100;
    root.style.setProperty('--glass-blur', Math.round(ratio * 34) + 'px');
    root.style.setProperty('--glass-alpha-light', (0.98 - ratio * 0.64).toFixed(2));
    root.style.setProperty('--glass-alpha-gray', (0.96 - ratio * 0.58).toFixed(2));
    root.style.setProperty('--glass-border-alpha', (0.08 + ratio * 0.52).toFixed(2));
    root.style.setProperty('--glass-sat', Math.round(100 + ratio * 115) + '%');
  } catch (e) {}
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="font-sans antialiased min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] transition-colors duration-200">
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
