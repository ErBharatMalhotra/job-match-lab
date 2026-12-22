import { handleAccountRequest } from '../../server/account-api.js';

export function onRequest(context) {
  return handleAccountRequest(context.request, context.env);
}
