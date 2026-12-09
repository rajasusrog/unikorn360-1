import {
  ReceptionistRuntimeEnv,
  resolveWorkerSupabaseConfig
} from '../../../src/lib/receptionistServerCore';
import {
  buildApiCorsHeaders,
  checkEdgeRateLimit,
  getEdgeClientIp,
  jsonApiResponse
} from '../../_lib/edgeSecurity';
import { buildSupabasePublicReadHeaders } from '../../../src/lib/supabaseRestAuth';

export function onRequestOptions(context: { request: Request }): Response {
  return new Response(null, {
    status: 204,
    headers: {
      ...buildApiCorsHeaders(context.request, 'GET, HEAD, OPTIONS'),
      'Access-Control-Max-Age': '86400'
    }
  });
}

export async function onRequestGet(context: {
  request: Request;
  env: ReceptionistRuntimeEnv;
}): Promise<Response> {
  const { request, env } = context;
  const cors = buildApiCorsHeaders(request, 'GET, HEAD, OPTIONS');

  const clientIp = getEdgeClientIp(request);
  const rate = await checkEdgeRateLimit(env, `catalog:${clientIp}`, 90, 60_000);
  if (!rate.allowed) {
    return jsonApiResponse(
      {
        error: 'Too many catalog requests. Please wait a moment and try again.',
        code: 'RATE_LIMITED',
        retryAfterSeconds: rate.retryAfterSeconds
      },
      429,
      { ...cors, 'Retry-After': String(rate.retryAfterSeconds) }
    );
  }

  const cfg = resolveWorkerSupabaseConfig(env);
  const readKey = cfg.publishableKey || cfg.privilegedKey;
  if (!cfg.isAuthConfigured || !readKey) {
    return jsonApiResponse(
      {
        error: 'The service catalogue database connection is currently unavailable.',
        code: 'CATALOGUE_UNAVAILABLE'
      },
      503,
      cors
    );
  }

  try {
    const headers = buildSupabasePublicReadHeaders(cfg);

    const [divRes, svcRes, relRes] = await Promise.all([
      fetch(
        `${cfg.url}/rest/v1/service_divisions?select=*&status=eq.published&order=display_order.asc`,
        { method: 'GET', headers }
      ),
      fetch(
        `${cfg.url}/rest/v1/service_catalog?select=*&status=eq.published&order=display_order.asc`,
        { method: 'GET', headers }
      ),
      fetch(
        `${cfg.url}/rest/v1/service_relations?select=*&order=display_order.asc`,
        { method: 'GET', headers }
      )
    ]);

    if (!divRes.ok || !svcRes.ok) {
      return jsonApiResponse(
        {
          error: 'Failed to load published service catalogue.',
          code: 'CATALOGUE_FETCH_FAILED'
        },
        502,
        cors
      );
    }

    const rawDivisions = (await divRes.json().catch(() => [])) as Array<Record<string, any>>;
    const rawServices = (await svcRes.json().catch(() => [])) as Array<Record<string, any>>;
    const rawRelations = relRes.ok
      ? ((await relRes.json().catch(() => [])) as Array<Record<string, any>>)
      : [];

    const publishedDivisions = rawDivisions
      .filter((d) => d.status === 'published')
      .sort((a, b) => (a.display_order || 0) - (b.display_order || 0));

    const publishedDivisionIds = new Set(publishedDivisions.map((d) => d.id));

    const publishedServices = rawServices
      .filter((s) => s.status === 'published' && publishedDivisionIds.has(s.division_id))
      .sort((a, b) => (a.display_order || 0) - (b.display_order || 0));

    const publishedServiceIds = new Set(publishedServices.map((s) => s.id));
    const countByDivision = new Map<string, number>();
    for (const svc of publishedServices) {
      countByDivision.set(svc.division_id, (countByDivision.get(svc.division_id) || 0) + 1);
    }

    const enrichedDivisions = publishedDivisions.map((div) => ({
      ...div,
      published_service_count: countByDivision.get(div.id) || 0
    }));

    const safeRelations = rawRelations.filter(
      (r) => publishedServiceIds.has(r.service_id) && publishedServiceIds.has(r.related_service_id)
    );

    return jsonApiResponse(
      {
        divisions: enrichedDivisions,
        services: publishedServices,
        relations: safeRelations,
        totalPublishedServices: publishedServices.length
      },
      200,
      {
        ...cors,
        'Cache-Control': 'public, max-age=60, stale-while-revalidate=300'
      }
    );
  } catch (err) {
    console.error('Cloudflare Worker GET /api/catalog/published error:', err);
    return jsonApiResponse(
      {
        error: 'Unable to load the published service catalogue.',
        code: 'CATALOGUE_ERROR'
      },
      500,
      cors
    );
  }
}
