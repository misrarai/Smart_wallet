// Smart Wallet for Windows: the app's web build (desktop/app) in its own window.
// Files are served from a private app:// origin, so the app's data
// (database, account) is kept in this app's profile, works offline and needs
// no browser or server.
const { app, BrowserWindow, Menu, net, protocol, shell } = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const SCHEME = 'app';
const HOST = 'smart-wallet';
const APP_DIR = path.join(__dirname, 'app');
const START_URL = `${SCHEME}://${HOST}/`;

// Testing only: SMART_WALLET_PROFILE points the app at a throwaway data folder.
if (process.env.SMART_WALLET_PROFILE) app.setPath('userData', process.env.SMART_WALLET_PROFILE);

// The database allows one window at a time: a second launch focuses the first.
if (!app.requestSingleInstanceLock()) {
  app.quit();
  process.exit(0);
}

protocol.registerSchemesAsPrivileged([
  { scheme: SCHEME, privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true, corsEnabled: true } },
]);

// SQLite in the browser engine needs a cross-origin isolated page.
const ISOLATION_HEADERS = {
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Embedder-Policy': 'require-corp',
  'Cross-Origin-Resource-Policy': 'same-origin',
};

/** Maps an app:// URL to a file inside APP_DIR; unknown paths get index.html (client-side routes). */
function resolveFile(requestUrl) {
  const { pathname } = new URL(requestUrl);
  const relative = decodeURIComponent(pathname).replace(/^\/+/, '');
  const candidate = path.normalize(path.join(APP_DIR, relative));
  if (!candidate.startsWith(APP_DIR)) return null; // no escaping the app folder
  try {
    if (fs.statSync(candidate).isFile()) return candidate;
  } catch {
    // not a file: fall through to the app shell
  }
  return path.join(APP_DIR, 'index.html');
}

async function serve(request) {
  const file = resolveFile(request.url);
  if (!file) return new Response('Not found', { status: 404 });
  const res = await net.fetch(pathToFileURL(file).toString());
  const headers = new Headers(res.headers);
  for (const [k, v] of Object.entries(ISOLATION_HEADERS)) headers.set(k, v);
  if (file.endsWith('.wasm')) headers.set('Content-Type', 'application/wasm');
  return new Response(res.body, { status: res.status, headers });
}

let win = null;

function createWindow() {
  win = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 380,
    minHeight: 600,
    title: 'Smart Wallet',
    icon: path.join(__dirname, 'build', 'icon.png'),
    backgroundColor: '#F4F7FC',
    show: false,
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true, spellcheck: false },
  });
  win.once('ready-to-show', () => win.show());

  // Stay inside the app; real web links open in the default browser.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (event, url) => {
    if (!url.startsWith(START_URL)) {
      event.preventDefault();
      if (/^https?:\/\//.test(url)) shell.openExternal(url);
    }
  });

  win.loadURL(START_URL);
  win.on('closed', () => {
    win = null;
  });
}

app.on('second-instance', () => {
  if (!win) return;
  if (win.isMinimized()) win.restore();
  win.focus();
});

app.whenReady().then(() => {
  Menu.setApplicationMenu(null);
  protocol.handle(SCHEME, serve);
  createWindow();
});

app.on('window-all-closed', () => app.quit());
