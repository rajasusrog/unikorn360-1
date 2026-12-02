import {
  buildStrictCorsHeaders,
  isAllowedApiOrigin
} from '../../../src/lib/securityPolicy';
import {
  fetchCentralBusinessKnowledge,
  ReceptionistRuntimeEnv
} from '../../../src/lib/receptionistServerCore';
import {
  checkEdgeRateLimit,
  getEdgeClientIp,
  jsonApiResponse
} from '../../_lib/edgeSecurity';

function getCorsHeaders(request?: Request): Record<string, string> {
  return buildStrictCorsHeaders(
    request?.headers.get('Origin') || null,
    'GET, HEAD, OPTIONS',
    'Content-Type, Authorization, X-Unikorn-Knowledge-Token'
  );
}

export function onRequestOptions(context?: { request?: Request }): Response {
  return new Response(null, {
    status: 204,
    headers: {
      ...getCorsHeaders(context?.request),
      'Access-Control-Max-Age': '86400'
    }
  });
}

async function handleKnowledgeRequest(
  context: {
    request: Request;
    env: ReceptionistRuntimeEnv;
  },
  headOnly: boolean
): Promise<Response> {
  const { request, env } = context;
  const corsHeaders = getCorsHeaders(request);

  const requiredToken = (env.KNOWLEDGE_API_TOKEN || '').trim();
  if (requiredToken) {
    const providedToken = (request.headers.get('X-Unikorn-Knowledge-Token') || '').trim();
    const requestOrigin = request.headers.get('Origin');
    if (!isAllowedApiOrigin(requestOrigin) && providedToken !== requiredToken) {
      return jsonApiResponse(
        {
          ok: false,
          error: 'Unauthorized knowledge API consumer.',
          code: 'FORBIDDEN'
        },
        403,
        { ...corsHeaders, 'Cache-Control': 'no-store' },
        headOnly
      );
    }
  }

  const clientIp = getEdgeClientIp(request);
  const rate = await checkEdgeRateLimit(env, `knowledge:${clientIp}`, 60, 60_000);
  if (!rate.allowed) {
    return jsonApiResponse(
      {
        ok: false,
        error: `Too many knowledge requests. Please wait ${rate.retryAfterSeconds} seconds and try again.`,
        code: 'RATE_LIMITED',
        retryAfterSeconds: rate.retryAfterSeconds
      },
      429,
      {
        ...corsHeaders,
        'Cache-Control': 'no-store',
        'Retry-After': String(rate.retryAfterSeconds)
      },
      headOnly
    );
  }

  try {
    const knowledge = await fetchCentralBusinessKnowledge(env);
    return jsonApiResponse(
      knowledge,
      200,
      {
        ...corsHeaders,
        'Cache-Control': 'private, max-age=300, stale-while-revalidate=600'
      },
      headOnly
    );
  } catch (err) {
    console.error('Cloudflare Worker /api/receptionist/knowledge error:', err);
    return jsonApiResponse(
      {
        ok: false,
        error: 'Unable to load UNIKORN360 central business knowledge right now.',
        code: 'KNOWLEDGE_UNAVAILABLE'
      },
      500,
      { ...corsHeaders, 'Cache-Control': 'no-store' },
      headOnly
    );
  }
}

export async function onRequestGet(context: {
  request: Request;
  env: ReceptionistRuntimeEnv;
}): Promise<Response> {
  return handleKnowledgeRequest(context, false);
}

export async function onRequestHead(context: {
  request: Request;
  env: ReceptionistRuntimeEnv;
}): Promise<Response> {
  return handleKnowledgeRequest(context, true);
}
