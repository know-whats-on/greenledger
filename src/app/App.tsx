import React, { useEffect } from 'react';
import { RouterProvider } from 'react-router';
import { router } from './routes';
import { Toaster } from 'sonner';
import { Footer } from './components/Footer';

export default function App() {
  useEffect(() => {
    // Add meta tags for PWA and Mobile Optimization
    const metaTags = [
      { name: 'theme-color', content: '#0F172A' },
      { name: 'apple-mobile-web-app-capable', content: 'yes' },
      { name: 'apple-mobile-web-app-status-bar-style', content: 'black-translucent' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1, maximum-scale=1, user-scalable=0, viewport-fit=cover' }
    ];

    metaTags.forEach(({ name, content }) => {
      // Remove existing to avoid duplicates during hot reloads
      let meta = document.querySelector(`meta[name="${name}"]`);
      if (!meta) {
        meta = document.createElement('meta');
        meta.setAttribute('name', name);
        document.head.appendChild(meta);
      }
      meta.setAttribute('content', content);
    });

    // Add Manifest dynamically
    const manifestData = {
      name: "GreenLedger",
      short_name: "GreenLedger",
      start_url: "/",
      display: "standalone",
      background_color: "#0F172A",
      theme_color: "#10B981"
    };
    
    let linkManifest = document.querySelector('link[rel="manifest"]');
    if (!linkManifest) {
      const stringManifest = JSON.stringify(manifestData);
      const blob = new Blob([stringManifest], {type: 'application/json'});
      const manifestURL = URL.createObjectURL(blob);
      linkManifest = document.createElement('link');
      linkManifest.setAttribute('rel', 'manifest');
      linkManifest.setAttribute('href', manifestURL);
      document.head.appendChild(linkManifest);
    }
  }, []);

  return (
    <>
      <Toaster theme="dark" position="top-center" />
      <RouterProvider router={router} />
      <Footer />
    </>
  );
}
