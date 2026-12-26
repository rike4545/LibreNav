import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), 'utf8');

test('modal navigation surfaces share focus containment, Escape and restoration', async () => {
  const hook = await read('lib/useDialogFocus.ts');
  assert.match(hook, /querySelectorAll<HTMLElement>\(FOCUSABLE\)/);
  assert.match(hook, /event\.key === 'Escape'/);
  assert.match(hook, /event\.shiftKey/);
  assert.match(hook, /previousFocus\?\.isConnected/);

  for (const path of [
    'components/SettingsPanel.tsx',
    'components/LayersSheet.tsx',
    'components/ChargerCard.tsx',
    'components/ReportSheet.tsx'
  ]) {
    const source = await read(path);
    assert.match(source, /useDialogFocus/);
    assert.match(source, /role="dialog"/);
    assert.match(source, /aria-modal="true"/);
  }
});

test('global keyboard focus and reduced-motion preferences are supported', async () => {
  const css = await read('app/globals.css');
  assert.match(css, /:focus-visible/);
  assert.match(css, /prefers-reduced-motion:\s*reduce/);
  assert.match(css, /animation-duration:\s*0\.01ms/);
  assert.match(css, /transition-duration:\s*0\.01ms/);
});

test('service failures and transient status messages are announced', async () => {
  const search = await read('components/SearchPanel.tsx');
  const shell = await read('components/MapShell.tsx');
  assert.match(search, /role="alert"/);
  assert.match(search, /categoryError/);
  assert.match(shell, /aria-live="polite"/);
  assert.match(shell, /trafficUnavailable/);
  assert.match(shell, /elevationUnavailable/);
  assert.match(shell, /weatherUnavailable/);
});

test('compact controls keep their names and the near-turn banner follows the theme', async () => {
  const shell = await read('components/MapShell.tsx');
  const nav = await read('components/NavPanel.tsx');
  // Phone-width trip actions are icons only, so the name has to come from here.
  assert.match(shell, /function IconButton[\s\S]*?aria-label=\{label\}/);
  assert.match(shell, /aria-expanded=\{tripDetailsOpen\}/);
  // An out-of-range trip must not wait behind the Details button.
  assert.match(shell, /tripDetailsOpen \|\| \(range && !range\.reachable\)/);
  // A dark banner under the light theme's dark text was unreadable.
  assert.match(nav, /bg-sky-100[^']*dark:bg-sky-950/);
  assert.match(nav, /line-clamp-2/);
});
