const {contextBridge, ipcRenderer} = require('electron');
contextBridge.exposeInMainWorld('groundpad', {
  getSourceId: ()=> ipcRenderer.invoke('get-source-id')
});
