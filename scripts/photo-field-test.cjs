// Exercise the actual component's asynchronous selection handler without a server
// or live Supabase writes. Deferred resizes reproduce phone-photo races.
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');

function harness() {
  const jobs = [], changes = [], effects = [];
  const jsx = (type, props) => ({type, props});
  const exports = {};
  const context = {
    exports,
    require(name) {
      if (name === 'react') return {
        useRef: value => ({current: value}),
        useState: value => [value, () => {}],
        useEffect: effect => effects.push(effect),
      };
      if (name === 'react/jsx-runtime') return {jsx, jsxs: jsx};
      if (name === '@/lib/image-client') return {shrinkImage: file => new Promise((resolve, reject) => jobs.push({file, resolve, reject}))};
      throw Error(name);
    },
    URL: {createObjectURL: () => 'blob:prepared', revokeObjectURL() {}},
    DataTransfer: class {
      files = [];
      items = {add: file => this.files.push(file)};
    },
  };
  const source = ts.transpileModule(readFileSync('src/components/PhotoField.tsx', 'utf8'), {
    compilerOptions: {module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022},
  }).outputText;
  vm.runInNewContext(source, context);
  const tree = exports.default({name: 'photo', label: 'Food', onProcessingChange: value => changes.push(value)});
  function find(node) {
    if (!node || typeof node !== 'object') return;
    if (node.type === 'input') return node;
    for (const child of [node.props?.children].flat(Infinity)) {const found = find(child); if (found) return found;}
  }
  const input = {files: [], value: 'photo.jpg'};
  const select = file => {input.files = file ? [file] : []; return find(tree).props.onChange({currentTarget: input});};
  const cleanups = effects.map(effect => effect());
  return {jobs, changes, input, select, unmount: () => cleanups.forEach(fn => fn?.())};
}
const file = name => ({name, type: 'image/jpeg', size: 100});

test('slow old resize cannot replace the latest selection or clear its busy state', async () => {
  const h = harness();
  const first = h.select(file('old')), second = h.select(file('new'));
  h.jobs[0].resolve(file('old-prepared')); await first;
  assert.equal(h.input.files[0].name, 'new');
  assert.equal(h.changes.at(-1), true);
  h.jobs[1].resolve(file('new-prepared')); await second;
  assert.equal(h.input.files[0].name, 'new-prepared');
  assert.equal(h.changes.at(-1), false);
});
test('clearing the field invalidates in-flight preparation', async () => {
  const h = harness(), pending = h.select(file('old'));
  await h.select(null); h.jobs[0].resolve(file('old-prepared')); await pending;
  assert.equal(h.input.files.length, 0); assert.equal(h.changes.at(-1), false);
});
test('failed preparation clears the file and releases the save guard', async () => {
  const h = harness(), pending = h.select(file('bad'));
  h.jobs[0].reject(Error('decode failed')); await pending;
  assert.equal(h.input.value, ''); assert.equal(h.changes.at(-1), false);
});
test('oversized prepared photo is rejected before upload', async () => {
  const h = harness(), pending = h.select(file('large'));
  h.jobs[0].resolve({...file('large'), size: 6 * 1024 * 1024}); await pending;
  assert.equal(h.input.value, ''); assert.equal(h.changes.at(-1), false);
});
test('unmounted component does not write back a pending resize', async () => {
  const h = harness(), pending = h.select(file('original'));
  h.unmount(); h.jobs[0].resolve(file('prepared')); await pending;
  assert.equal(h.input.files[0].name, 'original'); assert.equal(h.changes.at(-1), false);
});
