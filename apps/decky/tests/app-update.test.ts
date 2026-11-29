import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import * as ui from '@patchhub/ui';

ui.setUiLanguage('en');

const require = createRequire(import.meta.url);
const output = ts.transpileModule(readFileSync(new URL('../src/app-update.tsx', import.meta.url), 'utf8'), {
  compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;
const clickEvent = { currentTarget: { ownerDocument: { defaultView: { performance: { timeOrigin: 456 } } } } };
const tick = () => new Promise(resolve => setImmediate(resolve));

function mount() {
  const values: any[] = [], controls: any[] = [], timers = new Map(), cleanups: any[] = [], requests: any[] = [], modals: any[] = [], toasts: any[] = [], navigations: string[] = [];
  let hook = 0, first = true, closed = 0;
  const native: Record<string, any> = {};
  for (const name of ['DialogButton', 'Field', 'PanelSection', 'PanelSectionRow']) native[name] = (props: any) => {
    controls.push({ name, props });
    if (name === 'DialogButton') props.ref?.(clickEvent.currentTarget);
    return React.createElement('div', {}, props.children);
  };
  native.showModal = (element: any) => { modals.push(element); return { Close() { closed++; } }; };
  const exports: Record<string, any> = {};
  const modules: Record<string, any> = {
    '@patchhub/ui': ui,
    '@decky/api': { callable: (method: string) => (...args: any[]) => new Promise((resolve, reject) => requests.push({ method, args, resolve, reject })), toaster: { toast(value: any) { toasts.push(value); } } },
    '@decky/ui': native, './route': { settingsRoutes: { about: '/settings' } },
    './app-update-view': { updateExecuting: (e: any) => ['preparing', 'applying'].includes(e?.state),
      updateProgressLabel: (e: any) => `${e.percent ?? 0}% · Preparing update` },
    react: { ...React,
      useState(initial: any) { const i = hook++; if (!(i in values)) values[i] = initial; return [values[i], (v: any) => { values[i] = v; }]; },
      useRef(initial: any) { const i = hook++; if (!(i in values)) values[i] = { current: initial }; return values[i]; },
      useEffect(effect: any) { if (first) cleanups.push(effect()); },
    },
  };
  native.Navigation = { Navigate(path: string) { navigations.push(path); }, NavigateToExternalWeb(path: string) { navigations.push(path); }, CloseSideMenus() {} };
  const schedule = (fn: any) => { const id = {}; timers.set(id, fn); return id; };
  runInNewContext(output, { exports, require: (id: string) => modules[id] ?? require(id), console, performance: { timeOrigin: 123 },
    setTimeout: schedule, clearTimeout: (id: any) => timers.delete(id), setInterval: schedule, clearInterval: (id: any) => timers.delete(id) });
  const render = () => { hook = 0; controls.length = 0; const html = renderToStaticMarkup(React.createElement(exports.AppUpdatePanel)); first = false; return html; };
  const button = (label: string) => controls.find(c => c.name === 'DialogButton' && (c.props.children?.props?.children ?? c.props.children) === label)!.props;
  return { render, button, requests, timers, modals, toasts, navigations, exports, closed: () => closed, cleanup: () => cleanups.forEach(fn => fn?.()) };
}

test('Bilingual fork does not check releases, claim notices or schedule update notifications', () => {
  const ui = mount();
  const stop = ui.exports.startAppUpdateNotifications();
  assert.equal(ui.requests.length, 0);
  assert.equal(ui.timers.size, 0);
  assert.equal(ui.toasts.length, 0);
  stop();
});

test('Fork releases open manually even if an old update candidate was cached', async () => {
  const ui = mount();
  assert.match(ui.render(), /Automatic app updates are disabled/);
  assert.equal(ui.requests.length, 1);
  assert.equal(ui.requests[0].method, 'get_app_update_status');
  ui.requests.shift().resolve({ state: 'available', current: '0.7.4', tag: 'v99.0.0' });
  await tick();
  const html = ui.render();
  assert.doesNotMatch(html, /Update to v99|Check for updates/);
  const button = ui.button('Open fork releases ↗');
  assert.equal(button.style.width, '100%');
  button.onClick();
  assert.deepEqual(ui.navigations, ['https://github.com/Mikaru0Mystic/PatchHub-English/releases']);
  assert.equal(ui.requests.length, 0);
  assert.equal(ui.modals.length, 0);
  ui.cleanup();
  assert.equal(ui.timers.size, 0);
});

test('unfinished updates retain recovery and avoid duplicate recovery requests', async () => {
  const ui = mount(); ui.render();
  ui.requests.shift().resolve({ state: 'idle', current: '0.7.4', needs_recovery: true });
  await tick(); ui.render();
  ui.button('Recover update').onClick();
  ui.button('Recover update').onClick();
  assert.equal(ui.requests.length, 1);
  assert.equal(ui.requests[0].method, 'recover_app_update');
  assert.match(ui.render(), /0%/);
  ui.requests.shift().resolve({ state: 'idle', execution: { state: 'applying', stage: 'recovering', percent: 80 } });
  await tick(); assert.match(ui.render(), /80%/);
  assert.equal(ui.modals.length, 0);
  const [id, timer] = [...ui.timers.entries()][0]; ui.timers.delete(id); void timer();
  assert.equal(ui.requests.length, 1);
  assert.equal(ui.requests[0].method, 'get_app_update_status');
  assert.equal(ui.timers.size, 0);
  ui.requests.shift().resolve({ state: 'idle', needs_recovery: false, execution: { state: 'completed' } });
  await tick(); assert.doesNotMatch(ui.render(), /Recover update/);
  ui.cleanup(); assert.equal(ui.timers.size, 0);
});

test('a completed request from an old Steam context does not keep the new client reloading', async () => {
  const ui = mount(); ui.render();
  ui.requests.shift().resolve({ state: 'idle', current: '0.7.4', execution: {
    state: 'completed', restart: 'requested', restart_context: 122,
  } });
  await tick(); assert.doesNotMatch(ui.render(), /Reloading the interface/);
  assert.ok(ui.button('Open fork releases ↗')); ui.cleanup();
});

test('reload failure retries only the UI reload', async () => {
  const ui = mount(); ui.render();
  ui.requests.shift().resolve({ state: 'idle', execution: {
    state: 'completed', restart: 'failed', restart_error: 'fixture',
  } });
  await tick(); ui.render(); ui.button('Reload interface').onClick(clickEvent);
  assert.equal(ui.requests[0].method, 'restart_app_update_client');
  assert.deepEqual(ui.requests[0].args, [456]); ui.cleanup();
});

test('reload indicator uses the rendering page context rather than SharedJSContext', async () => {
  const ui = mount(); ui.render();
  ui.requests.shift().resolve({ state: 'idle', execution: {
    state: 'completed', restart: 'requested', restart_context: 456,
  } });
  await tick(); assert.match(ui.render(), /Reloading the interface/);
  const [id, timer] = [...ui.timers.entries()][0]; ui.timers.delete(id); void timer();
  ui.requests.shift().resolve({ state: 'idle', execution: {
    state: 'completed', restart: 'requested', restart_context: 123,
  } });
  await tick(); assert.doesNotMatch(ui.render(), /Reloading the interface/);
  ui.cleanup();
});


test('fork update notice follows the selected Chinese interface language', () => {
  ui.setUiLanguage('zh');
  const view = mount();
  try {
    assert.match(view.render(), /双语版 1|请从此分支的发行页面/);
    assert.ok(view.button('打开分支发行版 ↗'));
  } finally { view.cleanup(); ui.setUiLanguage('en'); }
});
