import localFont from 'next/font/local';
import './globals.css';

// Preloaded, with size-matched fallbacks, so text never moves when a font arrives.
const montserrat = localFont({ variable: '--font-montserrat', display: 'block', src: [
  { path: './fonts/Montserrat-Light.woff2', weight: '300' },
  { path: './fonts/Montserrat-Regular.woff2', weight: '400' },
  { path: './fonts/Montserrat-SemiBold.woff2', weight: '600' },
] });
const lato = localFont({ variable: '--font-lato', display: 'block', src: './fonts/Lato-Light.woff2', weight: '300 400' });
const roboto = localFont({ variable: '--font-roboto', display: 'block', src: [
  { path: './fonts/roboto-latin-400-normal.woff2', weight: '400' },
  { path: './fonts/roboto-latin-500-normal.woff2', weight: '500' },
] });

export const metadata = { title: 'Somnia', description: 'Somnia. Share your wildest dreams.' };
export const viewport = { themeColor: '#000000' };

export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en" className={`${montserrat.variable} ${lato.variable} ${roboto.variable}`}><body>{children}</body></html>;
}
