import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { serveMedia } from '../src/media.js';

const BODY = new Uint8Array(Array.from({ length: 100 }, (_, i) => i));
const assets = { fetch: async () => new Response(BODY, { headers: { 'content-type': 'video/mp4', etag: '"abc"' } }) };
const get = (range) => serveMedia(new Request('https://x/media/a.mp4', { headers: range ? { range } : {} }), assets);
const bytes = async (res) => [...new Uint8Array(await res.arrayBuffer())];

describe('serveMedia', () => {
  it('無 Range 回 200 全檔並宣告 Accept-Ranges', async () => {
    const res = await get();
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('accept-ranges'), 'bytes');
    assert.equal(res.headers.get('content-type'), 'video/mp4');
    assert.equal((await bytes(res)).length, 100);
  });

  it('bytes=10-19 回 206 與對應片段', async () => {
    const res = await get('bytes=10-19');
    assert.equal(res.status, 206);
    assert.equal(res.headers.get('content-range'), 'bytes 10-19/100');
    assert.equal(res.headers.get('content-length'), '10');
    assert.deepEqual(await bytes(res), [10, 11, 12, 13, 14, 15, 16, 17, 18, 19]);
  });

  it('開放結尾與尾端長度', async () => {
    assert.equal((await get('bytes=95-')).headers.get('content-range'), 'bytes 95-99/100');
    const tail = await get('bytes=-3');
    assert.equal(tail.headers.get('content-range'), 'bytes 97-99/100');
    assert.deepEqual(await bytes(tail), [97, 98, 99]);
  });

  it('結尾超出檔案時截到最後一個位元組', async () => {
    assert.equal((await get('bytes=90-500')).headers.get('content-range'), 'bytes 90-99/100');
  });

  it('起點超出檔案回 416', async () => {
    const res = await get('bytes=100-');
    assert.equal(res.status, 416);
    assert.equal(res.headers.get('content-range'), 'bytes */100');
  });

  it('看不懂的 Range 回 200 全檔', async () => {
    assert.equal((await get('bytes=1-2,5-6')).status, 200);
    assert.equal((await get('items=0-1')).status, 200);
  });

  it('資源不存在照原樣回傳', async () => {
    const res = await serveMedia(new Request('https://x/media/none.mp4', { headers: { range: 'bytes=0-1' } }),
      { fetch: async () => new Response('nf', { status: 404 }) });
    assert.equal(res.status, 404);
  });
});

describe('worker 路由', () => {
  it('/media/* 交給 serveMedia，回 206', async () => {
    const { default: worker } = await import('../src/worker.js');
    const res = await worker.fetch(new Request('https://x/media/a.mp4', { headers: { range: 'bytes=0-1' } }), { ASSETS: assets });
    assert.equal(res.status, 206);
    assert.deepEqual(await bytes(res), [0, 1]);
  });
});
