import assert from 'node:assert/strict';
import { describe, it, mock } from 'node:test';
import { createApp, handleAccountRequest } from '../src/api.js';
import { createLobbyVerifier } from '../src/lobbyTicket.js';
import { PlayerStore, decodeAccount, encodeAccount, forwardToPlayer } from '../src/worker.js';
import { solve } from '../../tests/lobby/solver.mjs';
import { ISSUER, claims, createSigner } from './tickets.js';

const GAME_ORIGIN = 'http://localhost:3174';
const signer = await createSigner();

function memoryStorage() {
  const data = new Map();
  return { data, get: async (key) => structuredClone(data.get(key)), put: async (key, value) => void data.set(key, structuredClone(value)) };
}

/** 與 dev/localServer.mjs 相同的組裝：每個帳號一份儲存。now 可由測試推進。 */
function setup() {
  const stores = new Map();
  const clock = { now: 1_000_000 };
  let ids = 0;
  const storeFor = (id) => stores.get(id) ?? stores.set(id, memoryStorage()).get(id);
  const app = createApp({
    verify: createLobbyVerifier({ origin: ISSUER, fetcher: async () => ({ ok: true, json: async () => ({ keys: [signer.jwk] }) }) }),
    allowedOrigins: [GAME_ORIGIN],
    dispatch: (account, request) =>
      handleAccountRequest(account, request, storeFor(account.id), { now: () => clock.now, newId: () => `puzzle-${++ids}` }),
  });
  return { app, stores, clock };
}

async function call(app, path, { ticket, method = 'GET', body, origin = GAME_ORIGIN, headers = {} } = {}) {
  const init = { method, headers: { ...headers } };
  if (origin) init.headers.origin = origin;
  if (ticket) init.headers.authorization = `Bearer ${typeof ticket === 'function' ? await ticket() : ticket}`;
  if (body !== undefined) init.body = typeof body === 'string' ? body : JSON.stringify(body);
  const response = await app(new Request(`http://api.test${path}`, init));
  return { status: response.status, headers: response.headers, body: response.status === 204 ? null : await response.json() };
}

const post = (app, path, ticket, body) => call(app, path, { ticket, method: 'POST', body });
const ticketFor = (sub, name, extra = {}) => signer.sign(claims({ sub, name, ...extra }));
/** 每次呼叫都向測試大廳取一張新票證，跟前端每個請求取新票一樣。 */
const player = (sub, name) => () => ticketFor(sub, name);

const firstLegalMove = (tubes) => {
  for (let from = 0; from < tubes.length; from += 1) {
    for (let to = 0; to < tubes.length; to += 1) {
      if (from !== to && tubes[from].length > 0 && tubes[to].length < 4 && (tubes[to].length === 0 || tubes[to][0] === tubes[from][0])) {
        return { from, to };
      }
    }
  }
  throw new Error('沒有合法的一步');
};

