import '../src/styles/global.css';
import '../src/styles/layout.css';
import '../src/styles/dashboard.css';
import '../src/styles/tools.css';
import '../src/styles/pages.css';
import { AuthProvider } from '../src/context/AuthContext';

export const metadata = {
  title: 'ShadowMap',
  description: 'OSINT intelligence platform for image, username, and email reconnaissance.',
  icons: {
    icon: '/images/Pixelated.png',
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://cdnjs.cloudflare.com" />
        <link
          rel="stylesheet"
          href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css"
        />
      </head>
      <body>
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
