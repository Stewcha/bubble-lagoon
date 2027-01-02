// The Windows app: one window that shows the same index.html as the website, without internet.
const {app, BrowserWindow, Menu, protocol, net, session, screen, ipcMain} = require('electron');
const path = require('path'), fs = require('fs'), {pathToFileURL} = require('url');

// The game gets its own address (app://game). With plain files Chrome would not let the game read its own pictures, and colouring fish would fail.
// Never change this address: the save belongs to it.
protocol.registerSchemesAsPrivileged([{scheme:'app', privileges:{standard:true, secure:true, supportFetchAPI:true}}]);
const HOME = path.join(__dirname, 'game'), START = 'app://game/index.html';
const stateFile = () => path.join(app.getPath('userData'), 'window.json');
let win = null, mini = null, miniAt = null; // miniAt = where the player left the mini window

function readState() {
  try { const s = JSON.parse(fs.readFileSync(stateFile(), 'utf8')); if (s.width > 300 && s.height > 300) return s; } catch (e) {}
  return {width:1280, height:760};
}
function saveState() {
  if (win) try { fs.writeFileSync(stateFile(), JSON.stringify({...win.getNormalBounds(), max:win.isMaximized(), mini:miniAt})); } catch (e) {}
}
let soon = 0;
function saveSoon() { clearTimeout(soon); soon = setTimeout(saveState, 400); }
function miniPlace() { // the corner above the clock, or where it was last time if that screen is still there
  const a = screen.getDisplayMatching(win.getBounds()).workArea, m = miniAt, w = 380, h = 250, gap = 10;
  if (m && screen.getAllDisplays().some(({workArea:s}) => m.x >= s.x - 8 && m.y >= s.y - 8 && m.x + m.width <= s.x + s.width + 8 && m.y + m.height <= s.y + s.height + 8)) return m;
  return {x:a.x + a.width - w - gap, y:a.y + a.height - h - gap, width:w, height:h};
}
function open() {
  const {max, mini:at, ...size} = readState(); miniAt = at || null;
  win = new BrowserWindow({...size, minWidth:360, minHeight:480, show:false, title:'Bubble Lagoon', backgroundColor:'#073566', autoHideMenuBar:true,
    webPreferences:{preload:path.join(__dirname, 'preload.js'), contextIsolation:true, sandbox:true, nodeIntegration:false}});
  if (max) win.maximize();
  win.once('ready-to-show', () => win.show());
  const c = win.webContents;
  c.on('will-navigate', e => e.preventDefault()); // the game never leaves its own page
  // only the mini window may open: small and on top of everything
  c.setWindowOpenHandler(({url, frameName}) => url === 'about:blank' && frameName === 'mini' ? {action:'allow', overrideBrowserWindowOptions:{...miniPlace(), minWidth:200, minHeight:140, frame:false, skipTaskbar:true, alwaysOnTop:true, minimizable:false, maximizable:false, fullscreenable:false, autoHideMenuBar:true, title:'Bubble Lagoon', backgroundColor:'#073566'}} : {action:'deny'});
  c.on('did-create-window', w => { mini = w; const keep = () => { miniAt = w.getBounds(); saveSoon(); }; w.on('move', keep); w.on('resize', keep); w.on('closed', () => mini = null); });
  c.on('before-input-event', (e, k) => { if (k.type === 'keyDown' && k.key === 'F11') { e.preventDefault(); win.setFullScreen(!win.isFullScreen()); } });
  for (const e of ['move', 'resize', 'maximize', 'unmaximize']) win.on(e, saveSoon); // not only at the end: a PC that shuts down does not ask
  win.on('close', () => {
    if (mini) mini.close();
    saveState();
  });
  win.on('closed', () => win = null);
  win.loadURL(START);
}

// Achievements: the game tells us here. This is the place where Steam gets them later.
ipcMain.on('award', (e, id) => { if (typeof id === 'string' && /^[a-z0-9]{1,20}$/.test(id)) app.emit('award', id); });

if (!app.requestSingleInstanceLock()) app.quit(); // two at once would overwrite each other's save
else {
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  app.whenReady().then(() => {
    Menu.setApplicationMenu(null);
    protocol.handle('app', req => {
      const file = path.normalize(path.join(HOME, decodeURIComponent(new URL(req.url).pathname)));
      if (!file.startsWith(HOME + path.sep) || !fs.existsSync(file)) return new Response('Not found', {status:404});
      return net.fetch(pathToFileURL(file).toString());
    });
    const fine = new Set(['fullscreen', 'screen-wake-lock', 'clipboard-sanitized-write']);
    session.defaultSession.setPermissionRequestHandler((c, what, answer) => answer(fine.has(what)));
    open();
  });
  app.on('window-all-closed', () => app.quit());
}
