// 베이스 연습실 데스크톱 앱 (Electron = 크롬 엔진)
const { app, BrowserWindow, session, systemPreferences, shell, dialog } = require('electron');
const http = require('http');
const fs = require('fs');
const path = require('path');

// 화면은 http://localhost:18765 에서 열어요.
// 유튜브 플레이어가 정상 주소를 요구하고, 저장 데이터(localStorage)도 주소가 고정돼야 남아요.
const PORT = 18765;
const BUNDLED = path.join(__dirname, '..', 'dist');
const UI_DIR = path.join(app.getPath('userData'), 'ui');
// 새 버전을 받아 오는 곳. 비어 있으면 자동 업데이트를 하지 않아요.
const UPDATE_BASE = process.env.BASS_UPDATE_BASE ?? require('../package.json').updateBase ?? '';

const buildOf = (html) => {
  const m = /<meta name="app-build" content="(\d+)"/.exec(html);
  return m ? +m[1] : 0;
};
const readSafe = (f) => { try { return fs.readFileSync(f, 'utf8'); } catch { return ''; } };

// 받아 둔 화면이 앱에 들어 있는 것보다 새것이면 그걸 써요.
function uiPath() {
  const bundled = path.join(BUNDLED, 'index.html');
  const cached = path.join(UI_DIR, 'index.html');
  if (buildOf(readSafe(cached)) > buildOf(readSafe(bundled))) return cached;
  return bundled;
}
const currentBuild = () => buildOf(readSafe(uiPath()));

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript', '.css': 'text/css', '.png': 'image/png', '.sf2': 'application/octet-stream', '.json': 'application/json' };

function startServer() {
  return new Promise((resolve, reject) => {
    const srv = http.createServer((req, res) => {
      const url = decodeURIComponent((req.url || '/').split('?')[0]);
      const file = url === '/' || url === '/index.html' ? uiPath() : path.join(BUNDLED, path.normalize(url).replace(/^([/\\])+/, ''));
      if (!file.startsWith(BUNDLED) && file !== uiPath()) { res.writeHead(403); res.end(); return; }
      fs.readFile(file, (err, data) => {
        if (err) { res.writeHead(404); res.end(); return; }
        res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
        res.end(data);
      });
    });
    srv.on('error', reject);
    srv.listen(PORT, '127.0.0.1', () => resolve(srv));
  });
}

let win = null;

async function createWindow() {
  win = new BrowserWindow({
    width: 1320, height: 880, minWidth: 760, minHeight: 560,
    title: '베이스 연습실',
    backgroundColor: '#ffffff',
    webPreferences: { contextIsolation: true, sandbox: true, backgroundThrottling: false },
  });
  win.setMenuBarVisibility(false);
  // 새 창 링크는 기본 브라우저로
  win.webContents.setWindowOpenHandler(({ url }) => { shell.openExternal(url); return { action: 'deny' }; });
  await win.loadURL(`http://localhost:${PORT}/`);
}

// 업데이트: latest.json 의 build 가 지금 화면보다 크면 새 화면(index.html)을 받아 두고,
// version 이 앱 버전보다 크면 설치 파일이 새로 나왔다고 알려줘요.
async function checkUpdate(manual) {
  if (!UPDATE_BASE) return;
  try {
    const r = await fetch(UPDATE_BASE + 'latest.json', { cache: 'no-store' });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const L = await r.json();
    if (L.build && L.build > currentBuild()) {
      const h = await fetch(UPDATE_BASE + 'index.html', { cache: 'no-store' });
      if (!h.ok) throw new Error('HTTP ' + h.status);
      const html = await h.text();
      if (buildOf(html) === L.build) {
        fs.mkdirSync(UI_DIR, { recursive: true });
        fs.writeFileSync(path.join(UI_DIR, 'index.html'), html);
        const { response } = await dialog.showMessageBox(win, {
          type: 'info', buttons: ['지금 새로고침', '나중에'], defaultId: 0, cancelId: 1,
          title: '베이스 연습실 업데이트', message: `새 버전(빌드 ${L.build})을 받았어요.`,
          detail: '새로고침하면 바로 바뀌어요. 저장한 곡과 설정은 그대로예요. 나중에 눌러도 다음에 켤 때 바뀌어요.',
        });
        if (response === 0 && win) win.reload();
      }
    }
    if (L.version && newer(L.version, app.getVersion())) {
      const { response } = await dialog.showMessageBox(win, {
        type: 'info', buttons: ['설치 파일 받기', '나중에'], defaultId: 0, cancelId: 1,
        title: '베이스 연습실 업데이트', message: `앱 새 버전 ${L.version}이 나왔어요.`,
        detail: '이번 업데이트는 앱을 다시 설치해야 해요. 받은 파일로 덮어 설치하면 곡과 설정은 그대로예요.',
      });
      if (response === 0) shell.openExternal(L.page || UPDATE_BASE);
    }
  } catch (e) {
    if (manual) dialog.showMessageBox(win, { type: 'warning', message: '업데이트를 확인하지 못했어요.', detail: String(e.message || e) });
  }
}
function newer(a, b) {
  const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number);
  for (let i = 0; i < 3; i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); }
  return false;
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });

  app.whenReady().then(async () => {
    // 오디오 입력 허용 (맥은 처음 한 번 시스템 창이 떠요)
    if (process.platform === 'darwin') {
      try { await systemPreferences.askForMediaAccess('microphone'); } catch {}
    }
    session.defaultSession.setPermissionRequestHandler((_wc, perm, cb) => cb(['media', 'audioCapture', 'speaker-selection', 'clipboard-read', 'clipboard-sanitized-write'].includes(perm)));
    session.defaultSession.setPermissionCheckHandler((_wc, perm) => ['media', 'audioCapture', 'speaker-selection', 'clipboard-read', 'clipboard-sanitized-write'].includes(perm));

    try {
      await startServer();
    } catch (e) {
      dialog.showErrorBox('베이스 연습실', `포트 ${PORT}를 쓸 수 없어요. 예전 앱(베이스 연습실)이 켜져 있으면 끄고 다시 열어 주세요.\n\n${e.message}`);
      app.quit();
      return;
    }
    await createWindow();
    setTimeout(() => checkUpdate(false), 4000);
    setInterval(() => checkUpdate(false), 6 * 3600 * 1000);
  });

  app.on('window-all-closed', () => app.quit());
}
