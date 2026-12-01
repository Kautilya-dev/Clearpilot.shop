/* ABOUT THIS FILE
 * Electron preload script - runs in an isolated context bridging the sandboxed renderer
 * (src/renderer/src/*.jsx, which calls window.clearpilot.*) to the main process's IPC
 * handlers (src/main/index.js's ipcMain.handle(...) calls, one per channel name here).
 * contextIsolation is on (see main/index.js's BrowserWindow webPreferences), so this is the
 * only way renderer code reaches Node/Electron APIs - nothing here should contain real
 * logic, just a thin invoke/on wrapper per channel.
 */
const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('clearpilot', {
  closeWindow: () => ipcRenderer.invoke('window:close'),
  enterFocusMode: () => ipcRenderer.invoke('window:enterFocusMode'),
  exitFocusMode: () => ipcRenderer.invoke('window:exitFocusMode'),

  openBrowserSignIn: () => ipcRenderer.invoke('auth:openBrowserSignIn'),
  getCurrentUser: () => ipcRenderer.invoke('auth:getCurrentUser'),
  verifyCode: (code) => ipcRenderer.invoke('auth:verifyCode', { code }),
  refreshCurrentUser: () => ipcRenderer.invoke('auth:refreshCurrentUser'),
  logout: () => ipcRenderer.invoke('auth:logout'),
  onLoggedIn: (callback) => {
    ipcRenderer.on('auth:loggedIn', (event, user) => callback(user))
  },
  onLoginFailed: (callback) => {
    ipcRenderer.on('auth:loginFailed', (event, message) => callback(message))
  },
  offAuthEvents: () => {
    ipcRenderer.removeAllListeners('auth:loggedIn')
    ipcRenderer.removeAllListeners('auth:loginFailed')
  },
  onLocked: (callback) => {
    ipcRenderer.on('auth:locked', (event, details) => callback(details))
  },
  offLocked: () => ipcRenderer.removeAllListeners('auth:locked'),

  updateProfile: (displayName) => ipcRenderer.invoke('profile:update', { displayName }),
  updatePreferences: (answerFormatMode, answerLength) =>
    ipcRenderer.invoke('preferences:update', { answerFormatMode, answerLength }),
  changePassword: (currentPassword, newPassword) =>
    ipcRenderer.invoke('auth:changePassword', { currentPassword, newPassword }),
  deleteAccount: () => ipcRenderer.invoke('auth:deleteAccount'),

  listSubjects: () => ipcRenderer.invoke('subjects:list'),
  listInterviews: () => ipcRenderer.invoke('interviews:list'),
  getAdminUsers: () => ipcRenderer.invoke('admin:getUsers'),
  getAdminHistory: () => ipcRenderer.invoke('admin:getHistory'),
  createInterview: (title, subjectIds) => ipcRenderer.invoke('interviews:create', { title, subjectIds }),
  updateInterview: (interviewId, updates) => ipcRenderer.invoke('interviews:update', { interviewId, updates }),
  deleteInterview: (interviewId) => ipcRenderer.invoke('interviews:delete', { interviewId }),

  getHistory: (interviewId, limit) => ipcRenderer.invoke('history:list', { interviewId, limit }),
  deleteHistoryEntry: (interviewId, entryId) => ipcRenderer.invoke('history:deleteEntry', { interviewId, entryId }),
  clearHistory: (interviewId) => ipcRenderer.invoke('history:clear', { interviewId }),

  askQuestion: (interviewId, question) => ipcRenderer.invoke('chat:ask', { interviewId, question }),
  onChatEvent: (callback) => {
    ipcRenderer.on('chat:event', (event, data) => callback(data))
  },
  offChatEvent: () => {
    ipcRenderer.removeAllListeners('chat:event')
  },

  toggleStealth: (enabled) => ipcRenderer.invoke('stealth:toggle', enabled),
  getStealthStatus: () => ipcRenderer.invoke('stealth:getStatus'),

  getSettings: () => ipcRenderer.invoke('settings:get'),
  saveSettings: (updates) => ipcRenderer.invoke('settings:save', updates),

  startListening: (interviewId, source) => ipcRenderer.invoke('listening:start', { interviewId, source }),
  stopListening: (source) => ipcRenderer.invoke('listening:stop', { source }),
  sendAudioChunk: (source, base64Data) => ipcRenderer.invoke('listening:audioChunk', { source, base64Data }),
  // What was heard from mic/speaker → show in question area
  onListeningQuestion: (callback) => {
    ipcRenderer.on('listening:question', (event, data) => callback(data))
  },
  // GPT's answer → show in answer area directly
  onListeningAnswer: (callback) => {
    ipcRenderer.on('listening:answer', (event, data) => callback(data))
  },
  // GPT's answer so far, while still generating - live streaming display (Prompter tab only,
  // see realtimeSessionManager.js/main/index.js's same-day entries)
  onListeningAnswerChunk: (callback) => {
    ipcRenderer.on('listening:answerChunk', (event, data) => callback(data))
  },
  onListeningError: (callback) => {
    ipcRenderer.on('listening:error', (event, data) => callback(data))
  },
  offListeningEvents: () => {
    ipcRenderer.removeAllListeners('listening:question')
    ipcRenderer.removeAllListeners('listening:answer')
    ipcRenderer.removeAllListeners('listening:answerChunk')
    ipcRenderer.removeAllListeners('listening:error')
  },

  // Prompter tab - reuses startListening/stopListening above with source: 'prompter'; these
  // are just the extra events/calls specific to that mode's Web Prompter Transcription panel.
  savePrompterSession: (interviewId, webTranscript, aiResponse) =>
    ipcRenderer.invoke('practice:saveSession', { interviewId, webTranscript, aiResponse }),
  onPracticeTranscript: (callback) => {
    ipcRenderer.on('practice:transcript', (event, data) => callback(data))
  },
  onPracticeGuestStatus: (callback) => {
    ipcRenderer.on('practice:guestStatus', (event, data) => callback(data))
  },
  onPracticeError: (callback) => {
    ipcRenderer.on('practice:relayError', (event, data) => callback(data))
  },
  offPracticeEvents: () => {
    ipcRenderer.removeAllListeners('practice:transcript')
    ipcRenderer.removeAllListeners('practice:guestStatus')
    ipcRenderer.removeAllListeners('practice:relayError')
  },

  // Auto-update (Settings -> Update tab) - see main/index.js's update:check/update:apply
  // handlers for what actually happens; this is just the bridge.
  checkForUpdate: () => ipcRenderer.invoke('update:check'),
  applyUpdate: () => ipcRenderer.invoke('update:apply'),

  listMaterials: (interviewId) => ipcRenderer.invoke('materials:list', { interviewId }),
  createMaterial: (interviewId, type, name, text) =>
    ipcRenderer.invoke('materials:create', { interviewId, type, name, text }),
  uploadMaterial: (interviewId, type, fileName, bytes) =>
    ipcRenderer.invoke('materials:upload', { interviewId, type, fileName, bytes }),
  updateMaterial: (interviewId, materialId, updates) =>
    ipcRenderer.invoke('materials:update', { interviewId, materialId, updates }),
  deleteMaterial: (interviewId, materialId) => ipcRenderer.invoke('materials:delete', { interviewId, materialId }),

  listQa: (interviewId, filters) => ipcRenderer.invoke('qa:list', { interviewId, ...filters }),
  createQa: (interviewId, question, answer) => ipcRenderer.invoke('qa:create', { interviewId, question, answer }),
  uploadQa: (interviewId, fileName, bytes) => ipcRenderer.invoke('qa:upload', { interviewId, fileName, bytes }),
  updateQa: (interviewId, entryId, updates) => ipcRenderer.invoke('qa:update', { interviewId, entryId, updates }),
  deleteQa: (interviewId, entryId) => ipcRenderer.invoke('qa:delete', { interviewId, entryId })
})

/* UPDATES LOG
 * 2026-07-20 - Renamed savePracticeRound -> savePrompterSession (new {webTranscript,
 *   aiResponse} shape, no more coachFeedback/yourResponse - the AI judge was removed).
 *   Added checkForUpdate/applyUpdate bridges for the new Settings -> Update tab.
 * 2026-07-22 - Added onListeningAnswerChunk bridge for listening:answerChunk, so the
 *   Prompter tab's AI Generated Response panel can stream text live instead of waiting for
 *   the full answer (see main/index.js and realtimeSessionManager.js's same-day entries).
 */
