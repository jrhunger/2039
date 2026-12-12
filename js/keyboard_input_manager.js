function KeyboardInputManager() {
  this.events = {};
  this.inputPaused = false;

  if (window.navigator.msPointerEnabled) {
    //Internet Explorer 10 style
    this.eventTouchstart    = "MSPointerDown";
    this.eventTouchmove     = "MSPointerMove";
    this.eventTouchend      = "MSPointerUp";
    this.eventTouchcancel   = "MSPointerCancel";
  } else {
    this.eventTouchstart    = "touchstart";
    this.eventTouchmove     = "touchmove";
    this.eventTouchend      = "touchend";
    this.eventTouchcancel   = "touchcancel";
  }

  this.listen();
}

KeyboardInputManager.prototype.on = function (event, callback) {
  if (!this.events[event]) {
    this.events[event] = [];
  }
  this.events[event].push(callback);
};

KeyboardInputManager.prototype.emit = function (event, data) {
  var callbacks = this.events[event];
  if (callbacks) {
    callbacks.forEach(function (callback) {
      callback(data);
    });
  }
};

KeyboardInputManager.prototype.setInputPaused = function (paused) {
  this.inputPaused = Boolean(paused);
};

KeyboardInputManager.prototype.listen = function () {
  var self = this;

  var map = {
    38: 0, // Up
    39: 1, // Right
    40: 2, // Down
    37: 3, // Left
    75: 0, // Vim up
    76: 1, // Vim right
    74: 2, // Vim down
    72: 3, // Vim left
    87: 0, // W
    68: 1, // D
    83: 2, // S
    65: 3  // A
  };

  // Respond to direction keys
  document.addEventListener("keydown", function (event) {
    if (self.inputPaused) {
      return;
    }

    var modifiers = event.altKey || event.ctrlKey || event.metaKey ||
                    event.shiftKey;
    var mapped    = map[event.which];

    self.emit("dismissHint");

    if (!modifiers) {
      if (mapped !== undefined) {
        event.preventDefault();
        self.emit("move", mapped);
      }
    }

    // R key restarts the game
    if (!modifiers && event.which === 82) {
      self.restart.call(self, event);
    }
  });

  // Respond to button presses
  this.bindButtonPress(".retry-button", this.restart);
  this.bindButtonPress(".restart-button", this.restart);
  this.bindButtonPress(".keep-playing-button", this.keepPlaying);

  // Respond to swipe and long-press events
  var HOLD_DELAY_MS = 400;
  var MOVE_TOLERANCE = 10;
  var touchStartClientX, touchStartClientY;
  var mouseStartX = 0, mouseStartY = 0;
  var holdTimer = null;
  var longPressTriggered = false;
  var mouseDownActive = false;
  var lastTouchTime = 0;
  var gameContainer = document.getElementsByClassName("game-container")[0];

  function cancelHold() {
    if (holdTimer !== null) {
      window.clearTimeout(holdTimer);
      holdTimer = null;
    }
  }

  function startHold(tilePos) {
    cancelHold();
    if (!tilePos) return;

    holdTimer = window.setTimeout(function () {
      holdTimer = null;
      longPressTriggered = true;
      self.emit("tileHold", tilePos);
    }, HOLD_DELAY_MS);
  }

  gameContainer.addEventListener(this.eventTouchstart, function (event) {
    if ((!window.navigator.msPointerEnabled && event.touches.length > 1) ||
        event.targetTouches > 1) {
      cancelHold();
      return; // Ignore if touching with more than 1 finger
    }

    lastTouchTime = Date.now();
    self.emit("dismissHint");
    longPressTriggered = false;

    if (window.navigator.msPointerEnabled) {
      touchStartClientX = event.pageX;
      touchStartClientY = event.pageY;
    } else {
      touchStartClientX = event.touches[0].clientX;
      touchStartClientY = event.touches[0].clientY;
    }

    startHold(self.findTilePosition(event.target, gameContainer));

    event.preventDefault();
  });

  gameContainer.addEventListener(this.eventTouchmove, function (event) {
    event.preventDefault();

    if (holdTimer !== null) {
      var currentX, currentY;
      if (window.navigator.msPointerEnabled) {
        currentX = event.pageX;
        currentY = event.pageY;
      } else if (event.touches && event.touches.length > 0) {
        currentX = event.touches[0].clientX;
        currentY = event.touches[0].clientY;
      } else {
        return;
      }

      if (Math.max(Math.abs(currentX - touchStartClientX),
                   Math.abs(currentY - touchStartClientY)) > MOVE_TOLERANCE) {
        cancelHold();
      }
    }
  });

  gameContainer.addEventListener(this.eventTouchend, function (event) {
    if ((!window.navigator.msPointerEnabled && event.touches.length > 0) ||
        event.targetTouches > 0) {
      return; // Ignore if still touching with one or more fingers
    }

    cancelHold();

    if (longPressTriggered) {
      longPressTriggered = false;
      self.emit("tileHoldRelease");
      return;
    }

    var touchEndClientX, touchEndClientY;

    if (window.navigator.msPointerEnabled) {
      touchEndClientX = event.pageX;
      touchEndClientY = event.pageY;
    } else {
      touchEndClientX = event.changedTouches[0].clientX;
      touchEndClientY = event.changedTouches[0].clientY;
    }

    var dx = touchEndClientX - touchStartClientX;
    var absDx = Math.abs(dx);

    var dy = touchEndClientY - touchStartClientY;
    var absDy = Math.abs(dy);

    if (Math.max(absDx, absDy) > MOVE_TOLERANCE) {
      // (right : left) : (down : up)
      self.emit("move", absDx > absDy ? (dx > 0 ? 1 : 3) : (dy > 0 ? 2 : 0));
    }
  });

  gameContainer.addEventListener(this.eventTouchcancel, function () {
    cancelHold();
    if (longPressTriggered) {
      longPressTriggered = false;
      self.emit("tileHoldRelease");
    }
  });

  // Desktop mouse press-and-hold on a tile
  gameContainer.addEventListener("mousedown", function (event) {
    if (event.button !== 0 || Date.now() - lastTouchTime < 500) {
      return;
    }

    self.emit("dismissHint");
    longPressTriggered = false;

    var tilePos = self.findTilePosition(event.target, gameContainer);
    if (tilePos) {
      mouseDownActive = true;
      mouseStartX = event.clientX;
      mouseStartY = event.clientY;
      startHold(tilePos);
    }
  });

  document.addEventListener("mousemove", function (event) {
    if (!mouseDownActive || holdTimer === null) return;

    if (Math.max(Math.abs(event.clientX - mouseStartX),
                 Math.abs(event.clientY - mouseStartY)) > MOVE_TOLERANCE) {
      cancelHold();
      mouseDownActive = false;
    }
  });

  document.addEventListener("mouseup", function () {
    if (!mouseDownActive && !longPressTriggered) return;

    cancelHold();
    mouseDownActive = false;

    if (longPressTriggered) {
      longPressTriggered = false;
      self.emit("tileHoldRelease");
    }
  });

  // Prevent native long-press context menu over the game board
  gameContainer.addEventListener("contextmenu", function (event) {
    event.preventDefault();
  });

  // Dismiss hint when tapping or clicking outside the board, or resizing
  document.addEventListener("mousedown", function (event) {
    if (!gameContainer.contains(event.target)) {
      self.emit("dismissHint");
    }
  });

  document.addEventListener(this.eventTouchstart, function (event) {
    if (!gameContainer.contains(event.target)) {
      self.emit("dismissHint");
    }
  });

  window.addEventListener("resize", function () {
    self.emit("dismissHint");
  });
};

KeyboardInputManager.prototype.findTilePosition = function (target, container) {
  var el = target;
  while (el && el !== container) {
    if (el.classList && el.classList.contains("game-message")) {
      return null;
    }
    if (el.classList && el.classList.contains("tile")) {
      var x = parseInt(el.getAttribute("data-x"), 10);
      var y = parseInt(el.getAttribute("data-y"), 10);
      if (!isNaN(x) && !isNaN(y)) {
        return { x: x, y: y };
      }
      return null;
    }
    el = el.parentNode;
  }
  return null;
};

KeyboardInputManager.prototype.restart = function (event) {
  event.preventDefault();
  this.emit("restart");
};

KeyboardInputManager.prototype.keepPlaying = function (event) {
  event.preventDefault();
  this.emit("keepPlaying");
};

KeyboardInputManager.prototype.bindButtonPress = function (selector, fn) {
  var button = document.querySelector(selector);
  button.addEventListener("click", fn.bind(this));
  button.addEventListener(this.eventTouchend, fn.bind(this));
};