describe('API 身分', () => {
  it('缺票、錯票回 401 與原因', async () => {
    const { app } = setup();
    const missing = await call(app, '/api/me');
    assert.equal(missing.status, 401);
    assert.equal(missing.body.error, '缺少大廳票證');
    const garbage = await call(app, '/api/me', { ticket: 'garbage' });
    assert.deepEqual([garbage.status, garbage.body.error], [401, '票證格式錯誤']);
    const otherGame = await call(app, '/api/me', { ticket: await ticketFor('user-a', '阿明', { aud: 'reversi' }) });
    assert.deepEqual([otherGame.status, otherGame.body.error], [401, '票證不是給這款遊戲的']);
  });

  it('名稱只取票證，請求帶的名稱與帳號不採用', async () => {
    const { app, stores } = setup();
    const ticket = player('user-a', '阿明');
    const me = await call(app, '/api/me', { ticket });
    assert.equal(me.status, 200);
    assert.deepEqual(me.body, { player: { id: 'user-a', name: '阿明' }, stats: { played: 0, solved: 0, best: {} }, puzzle: null });

    const started = await post(app, '/api/puzzles', ticket, { difficulty: 'BEGINNER', name: '冒名', id: 'user-b', account: { id: 'user-b' } });
    assert.deepEqual(started.body.player, { id: 'user-a', name: '阿明' });
    assert.deepEqual([...stores.keys()], ['user-a']);
  });

  it('B 拿 A 的盤面 id 倒球或復原都被拒，A 的盤面不變', async () => {
    const { app } = setup();
    const a = player('user-a', '阿明');
    const b = player('user-b', '小美');
    const { body: aStart } = await post(app, '/api/puzzles', a, { difficulty: 'BEGINNER' });
    const move = firstLegalMove(aStart.puzzle.tubes);

    const moveAsB = await post(app, '/api/puzzles/current/moves', b, { puzzleId: aStart.puzzle.id, ...move });
    assert.deepEqual([moveAsB.status, moveAsB.body.error], [409, '這局已不存在或已被取代']);
    const undoAsB = await post(app, '/api/puzzles/current/undo', b, { puzzleId: aStart.puzzle.id });
    assert.equal(undoAsB.status, 409);

    const after = await call(app, '/api/me', { ticket: a });
    assert.deepEqual(after.body.puzzle, aStart.puzzle);
    assert.equal(after.body.stats.played, 0);
  });
});

describe('API 一次性票證', () => {
  it('同一張票證第二次使用回 401，帳號資料不變', async () => {
    const { app } = setup();
    const ticket = await ticketFor('user-a', '阿明');
    const first = await post(app, '/api/puzzles', ticket, { difficulty: 'BEGINNER' });
    assert.equal(first.status, 200);
    const replay = await post(app, '/api/puzzles', ticket, { difficulty: 'EASY' });
    assert.deepEqual([replay.status, replay.body.error], [401, '票證已使用過']);
    const after = await call(app, '/api/me', { ticket: player('user-a', '阿明') });
    assert.deepEqual(after.body.puzzle, first.body.puzzle);
    assert.equal(after.body.stats.played, 0);
  });

  it('請求失敗（400）也算用掉這張票', async () => {
    const { app } = setup();
    const ticket = await ticketFor('user-a', '阿明');
    assert.equal((await post(app, '/api/puzzles', ticket, { difficulty: 'GOD' })).status, 400);
    assert.equal((await call(app, '/api/me', { ticket })).status, 401);
  });

  it('已過期票證的使用紀錄會清掉，不會一直累積', async () => {
    const { app, stores, clock } = setup();
    clock.now = Date.now();
    await call(app, '/api/me', { ticket: await ticketFor('user-a', '阿明') });
    await call(app, '/api/me', { ticket: await ticketFor('user-a', '阿明') });
    assert.equal(Object.keys(stores.get('user-a').data.get('usedTickets')).length, 2);
    clock.now += 10 * 60 * 1000; // 儲存端時間往後 10 分鐘，前兩張票證（5 分鐘期限）已過期
    await call(app, '/api/me', { ticket: await ticketFor('user-a', '阿明') });
    assert.equal(Object.keys(stores.get('user-a').data.get('usedTickets')).length, 1);
  });
});

