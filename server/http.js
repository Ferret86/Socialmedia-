/** Kleiner fetch-Wrapper mit verständlichen Fehlermeldungen der Plattform-APIs. */
export async function requestRaw(url, { method = 'GET', headers = {}, json, form, body, ...rest } = {}) {
  const h = { ...headers };
  let b = body;
  if (json !== undefined) {
    h['Content-Type'] = 'application/json; charset=UTF-8';
    b = JSON.stringify(json);
  }
  if (form) {
    h['Content-Type'] = 'application/x-www-form-urlencoded';
    b = new URLSearchParams(form).toString();
  }
  const res = await fetch(url, { method, headers: h, body: b, ...rest });
  const text = await res.text();
  let data;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }
  const tiktokError = data?.error && typeof data.error === 'object' && data.error.code && data.error.code !== 'ok';
  if (!res.ok || tiktokError) {
    const err = new Error(extractError(data) || `${res.status} ${res.statusText}`);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return { data, res };
}

export async function request(url, opts) {
  return (await requestRaw(url, opts)).data;
}

function extractError(d) {
  if (!d) return null;
  if (typeof d === 'string') return d.slice(0, 300);
  return (
    d.error?.message ||
    d.error?.errors?.[0]?.message ||
    d.error_description ||
    d.error_message ||
    d.message ||
    (typeof d.error === 'string' ? d.error : null)
  );
}

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
