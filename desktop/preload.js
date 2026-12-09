// Tells the page it is running inside the desktop app (so the WebSim button switches the window instead of a new tab).
const { contextBridge } = require('electron');
try { contextBridge.exposeInMainWorld('GILLA_DESKTOP', true); } catch {}