describe('API 盤面', () => {
  it('開局、倒到完成，戰績與最佳紀錄更新；完成後再倒回 409', async () => {
    const { app, clock } = setup();
    const ticket = player('user-a', '阿明');
    let { body } = await post(app, '/api/puzzles', ticket, { difficulty: 'BEGINNER' });
    const puzzleId = body.puzzle.id;
    const path = solve(body.puzzle.tubes);
    for (const move of path) {
      clock.now += 1_000;
      const response = await post(app, '/api/puzzles/current/moves', ticket, { puzzleId, ...move });
      assert.equal(response.status, 200);
      body = response.body;
    }
    assert.equal(body.puzzle.status, 'solved');
    assert.deepEqual(body.puzzle.result, { moves: path.length, seconds: path.length });
    assert.deepEqual(body.stats, { played: 1, solved: 1, best: { BEGINNER: { moves: path.length, time: path.length } } });

    const again = await post(app, '/api/puzzles/current/moves', ticket, { puzzleId, from: 0, to: 1 });
    assert.deepEqual([again.status, again.body.error], [409, '這局已經完成']);
    assert.equal((await call(app, '/api/me', { ticket })).body.stats.played, 1);
  });

  it('復原一步後步數減一，盤面回到上一步', async () => {
    const { app } = setup();
    const ticket = player('user-a', '阿明');
    const { body: started } = await post(app, '/api/puzzles', ticket, { difficulty: 'BEGINNER' });
    const moved = await post(app, '/api/puzzles/current/moves', ticket, { puzzleId: started.puzzle.id, ...firstLegalMove(started.puzzle.tubes) });
    assert.equal(moved.body.puzzle.moveCount, 1);
    assert.equal(moved.body.puzzle.canUndo, true);
    const undone = await post(app, '/api/puzzles/current/undo', ticket, { puzzleId: started.puzzle.id });
    assert.deepEqual(undone.body.puzzle.tubes, started.puzzle.tubes);
    assert.equal(undone.body.puzzle.moveCount, 0);
    const nothing = await post(app, '/api/puzzles/current/undo', ticket, { puzzleId: started.puzzle.id });
    assert.deepEqual([nothing.status, nothing.body.error], [409, '沒有可以復原的步驟']);
  });

  it('不合法的一步回 400，盤面不變', async () => {
    const { app } = setup();
    const ticket = player('user-a', '阿明');
    const { body: started } = await post(app, '/api/puzzles', ticket, { difficulty: 'BEGINNER' });
    const empty = started.puzzle.tubes.findIndex((tube) => tube.length === 0);
    const bad = await post(app, '/api/puzzles/current/moves', ticket, { puzzleId: started.puzzle.id, from: empty, to: 0 });
    assert.deepEqual([bad.status, bad.body.error], [400, '這一步不能倒']);
    assert.deepEqual((await call(app, '/api/me', { ticket })).body.puzzle, started.puzzle);
  });

  it('未完成就開新局記一局未完成；舊盤面 id 失效', async () => {
    const { app } = setup();
    const ticket = player('user-a', '阿明');
    const first = await post(app, '/api/puzzles', ticket, { difficulty: 'BEGINNER' });
    const second = await post(app, '/api/puzzles', ticket, { difficulty: 'EASY' });
    assert.deepEqual(second.body.stats, { played: 1, solved: 0, best: {} });
    assert.equal(second.body.puzzle.difficulty, 'EASY');
    const stale = await post(app, '/api/puzzles/current/undo', ticket, { puzzleId: first.body.puzzle.id });
    assert.equal(stale.status, 409);
  });

  it('開局回傳 seed 與參考步數；帶 seed 重玩同一盤；題庫外的 seed 回 400', async () => {
    const { app } = setup();
    const ticket = player('user-a', '阿明');
    const first = (await post(app, '/api/puzzles', ticket, { difficulty: 'BEGINNER' })).body.puzzle;
    assert.ok(Number.isInteger(first.seed));
    assert.ok(Number.isInteger(first.par) && first.par > 0);
    const replay = (await post(app, '/api/puzzles', ticket, { difficulty: 'BEGINNER', seed: first.seed })).body.puzzle;
    assert.deepEqual([replay.seed, replay.par, replay.tubes], [first.seed, first.par, first.tubes]);
    const bad = await post(app, '/api/puzzles', ticket, { difficulty: 'BEGINNER', seed: 999999 });
    assert.deepEqual([bad.status, bad.body.error], [400, '題庫沒有這一題']);
  });

  it('錯誤輸入：難度、JSON、過大內容、未知路徑', async () => {
    const { app } = setup();
    const ticket = player('user-a', '阿明');
    const god = await post(app, '/api/puzzles', ticket, { difficulty: 'GOD' });
    assert.deepEqual([god.status, god.body.error], [400, '沒有這個難度']);
    const broken = await post(app, '/api/puzzles', ticket, '{bad');
    assert.deepEqual([broken.status, broken.body.error], [400, '請求內容不是有效的 JSON']);
    assert.equal((await post(app, '/api/puzzles', ticket, { difficulty: 'EASY', pad: 'x'.repeat(2000) })).status, 413);
    assert.equal((await call(app, '/api/nope', { ticket })).status, 404);
  });
});

