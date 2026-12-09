// Gilla WebXR - app de PC (Electron). Carrega o site e junta: menu de definições
// (qualidade dos gráficos, ecrã inteiro) e "A jogar Gilla WebXR" no Discord.
const { app, BrowserWindow, Menu, shell, session } = require('electron');
const path = require('path');
const fs = require('fs');

// A app traz o jogo dentro dela e serve-o localmente, para funcionar SEM internet (lobby/sozinho).
// Em desenvolvimento usa a pasta do repositório; na app instalada usa a cópia incluída.
const localServer = require('./server');
const appDir = app.isPackaged ? path.join(process.resourcesPath, 'app') : path.join(__dirname, '..');
let BASE = process.env.GILLA_URL || null;   // definido ao arrancar, depois do servidor local subir
// Para o "A jogar Gilla" aparecer no Discord, cria uma aplicação em https://discord.com/developers
// e põe aqui o "Application ID" (ou na variável GILLA_DISCORD_ID). Sem isto, a app funciona na mesma.
const DISCORD_ID = process.env.GILLA_DISCORD_ID || '';

const cfgPath = () => path.join(app.getPath('userData'), 'settings.json');
function loadCfg() { try { return JSON.parse(fs.readFileSync(cfgPath(), 'utf8')); } catch { return {}; } }
function saveCfg(c) { try { fs.writeFileSync(cfgPath(), JSON.stringify(c)); } catch {} }
let cfg = Object.assign({ quality: 'auto', fullscreen: true }, loadCfg());

function gameURL() {
  const q = { low1: '?low=1', low2: '?low=2', normal: '?low=0' }[cfg.quality] || '';
  return BASE.replace(/\/+$/, '') + '/' + q;
}

let win;
function createWindow() {
  win = new BrowserWindow({
    width: 1280, height: 800, backgroundColor: '#0a0e18',
    fullscreen: !!cfg.fullscreen, autoHideMenuBar: true,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false },
  });
  // deixa o jogo usar o microfone
  session.defaultSession.setPermissionRequestHandler((wc, perm, done) => done(perm === 'media' || perm === 'fullscreen' || perm === 'pointerLock'));
  win.loadURL(gameURL());
  // links externos (Discord, etc.) abrem no browser do sistema, não dentro do jogo
  win.webContents.setWindowOpenHandler(({ url }) => { shell.openExternal(url); return { action: 'deny' }; });
  buildMenu();
}

function buildMenu() {
  const qItem = (label, val) => ({ label, type: 'radio', checked: cfg.quality === val, click: () => { cfg.quality = val; saveCfg(cfg); if (win) win.loadURL(gameURL()); } });
  const menu = Menu.buildFromTemplate([
    { label: 'Jogo', submenu: [
      { label: 'Ecrã inteiro', type: 'checkbox', checked: !!cfg.fullscreen, accelerator: 'F11', click: m => { cfg.fullscreen = m.checked; saveCfg(cfg); if (win) win.setFullScreen(m.checked); } },
      { label: 'Recarregar', accelerator: 'CmdOrCtrl+R', click: () => win && win.loadURL(gameURL()) },
      { type: 'separator' },
      { role: 'quit', label: 'Sair' },
    ] },
    { label: 'Gráficos', submenu: [
      qItem('Automático (recomendado)', 'auto'),
      qItem('Normal (PC forte)', 'normal'),
      qItem('Leve', 'low1'),
      qItem('Muito leve (PC/portátil fraco)', 'low2'),
    ] },
    { label: 'Controlos', submenu: [
      { label: 'Os controlos estão no menu do próprio jogo', enabled: false },
    ] },
  ]);
  Menu.setApplicationMenu(menu);
}

// ---- Discord: "A jogar Gilla WebXR"
function startDiscord() {
  if (!DISCORD_ID) return;
  let RPC; try { RPC = require('discord-rpc'); } catch { return; }
  const client = new RPC.Client({ transport: 'ipc' });
  const since = Date.now();
  client.on('ready', () => {
    client.setActivity({ details: 'A jogar Gilla WebXR', state: 'endlock.net', startTimestamp: since, largeImageKey: 'icon', largeImageText: 'Gilla WebXR', instance: false }).catch(() => {});
  });
  client.login({ clientId: DISCORD_ID }).catch(() => {});   // Discord fechado: ignora
}

app.whenReady().then(async () => {
  if (!BASE) { try { BASE = await localServer.start(appDir); } catch (e) { BASE = 'https://endlock.net'; } }
  createWindow();
  startDiscord();
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
