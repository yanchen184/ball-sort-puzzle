/**
 * /media/* 的影片檔：Cloudflare 靜態資源不處理 Range（一律回 200 全檔），
 * 瀏覽器拖動進度條需要 206，所以由 Worker 取出資源後依 Range 切片。只支援單一範圍。
 */
const SINGLE_RANGE = /^bytes=(\d*)-(\d*)$/;

function parseRange(header, size) {
  const match = SINGLE_RANGE.exec(header ?? '');
  if (!match || (match[1] === '' && match[2] === '')) return null;
  if (match[1] === '') {
    const length = Math.min(Number(match[2]), size);
    return { start: size - length, end: size - 1 };
  }
  const start = Number(match[1]);
  const end = match[2] === '' ? size - 1 : Math.min(Number(match[2]), size - 1);
  return { start, end };
}

export async function serveMedia(request, assets) {
  const asset = await assets.fetch(request);
  if (!asset.ok) return asset;
  const headers = new Headers(asset.headers);
  headers.set('accept-ranges', 'bytes');
  const rangeHeader = request.headers.get('range');
  if (!rangeHeader) return new Response(asset.body, { status: 200, headers });

  const body = await asset.arrayBuffer();
  const size = body.byteLength;
  const range = parseRange(rangeHeader, size);
  if (!range) return new Response(body, { status: 200, headers });
  if (range.start >= size || range.start > range.end) {
    headers.set('content-range', `bytes */${size}`);
    headers.delete('content-length');
    return new Response(null, { status: 416, headers });
  }
  headers.set('content-range', `bytes ${range.start}-${range.end}/${size}`);
  headers.set('content-length', String(range.end - range.start + 1));
  return new Response(body.slice(range.start, range.end + 1), { status: 206, headers });
}
