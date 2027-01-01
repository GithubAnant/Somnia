import '@fontsource/roboto/latin-400.css';
import '@fontsource/roboto/latin-500.css';
import './globals.css';

export const metadata = { title: 'Somnia', description: 'Somnia. Share your wildest dreams.' };

export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
