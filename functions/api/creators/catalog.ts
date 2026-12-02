import { jsonApiResponse } from '../../_lib/edgeSecurity';

export function onRequestGet(): Response {
  return jsonApiResponse(
    {
      status: 'ok',
      categories: [
        'Food & Culinary',
        'Travel & Staycations',
        'Technology & Gadgets',
        'Fashion & Apparel',
        'Business & MSME'
      ],
      districts: ['Chennai', 'Coimbatore', 'Madurai', 'Salem', 'Tirupathur', 'Vellore']
    },
    200,
    { 'Cache-Control': 'public, max-age=300, stale-while-revalidate=600' }
  );
}
