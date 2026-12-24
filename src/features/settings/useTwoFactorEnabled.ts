import { authApi } from '../../api/endpoints';
import { useLoaded } from '../../utils/useLoaded';

/** Whether to ask for an authenticator code. Without an answer, the server still asks for it. */
export function useTwoFactorEnabled(): boolean {
  return Boolean(useLoaded(authApi.getTwoFactorStatus, '').data?.enabled);
}
