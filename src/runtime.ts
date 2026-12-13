/*
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {RUNTIME_ENTRY_IDS, RUNTIME_PATH} from './runtime-source.ts';

const RUNTIME_TIMEOUT_MS = 15000;

function waitForRuntimeRender(root: HTMLElement): Promise<void> {
  return new Promise((resolve, reject) => {
    if (root.childElementCount > 0) {
      resolve();
      return;
    }
    const observer = new MutationObserver(() => {
      if (root.childElementCount > 0) {
        window.clearTimeout(timeout);
        observer.disconnect();
        resolve();
      }
    });
    const timeout = window.setTimeout(() => {
      observer.disconnect();
      reject(new Error('The training app did not render in time.'));
    }, RUNTIME_TIMEOUT_MS);
    observer.observe(root, {childList: true});
  });
}

function copyScript(source: Element, id: string, textContent: string): HTMLScriptElement {
  const script = document.createElement('script');
  script.id = id;
  const type = source.getAttribute('type');
  if (type) script.type = type;
  script.textContent = textContent;
  return script;
}

let mountPromise: Promise<void> | undefined;

/** Fetches the generated training runtime and mounts it into `#root`. */
export function mountTrainingRuntime(baseUrl: string): Promise<void> {
  mountPromise ??= (async () => {
    const controller = new AbortController();
    const fetchTimeout = window.setTimeout(() => controller.abort(), RUNTIME_TIMEOUT_MS);
    let response: Response;
    try {
      response = await fetch(`${baseUrl}${RUNTIME_PATH}`, {signal: controller.signal});
    } finally {
      window.clearTimeout(fetchTimeout);
    }
    if (!response.ok) {
      throw new Error(`Training runtime request failed (${response.status}).`);
    }

    const runtimeDocument = new DOMParser().parseFromString(await response.text(), 'text/html');
    if (RUNTIME_ENTRY_IDS.some(id => !runtimeDocument.getElementById(id))) {
      throw new Error('The bundled training runtime is missing a required entry point.');
    }
    const sourceStyles = runtimeDocument.getElementById('f2l-styles')!;
    const sourceSeed = runtimeDocument.getElementById('f2l-seed-state')!;
    const sourceBundle = runtimeDocument.getElementById('f2l-bundle')!;

    const runtimeRoot = document.getElementById('root');
    if (!runtimeRoot) {
      throw new Error('The training app mount point is missing.');
    }

    const runtimeStyles = document.createElement('style');
    runtimeStyles.id = 'f2l-runtime-styles';
    runtimeStyles.textContent = sourceStyles.textContent;
    document.head.appendChild(runtimeStyles);

    document.head.appendChild(copyScript(sourceSeed, 'f2l-runtime-seed', sourceSeed.textContent ?? ''));

    const runtimeScript = copyScript(sourceBundle, 'f2l-runtime-script', sourceBundle.textContent ?? '');
    if (runtimeScript.type === 'module') {
      await new Promise<void>((resolve, reject) => {
        runtimeScript.addEventListener('load', () => resolve(), {once: true});
        runtimeScript.addEventListener('error', () => reject(new Error('The training runtime could not start.')), {once: true});
        document.body.appendChild(runtimeScript);
      });
    } else {
      document.body.appendChild(runtimeScript);
    }

    await waitForRuntimeRender(runtimeRoot);
    runtimeRoot.setAttribute('data-f2l-runtime-mounted', 'true');
  })();
  return mountPromise;
}
