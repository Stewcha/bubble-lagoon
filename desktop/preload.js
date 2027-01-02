// The only thing the game can see of the app
const {contextBridge, ipcRenderer} = require('electron');
contextBridge.exposeInMainWorld('desktop', {award:id => ipcRenderer.send('award', String(id))});
