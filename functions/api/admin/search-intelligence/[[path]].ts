import {
  handleSearchIntelligenceRequest,
  SearchIntelligenceEnv
} from '../../../../src/lib/searchIntelligenceServer';

export const onRequest = async (context: {
  request: Request;
  env: SearchIntelligenceEnv;
}) => {
  return handleSearchIntelligenceRequest(context.request, context.env);
};
