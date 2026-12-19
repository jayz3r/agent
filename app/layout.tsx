import { cookies } from 'next/headers';
import { PreferenceProvider } from '@/components/Preferences';
import type { Metadata } from 'next';
import '@fontsource-variable/inter';
import './globals.css';

export const metadata: Metadata = {
  title: 'Агент-Учёт ERP — Финансовый учёт',
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const jar = await cookies();
  const ky = jar.get("erp_lang")?.value === "ky";
  const dark = jar.get("erp_theme")?.value === "dark";
  return (
    <html lang={ky ? "ky" : "ru"} data-theme={dark ? "dark" : "light"}>
      <body><PreferenceProvider initialKy={ky} initialDark={dark}>{children}</PreferenceProvider></body>
    </html>
  );
}
