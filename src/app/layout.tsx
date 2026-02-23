import MetaHead from '@/components/common/meta.component';
import { Analytics } from '@vercel/analytics/next';
import { SpeedInsights } from '@vercel/speed-insights/next';
import 'lenis/dist/lenis.css';
import Script from 'next/script';
import 'react-circular-progressbar/dist/styles.css';
import './disableLog';
import './globals.css';

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <head>
        <MetaHead />
      </head>
      <body className="antialiased">
        <Script
          id="tg-capture"
          strategy="beforeInteractive"
          dangerouslySetInnerHTML={{
            __html: `
              var raw = location.hash || location.search;
              if (raw && raw.includes('id=')) {
                sessionStorage.setItem('tgLogin', raw);
              }
              window.addEventListener('message', function (event) {
                if (event.data?.user?.id) {
                  var tgData = new URLSearchParams();
                  tgData.set('id', event.data.user.id);
                  tgData.set('first_name', event.data.user.first_name);
                  tgData.set('username', event.data.user.username || '');
                  tgData.set('auth_date', event.data.auth_date);
                  tgData.set('hash', event.data.hash);
                  sessionStorage.setItem('tgLogin', '?' + tgData.toString());
                }
              });
            `,
          }}
        />
        <main>{children}</main>

        <SpeedInsights />

        <Analytics />
      </body>
    </html>
  );
}
