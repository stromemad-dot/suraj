const {
  app,
  BrowserWindow,
  ipcMain,
  globalShortcut,
  screen
} = require("electron");

let bubble = null;
let chat = null;
let frozen = false;
let timer = null;

let x = 300;
let y = 200;

let direction = 0;

const SIZE = 70;

// ===== FINAL CLEAN BOUNDARY =====
// ======================================
// CREATE BUBBLE
// ======================================

function createBubble() {

  const display =
    screen.getPrimaryDisplay();

  const bounds =
    display.workArea;

  x = bounds.x + 300;
  y = bounds.y + 200;


  bubble = new BrowserWindow({

    width: SIZE,
    height: SIZE,

    x: Math.round(x),
    y: Math.round(y),

    frame: false,
    transparent: true,

    alwaysOnTop: true,

    resizable: false,
    movable: false,

    // Taskbar Ã Â¤Â®Ã Â¤Â§Ã Â¥ÂÃ Â¤Â¯Ã Â¥â€¡ Ã Â¤Â¦Ã Â¤Â¿Ã Â¤Â¸Ã Â¥â€¡Ã Â¤Â²
    skipTaskbar: false,

    // Ã Â¤Â¤Ã Â¥ÂÃ Â¤ÂÃ Â¤Â¾ logo
    icon: "logo.png",

    hasShadow: false,

    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false
    }

  });


  bubble.loadFile('bubble.html');

  bubble.setAlwaysOnTop(
    true,
    "floating"
  );


  startMovement();

}


// ======================================
// BUBBLE MOVEMENT
// ======================================

// ======================================
// BUBBLE MOVEMENT - CLEAN BOUNDARY
function startMovement() {
  if (timer) clearInterval(timer);

  timer = setInterval(() => {
    if (frozen || !bubble || bubble.isDestroyed()) return;

    const w = screen.getPrimaryDisplay().workArea;
    const margin = 10;

    const left = w.x + margin;
    const top = w.y + margin;
    const right = w.x + w.width - SIZE - margin;
    const bottom = w.y + w.height - SIZE - margin;

    if (direction === 0) {
      x += 3;
      if (x >= right) { x = right; direction = 1; }
    } else if (direction === 1) {
      y += 3;
      if (y >= bottom) { y = bottom; direction = 2; }
    } else if (direction === 2) {
      x -= 3;
      if (x <= left) { x = left; direction = 3; }
    } else {
      y -= 3;
      if (y <= top) { y = top; direction = 0; }
    }

    x = Math.max(left, Math.min(x, right));
    y = Math.max(top, Math.min(y, bottom));

    bubble.setPosition(Math.round(x), Math.round(y));
  }, 35);
}

// OPEN CHATGPT
// ======================================

function openChat() {

  if (
    chat &&
    !chat.isDestroyed()
  ) {

    chat.show();
    chat.focus();

    return;

  }


  chat = new BrowserWindow({

    width: 500,
    height: 700,

    frame: true,

    resizable: true,

    alwaysOnTop: true,

    webPreferences: {
      partition: "persist:chatgpt"
    }

  });


  chat.loadURL(
    "https://chatgpt.com/"
  );


  chat.setAlwaysOnTop(
    true,
    "floating"
  );


  chat.on(
    "closed",
    () => {

      chat = null;

    }
  );

}


// ======================================
// APP START
// ======================================

app.whenReady().then(() => {

  // ====================================
  // PASSWORD FIRST
  // ====================================

  createBubble();


  // ====================================
  // CTRL + L = FREEZE / FREE
  // ====================================

  globalShortcut.register(
    "CommandOrControl+K",
    () => {

      frozen = !frozen;


      if (
        bubble &&
        !bubble.isDestroyed()
      ) {

        bubble.webContents.send(
          "freeze-status",
          frozen
        );

      }


      console.log(
        frozen
          ? "Bubble FROZEN"
          : "Bubble FREE"
      );

    }
  );


  // ====================================
  // CHATGPT
  // ====================================

  ipcMain.on(
    "open-chat",
    openChat
  );


  // ====================================
  // DRAG / THROW BUBBLE
  // ====================================

  ipcMain.on(
    "drag-bubble",
    (event, data) => {

      if (
        !bubble ||
        bubble.isDestroyed()
      ) {

        return;

      }


      // Drag Ã Â¤â€¢Ã Â¥â€¡Ã Â¤Â²Ã Â¥ÂÃ Â¤Â¯Ã Â¤Â¾Ã Â¤ÂµÃ Â¤Â° Ã Â¤Â¤Ã Â¤Â¿Ã Â¤Â¥Ã Â¥â€¡ Ã Â¤Â¥Ã Â¤Â¾Ã Â¤â€šÃ Â¤Â¬Ã Â¥â€¡Ã Â¤Â²
      frozen = true;


      const pos = clampBubblePosition(data.x, data.y);
      x = pos.x;
      y = pos.y;


      

    const safe = clampBubblePosition(x, y);
    x = safe.x;
    y = safe.y;

    setSafeBubblePosition(x, y);

    }
  );

});


// ======================================
// CLEANUP
// ======================================

app.on(
  "will-quit",
  () => {

    if (timer) {

      clearInterval(timer);

      timer = null;

    }


    globalShortcut.unregisterAll();

  }
);


// ======================================
// WINDOW ALL CLOSED
// ======================================

app.on(
  "window-all-closed",
  () => {

    if (
      process.platform !== "darwin"
    ) {

      app.quit();

    }

  }
);









































