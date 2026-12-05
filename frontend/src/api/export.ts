import { ApiError, getToken } from './client';

// Descarca raportul PDF. Nu merge cu un simplu link, pentru ca trebuie trimis si token-ul:
// il cerem cu fetch, il primim ca "blob" (fisier in memorie) si il salvam printr-un link temporar.
export async function downloadReport() {
  const token = getToken();
  let res: Response;
  try {
    res = await fetch('/api/export/pdf', {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
  } catch {
    throw new ApiError(0, 'Cannot reach the server');
  }
  if (!res.ok) throw new ApiError(res.status, res.statusText);

  const url = URL.createObjectURL(await res.blob());
  const link = document.createElement('a');
  link.href = url;
  link.download = 'inner-weather-report.pdf';
  document.body.appendChild(link);
  link.click();
  link.remove();
  // browserul a pornit descarcarea; eliberam memoria putin dupa
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
