const fs = require('fs');
const path = require('path');

const workflow = (name) =>
  fs.readFileSync(path.join(__dirname, '../../.github/workflows', name), 'utf8');

const triggers = (yaml) => {
  const block = yaml.split(/^on:\s*$/m)[1].split(/^\S/m)[0];
  return [...block.matchAll(/^ {2}(\w+):/gm)].map(([, name]) => name);
};

describe('DELIVERY 部署到 Cloudflare，PR 只檢查', () => {
  test('DELIVERY-1 deploy.yml 在推上 main 或手動觸發時，測試、建置後才用 wrangler 部署並驗證', () => {
    const yaml = workflow('deploy.yml');
    expect(triggers(yaml)).toEqual(['push', 'workflow_dispatch']);
    expect(yaml).toMatch(/^\s+branches: \[main\]$/m);
    expect(yaml).not.toMatch(/gh-pages/);
    const order = ['npm test', 'npm run test:server', 'npm run build', 'cloudflare/wrangler-action', '$SITE_URL/api/me'].map((step) => yaml.indexOf(step));
    expect(order.every((index) => index > 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
  });

  test('DELIVERY-2 ci.yml 只在 pull request 執行，不寫入 gh-pages', () => {
    const yaml = workflow('ci.yml');
    expect(triggers(yaml)).toEqual(['pull_request']);
    expect(yaml).not.toMatch(/gh-pages/);
    expect(yaml).toMatch(/^permissions:\s*\n\s+contents: read$/m);
  });
});
