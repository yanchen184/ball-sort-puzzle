const fs = require('fs');
const path = require('path');

const workflow = (name) =>
  fs.readFileSync(path.join(__dirname, '../../.github/workflows', name), 'utf8');

const triggers = (yaml) => {
  const block = yaml.split(/^on:\s*$/m)[1].split(/^\S/m)[0];
  return [...block.matchAll(/^ {2}(\w+):/gm)].map(([, name]) => name);
};

describe('DELIVERY 部署不會自動覆蓋 gh-pages', () => {
  test('DELIVERY-1 deploy.yml 只能手動觸發，且需輸入確認字串', () => {
    const yaml = workflow('deploy.yml');
    expect(triggers(yaml)).toEqual(['workflow_dispatch']);
    expect(yaml).toMatch(/^\s+if: inputs\.confirm == 'overwrite-gh-pages'$/m);
  });

  test('DELIVERY-2 ci.yml 只在 pull request 執行，不寫入 gh-pages', () => {
    const yaml = workflow('ci.yml');
    expect(triggers(yaml)).toEqual(['pull_request']);
    expect(yaml).not.toMatch(/gh-pages/);
    expect(yaml).toMatch(/^permissions:\s*\n\s+contents: read$/m);
  });
});