describe('CORS', () => {
  it('允許的來源有 CORS 標頭；預檢回 204', async () => {
    const { app } = setup();
    const preflight = await call(app, '/api/me', { method: 'OPTIONS' });
    assert.equal(preflight.status, 204);
    assert.equal(preflight.headers.get('access-control-allow-origin'), GAME_ORIGIN);
    assert.match(preflight.headers.get('access-control-allow-headers'), /authorization/);
    const denied = await call(app, '/api/me', {});
    assert.equal(denied.headers.get('access-control-allow-origin'), GAME_ORIGIN);
  });

  it('不在白名單的來源回 403', async () => {
    const { app } = setup();
    const response = await call(app, '/api/me', { ticket: await ticketFor('user-a', '阿明'), origin: 'https://evil.test' });
    assert.deepEqual([response.status, response.body.error], [403, '來源網站不在允許清單']);
    assert.equal(response.headers.get('access-control-allow-origin'), null);
  });
});

describe('Worker 轉送', () => {
  it('只轉送驗證過的帳號，用戶端自帶的帳號標頭不會傳到 Durable Object', async () => {
    const fetch = mock.fn(async () => new Response('{}'));
    const idFromName = mock.fn((name) => `id:${name}`);
    const env = { PLAYERS: { idFromName, get: () => ({ fetch }) } };
    const request = new Request('http://api.test/api/puzzles', {
      method: 'POST',
      headers: { 'x-lobby-account': encodeAccount({ id: 'user-b', name: '冒名' }), authorization: 'Bearer secret', cookie: 'a=b' },
      body: JSON.stringify({ difficulty: 'EASY' }),
    });
    await forwardToPlayer(env, { id: 'user-a', name: '阿明', jti: 'ticket-1', exp: 2_000_000_000 }, request);

    assert.equal(idFromName.mock.calls[0].arguments[0], 'user-a');
    const forwarded = fetch.mock.calls[0].arguments[0];
    assert.deepEqual(decodeAccount(forwarded.headers.get('x-lobby-account')), { id: 'user-a', name: '阿明', jti: 'ticket-1', exp: 2_000_000_000 });
    assert.equal(forwarded.headers.get('authorization'), null);
    assert.equal(forwarded.headers.get('cookie'), null);
    assert.deepEqual(await forwarded.json(), { difficulty: 'EASY' });
  });

  it('Durable Object 以轉送的帳號（含中文暱稱）存取自己的資料', async () => {
    const storage = memoryStorage();
    const store = new PlayerStore({ storage });
    const account = { id: 'user-a', name: '阿明', jti: 'ticket-1', exp: Math.floor(Date.now() / 1000) + 300 };
    const request = () => new Request('http://api.test/api/me', { headers: { 'x-lobby-account': encodeAccount(account) } });
    const response = await store.fetch(request());
    const body = await response.json();
    assert.equal((await store.fetch(request())).status, 401);
    assert.deepEqual(body.player, { id: 'user-a', name: '阿明' });
    assert.equal(body.stats.played, 0);
    assert.deepEqual(storage.data.get('record').account, { id: 'user-a', name: '阿明' });
  });
});
