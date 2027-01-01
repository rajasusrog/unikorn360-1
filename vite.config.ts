import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(({ isSsrBuild }) => {
  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    build: {
      outDir: 'dist',
      emptyOutDir: true,
      rollupOptions: isSsrBuild
        ? undefined
        : {
            output: {
              manualChunks(id) {
                if (id.includes('node_modules/react-dom/') || id.includes('node_modules/react/')) {
                  return 'vendor-react';
                }
                if (id.includes('node_modules/@supabase/')) {
                  return 'vendor-supabase';
                }
                if (id.includes('node_modules/lucide-react/')) {
                  return 'vendor-icons';
                }
                if (id.includes('src/data/seedData') || id.includes('src/data/servicesData') || id.includes('src/data/extendedServiceDetails')) {
                  return 'data-catalog';
                }
                if (id.includes('src/data/resourcesData') || id.includes('src/data/solutionsData') || id.includes('src/data/productsData') || id.includes('src/data/brandIdentityData')) {
                  return 'data-content';
                }
                if (
                  id.includes('src/data/profession360') ||
                  id.includes('src/data/automate360') ||
                  id.includes('src/data/influence360') ||
                  id.includes('src/data/grow360') ||
                  id.includes('src/data/setup360') ||
                  id.includes('src/data/secure360') ||
                  id.includes('src/data/life360') ||
                  id.includes('src/data/research360') ||
                  id.includes('src/data/build360') ||
                  id.includes('src/data/industry360') ||
                  id.includes('src/data/creatorNetworkSeoData')
                ) {
                  return 'data-pillars';
                }
                if (id.includes('src/pages/legal/')) {
                  return 'pages-legal';
                }
                if (
                  id.includes('src/pages/BuildPage') ||
                  id.includes('src/pages/SecurePage') ||
                  id.includes('src/pages/GrowPage') ||
                  id.includes('src/pages/InfluencePage') ||
                  id.includes('src/pages/SetupPage') ||
                  id.includes('src/pages/ResearchPage') ||
                  id.includes('src/pages/AutomatePage') ||
                  id.includes('src/pages/LifePage') ||
                  id.includes('src/pages/IndustryPage') ||
                  id.includes('src/pages/ProfessionPage')
                ) {
                  return 'pages-pillars';
                }
              },
            },
          },
    },
    server: {
      host: '0.0.0.0',
      port: 3000,
      allowedHosts: true as const,
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modifyâfile watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
