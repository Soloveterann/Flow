/*
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/** Path (relative to the app base) of the generated training runtime. */
export const RUNTIME_PATH = 'assets/aistudio/f2l-flow_2_95888f9e.html';

/** IDs of the elements the shell copies out of the runtime document. */
export const RUNTIME_ENTRY_IDS = ['f2l-styles', 'f2l-seed-state', 'f2l-bundle', 'root'] as const;

/**
 * The generated runtime ships a fallback that registers an origin-root `/sw.js`,
 * which is outside this app's GitHub Pages scope. The build removes it (see
 * scripts/runtime-patches.ts) because the shell owns service-worker registration.
 */
export const ROOT_SW_FALLBACK = "if('serviceWorker' in navigator&&(location.protocol==='https:'||location.hostname==='localhost'||location.hostname==='127.0.0.1')){window.addEventListener('load',()=>{navigator.serviceWorker.getRegistration().then(reg=>{if(!reg)navigator.serviceWorker.register('/sw.js').catch(()=>{});}).catch(()=>{});});}";
