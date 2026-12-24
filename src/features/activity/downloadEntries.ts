import { reportRejectedRequest } from '../../api/client';
import { transactionsApi, type TransactionFilterQuery } from '../../api/endpoints';
import type { LanguageCode } from '../../api/types';

/** The server's own explanation, or the given message when it sent none. */
async function failureMessage(response: Response, otherwise: string): Promise<string> {
  try {
    const payload = (await response.json()) as { detail?: string; error?: string };
    return payload.detail || payload.error || otherwise;
  } catch {
    return otherwise;
  }
}

/** Downloads every entry that matches the filters as a CSV file in the given language. */
export async function downloadEntries(
  filters: TransactionFilterQuery,
  language: LanguageCode,
  failedMessage: string
): Promise<void> {
  // The server refuses a file whose number of entries is not the one it was asked for.
  const { count } = await transactionsApi.getExportCount(filters);
  const response = await fetch(transactionsApi.buildExportUrl(filters, language, count), {
    method: 'GET',
    credentials: 'same-origin',
    headers: { 'Accept-Language': language },
  });
  if (!response.ok) {
    if (response.status === 403) reportRejectedRequest();
    throw new Error(await failureMessage(response, failedMessage));
  }
  if (!response.headers.get('content-type')?.startsWith('text/csv')) {
    throw new Error(failedMessage);
  }

  const fileUrl = URL.createObjectURL(await response.blob());
  const link = document.createElement('a');
  link.href = fileUrl;
  link.download = `penny-activity-${language}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(fileUrl);
}
