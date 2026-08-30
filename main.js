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

let dragging = false;
let dragOffsetX = 0;
let dragOffsetY = 0;

const SPEED = 3;
const INTERVAL = 35;
const SIZE = 70;


// ======================================
// CREATE BUBBLE
// ======================================

function createBubble() {

  const display = screen.getPrimaryDisplay();
  const bounds = display.workArea;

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

    skipTaskbar: false,

    icon: "logo.png",

    hasShadow: false,

    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false
    }
  });

  bubble.loadFile("bubble.html");

  bubble.setAlwaysOnTop(true, "floating");

  startMovement();
}


// ======================================
// AUTOMATIC MOVEMENT
// ======================================

function startMovement() {

  if (timer) {
    clearInterval(timer);
  }

  timer = setInterval(() => {

    if (
      frozen ||
      dragging ||
      !bubble ||
      bubble.isDestroyed()
    ) {
      return;
    }

    const display =
      screen.getDisplayNearestPoint({
        x: Math.round(x),
        y: Math.round(y)
      });

    const bounds = display.workArea;

    const minX = bounds.x;
    const minY = bounds.y;

    const maxX =
      bounds.x +
      bounds.width -
      SIZE;

    const maxY =
      bounds.y +
      bounds.height -
      SIZE;


    if (direction === 0) {

      x += SPEED;

      if (x >= maxX) {
        x = maxX;
        direction = 1;
      }

    }

    else if (direction === 1) {

      y += SPEED;

      if (y >= maxY) {
        y = maxY;
        direction = 2;
      }

    }

    else if (direction === 2) {

      x -= SPEED;

      if (x <= minX) {
        x = minX;
        direction = 3;
      }

    }

    else if (direction === 3) {

      y -= SPEED;

      if (y <= minY) {
        y = minY;
        direction = 0;
      }

    }


    // Never allow bubble outside screen

    x = Math.max(
      minX,
      Math.min(x, maxX)
    );

    y = Math.max(
      minY,
      Math.min(y, maxY)
    );


    bubble.setPosition(
      Math.round(x),
      Math.round(y)
    );

  }, INTERVAL);
}


// ======================================
// OPEN CHATGPT
// ======================================

function openChat() {

  if (chat && !chat.isDestroyed()) {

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


  chat.on("closed", () => {
    chat = null;
  });
}


// ======================================
// APP START
// ======================================

app.whenReady().then(() => {

  createBubble();


  // ====================================
  // CTRL + K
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
  // OPEN CHAT
  // ====================================

  ipcMain.on(
    "open-chat",
    openChat
  );


  // ====================================
  // DRAG START
  // ====================================

  ipcMain.on(
    "drag-start",
    () => {

      if (
        !bubble ||
        bubble.isDestroyed()
      ) {
        return;
      }


      const [bx, by] =
        bubble.getPosition();

      const cursor =
        screen.getCursorScreenPoint();


      dragOffsetX =
        cursor.x - bx;

      dragOffsetY =
        cursor.y - by;


      dragging = true;

      // Stop automatic movement while holding
      frozen = true;

    }
  );


  // ====================================
  // DRAG MOVE
  // ====================================

  ipcMain.on(
    "drag-move",
    () => {

      if (
        !dragging ||
        !bubble ||
        bubble.isDestroyed()
      ) {
        return;
      }


      const cursor =
        screen.getCursorScreenPoint();


      const display =
        screen.getDisplayNearestPoint(
          cursor
        );


      const bounds =
        display.workArea;


      const minX = bounds.x;
      const minY = bounds.y;


      const maxX =
        bounds.x +
        bounds.width -
        SIZE;


      const maxY =
        bounds.y +
        bounds.height -
        SIZE;


      x =
        cursor.x -
        dragOffsetX;


      y =
        cursor.y -
        dragOffsetY;


      // Keep bubble inside screen

      x = Math.max(
        minX,
        Math.min(x, maxX)
      );

      y = Math.max(
        minY,
        Math.min(y, maxY)
      );


      bubble.setPosition(
        Math.round(x),
        Math.round(y)
      );

    }
  );


  // ====================================
  // DRAG END
  // ====================================

  ipcMain.on(
    "drag-end",
    () => {

      if (
        !bubble ||
        bubble.isDestroyed()
      ) {
        return;
      }


      dragging = false;


      const [bx, by] =
        bubble.getPosition();


      x = bx;
      y = by;


      // Remains stopped after drop
      frozen = true;


      console.log(
        "Bubble dropped at:",
        x,
        y
      );

    }
  );


  // ====================================
  // SIMPLE CLICK = FREEZE
  // ====================================

  ipcMain.on(
    "bubble-click",
    () => {

      if (
        !bubble ||
        bubble.isDestroyed()
      ) {
        return;
      }


      frozen = true;


      const [bx, by] =
        bubble.getPosition();


      x = bx;
      y = by;


      bubble.webContents.send(
        "freeze-status",
        true
      );


      console.log(
        "Bubble CLICKED - FROZEN"
      );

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