// Gilla - desktop app (Electron). Runs the game bundled inside it and adds a settings menu
// (graphics quality, fullscreen) and "Playing Gilla" on Discord.
const { app, BrowserWindow, Menu, shell, session } = require('electron');
const path = require('path');
const fs = require('fs');

// The game ships inside the app and is served locally, so it works WITHOUT internet (lobby / solo).
// In development it uses the repository folder; in the installed app, the bundled copy.
const localServer = require('./server');
const appDir = app.isPackaged ? path.join(process.resourcesPath, 'app') : path.join(__dirname, '..');
let BASE = process.env.GILLA_URL || null;   // set at startup, once the local server is up
// For "Playing Gilla" to show on Discord, create an application at https://discord.com/developers
// and put its "Application ID" here (or in the GILLA_DISCORD_ID variable). Without it the app still works.
const DISCORD_ID = process.env.GILLA_DISCORD_ID || '';
// WebSim-hosted version: opens the real WebSim page so WebSim handles login and its own multiplayer, with the user's account.
const WEBSIM_URL = 'https://websim.com/@_1_/gilla-webxr';

const cfgPath = () => path.join(app.getPath('userData'), 'settings.json');
function loadCfg() { try { return JSON.parse(fs.readFileSync(cfgPath(), 'utf8')); } catch { return {}; } }
function saveCfg(c) { try { fs.writeFileSync(cfgPath(), JSON.stringify(c)); } catch {} }
let cfg = Object.assign({ quality: 'auto', fullscreen: true, ramMB: 0 }, loadCfg());
// RAM limit (like Minecraft's allocation): caps the JS heap. 0 = automatic (no cap). Must be set before the app is ready.
if (cfg.ramMB && cfg.ramMB >= 512) app.commandLine.appendSwitch('js-flags', '--max-old-space-size=' + cfg.ramMB);

function gameURL() {
  const q = { low1: '?low=1', low2: '?low=2', normal: '?low=0' }[cfg.quality] || '';
  return BASE.replace(/\/+$/, '') + '/' + q;
}

let win;
function createWindow() {
  win = new BrowserWindow({
    width: 1280, height: 800, backgroundColor: '#0a0e18',
    fullscreen: !!cfg.fullscreen, autoHideMenuBar: false,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, autoplayPolicy: 'no-user-gesture-required' },
  });
  // let the game use the microphone (voice chat)
  session.defaultSession.setPermissionRequestHandler((wc, perm, done) => done(perm === 'media' || perm === 'fullscreen' || perm === 'pointerLock'));
  win.loadURL(gameURL());
  // WebSim and its sign-in popups (Google, Discord, Apple, GitHub) stay inside the app so you can log in and play;
  // other outside links open in the system browser.
  const inAppHosts = ['websim.com', 'google.com', 'accounts.google.com', 'discord.com', 'discordapp.com', 'apple.com', 'appleid.apple.com', 'github.com'];
  win.webContents.setWindowOpenHandler(({ url }) => {
    try { const h = new URL(url).hostname; if (inAppHosts.some(d => h === d || h.endsWith('.' + d))) return { action: 'allow' }; } catch {}
    shell.openExternal(url); return { action: 'deny' };
  });
  buildMenu();
}

function buildMenu() {
  const qItem = (label, val) => ({ label, type: 'radio', checked: cfg.quality === val, click: () => { cfg.quality = val; saveCfg(cfg); if (win) win.loadURL(gameURL()); } });
  const ramItem = (label, mb) => ({ label, type: 'radio', checked: (cfg.ramMB || 0) === mb, click: () => { cfg.ramMB = mb; saveCfg(cfg); const { dialog } = require('electron'); dialog.showMessageBox(win, { type: 'info', message: 'RAM set to ' + (mb ? (mb / 1024) + ' GB' : 'Automatic'), detail: 'The app will restart to apply it.', buttons: ['OK'] }).then(() => { app.relaunch(); app.exit(0); }); } });
  const menu = Menu.buildFromTemplate([
    { label: 'Game', submenu: [
      { label: 'Fullscreen', type: 'checkbox', checked: !!cfg.fullscreen, accelerator: 'F11', click: m => { cfg.fullscreen = m.checked; saveCfg(cfg); if (win) win.setFullScreen(m.checked); } },
      { label: 'Reload', accelerator: 'CmdOrCtrl+R', click: () => win && win.loadURL(gameURL()) },
      { type: 'separator' },
      { role: 'quit', label: 'Quit' },
    ] },
    { label: 'Graphics', submenu: [
      qItem('Automatic (recommended)', 'auto'),
      qItem('High (strong PC)', 'normal'),
      qItem('Low', 'low1'),
      qItem('Very low (weak PC / laptop)', 'low2'),
    ] },
    { label: 'RAM', submenu: [
      ramItem('Automatic (recommended)', 0),
      ramItem('1 GB', 1024),
      ramItem('2 GB', 2048),
      ramItem('4 GB', 4096),
      ramItem('8 GB', 8192),
    ] },
    { label: 'Controls', submenu: [
      { label: 'Controls are in the in-game menu', enabled: false },
    ] },
    { label: 'Multiplayer', submenu: [
      { label: 'Play on WebSim (sign in with your account)', accelerator: 'CmdOrCtrl+M', click: () => win && win.loadURL(WEBSIM_URL) },
      { label: 'Back to the offline game', accelerator: 'Alt+Left', click: () => win && win.loadURL(gameURL()) },
    ] },
  ]);
  Menu.setApplicationMenu(menu);
}

// ---- Discord: "Playing Gilla"
function startDiscord() {
  if (!DISCORD_ID) return;
  let RPC; try { RPC = require('discord-rpc'); } catch { return; }
  const client = new RPC.Client({ transport: 'ipc' });
  const since = Date.now();
  client.on('ready', () => {
    client.setActivity({ details: 'Playing Gilla', state: 'endlock.net', startTimestamp: since, largeImageKey: 'icon', largeImageText: 'Gilla', instance: false }).catch(() => {});
  });
  client.login({ clientId: DISCORD_ID }).catch(() => {});   // Discord not running: ignore
}

app.whenReady().then(async () => {
  if (!BASE) { try { BASE = await localServer.start(appDir); } catch (e) { BASE = 'https://endlock.net'; } }
  createWindow();
  startDiscord();
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
