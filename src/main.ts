/*
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import './splash.css';
import {mountTrainingRuntime} from './runtime.ts';

const MINIMUM_SPLASH_MS = 700;
const SPLASH_EXIT_MS = 480;
const baseUrl = import.meta.env.BASE_URL;

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  const appBase = new URL(baseUrl, window.location.href);
  const workerUrl = new URL('sw.js', appBase);
  void navigator.serviceWorker.register(workerUrl, {scope: appBase.pathname}).catch(error => {
    console.warn('F2L Flow could not enable offline support.', error);
  });
}

const shellRoot = document.getElementById('shell-root')!;
const splash = document.getElementById('f2l-boot-splash');

function hideSplash(): void {
  if (!splash) return;
  splash.classList.add('is-leaving');
  splash.setAttribute('aria-hidden', 'true');
  window.setTimeout(() => splash.remove(), SPLASH_EXIT_MS);
}

function showStartupError(): void {
  const panel = document.createElement('div');
  panel.className = 'f2l-boot-error';
  panel.setAttribute('role', 'alert');
  panel.innerHTML = `
    <p class="f2l-boot-error-title">F2L Flow couldn’t start</p>
    <p class="f2l-boot-error-body">Reload the app to try loading the training experience again.</p>
    <button type="button" class="f2l-boot-error-button">Reload app</button>
  `;
  panel.querySelector('button')!.addEventListener('click', () => window.location.reload());
  shellRoot.appendChild(panel);
}

const minimumElapsed = new Promise(resolve => window.setTimeout(resolve, MINIMUM_SPLASH_MS));
const runtimeLoaded = mountTrainingRuntime(baseUrl).then(
  () => true,
  error => {
    console.error('F2L Flow could not load its bundled training runtime.', error);
    return false;
  },
);

void Promise.all([runtimeLoaded, minimumElapsed]).then(([ok]) => {
  if (!ok) showStartupError();
  hideSplash();
});
