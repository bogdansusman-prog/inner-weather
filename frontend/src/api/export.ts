import { ApiError, getToken } from './client';

// Descarca un fisier de la server. Nu merge cu un simplu link, pentru ca trebuie trimis si token-ul:
// il cerem cu fetch, il primim ca "blob" (fisier in memorie) si il salvam printr-un link temporar.
async function downloadFile(path: string, fileName: string) {
  const token = getToken();
  let res: Response;
  try {
    res = await fetch(`/api${path}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
  } catch {
    throw new ApiError(0, 'Cannot reach the server');
  }
  if (!res.ok) throw new ApiError(res.status, res.statusText);

  const url = URL.createObjectURL(await res.blob());
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  // browserul a pornit descarcarea; eliberam memoria putin dupa
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// raportul PDF: check-in-urile din ultimele 30 de zile, de citit sau de aratat cuiva
export function downloadReport() {
  return downloadFile('/export/pdf', 'inner-weather-report.pdf');
}

// GDPR: absolut tot ce stie serverul despre cont (check-in-uri, chestionare, jurnal), intr-un JSON
export function downloadAllData() {
  return downloadFile('/me/export', 'inner-weather-data.json');
}