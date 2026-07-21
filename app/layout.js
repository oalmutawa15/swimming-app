import './globals.css';

export const metadata = {
  title: 'Aqua Kids Academy — Summer Swim 2026',
  description:
    'Register your child for Aqua Kids Academy summer swimming classes in Kuwait. Two-week sessions, small groups, expert coaches.',
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
