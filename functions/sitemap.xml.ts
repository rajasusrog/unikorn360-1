import { UNIKORN_FOUR_PRODUCTS } from '../src/data/productsData';
import {
  ReceptionistRuntimeEnv,
  resolveWorkerSupabaseConfig
} from '../src/lib/receptionistServerCore';
import { generateSitemapXml } from '../src/lib/sitemap';
import { BASE_SECURITY_HEADERS } from '../src/lib/securityPolicy';
import { buildSupabasePublicReadHeaders } from '../src/lib/supabaseRestAuth';
import type { ServiceCatalogItem, ServiceDivision } from '../src/types/database';

export async function onRequestGet(context: {
  request: Request;
  env: ReceptionistRuntimeEnv;
}): Promise<Response> {
  const { env } = context;
  const cfg = resolveWorkerSupabaseConfig(env);
  const readKey = cfg.publishableKey || cfg.privilegedKey;

  let divisions: ServiceDivision[] | undefined;
  let services: ServiceCatalogItem[] | undefined;

  if (cfg.isAuthConfigured && readKey) {
    try {
      const headers = buildSupabasePublicReadHeaders(cfg);

      const [divRes, svcRes] = await Promise.all([
        fetch(
          `${cfg.url}/rest/v1/service_divisions?select=id,name,slug,status,display_order,updated_at&status=eq.published&order=display_order.asc`,
          { method: 'GET', headers }
        ),
        fetch(
          `${cfg.url}/rest/v1/service_catalog?select=id,division_id,slug,status,display_order,updated_at&status=eq.published&order=display_order.asc`,
          { method: 'GET', headers }
        )
      ]);

      if (divRes.ok) {
        const divRows = (await divRes.json().catch(() => null)) as ServiceDivision[] | null;
        if (Array.isArray(divRows) && divRows.length > 0) {
          divisions = divRows;
        }
      }
      if (svcRes.ok) {
        const svcRows = (await svcRes.json().catch(() => null)) as ServiceCatalogItem[] | null;
        if (Array.isArray(svcRows)) {
          services = svcRows;
        }
      }
    } catch (err) {
      console.warn('Cloudflare /sitemap.xml Supabase fetch fell back to canonical seed:', err);
    }
  }

  const xml = generateSitemapXml({
    baseUrl: 'https://www.unikorn360.com',
    products: UNIKORN_FOUR_PRODUCTS,
    divisions,
    services
  });

  return new Response(xml, {
    status: 200,
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=1800, stale-while-revalidate=3600',
      ...BASE_SECURITY_HEADERS
    }
  });
}
