import { jsonApiResponse } from '../../_lib/edgeSecurity';
import { CREATOR_CATEGORIES, CREATOR_DISTRICTS } from '../../../src/lib/creatorShared';

export function onRequestGet(): Response {
  return jsonApiResponse(
    {
      status: 'ok',
      categories: [...CREATOR_CATEGORIES],
      districts: [...CREATOR_DISTRICTS]
    },
    200,
    { 'Cache-Control': 'public, max-age=300, stale-while-revalidate=600' }
  );
}
