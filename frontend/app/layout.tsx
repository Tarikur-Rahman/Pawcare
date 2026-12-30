import type {Metadata} from 'next';
import './globals.css';
import './experience.css';
import {palette} from '@/lib/pawcare/design';

export const metadata:Metadata = {
  title: {
    default: 'PawCare | Care for Every Companion',
    template: '%s | PawCare',
  },
  description: 'PawCare brings pet care, adoption, lost-and-found support, and pet supplies together.',
};

// The root layout wraps every route; authentication belongs only in
// the owner, veterinary, and administrator route-group layouts.
export default function RootLayout({children}:Readonly<{children:React.ReactNode}>) {
  return (
    <html lang="en" style={{'--ink':palette.ink,'--deep':palette.deep,'--forest':palette.brand,'--line':palette.border,'--muted':palette.muted,'--mint':palette.mint,'--radius':palette.radius+'px'} as React.CSSProperties}>
      <body>
        <a className="skip-link" href="#main-content">Skip to content</a>
        {children}
      </body>
    </html>
  );
}
