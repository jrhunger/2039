function MenuManager() {
  this.menuContainer = document.querySelector(".game-menu");
  this.toggleButton  = document.querySelector(".menu-toggle");
  this.dropdown      = document.querySelector(".game-menu-dropdown");
  this.isOpen        = false;

  if (!this.menuContainer || !this.toggleButton || !this.dropdown) {
    return;
  }

  this.bindEvents();
}

MenuManager.prototype.bindEvents = function () {
  var self = this;

  this.toggleButton.addEventListener("click", function (event) {
    event.preventDefault();
    self.toggle();
  });

  // Close menu when clicking New Game (both click and touchend for mobile)
  var restartButton = this.dropdown.querySelector(".restart-button");
  if (restartButton) {
    var closeOnRestart = function () {
      self.close();
    };
    restartButton.addEventListener("click", closeOnRestart);
    restartButton.addEventListener("touchend", closeOnRestart);
  }

  // Close menu when opening Achievements
  var achievementsButton = document.querySelector(".achievements-button");
  if (achievementsButton) {
    achievementsButton.addEventListener("click", function () {
      self.close();
    });
  }

  // Close menu when clicking or tapping outside
  document.addEventListener("mousedown", function (event) {
    if (self.isOpen && !self.menuContainer.contains(event.target)) {
      self.close();
    }
  });

  document.addEventListener("touchstart", function (event) {
    if (self.isOpen && !self.menuContainer.contains(event.target)) {
      self.close();
    }
  });

  // Close menu on Escape or gameplay movement keys
  document.addEventListener("keydown", function (event) {
    if (!self.isOpen) return;

    if (event.key === "Escape" || event.which === 27) {
      event.preventDefault();
      self.close();
      if (self.toggleButton.focus) {
        self.toggleButton.focus();
      }
      return;
    }

    var key = event.which;
    if (key === 37 || key === 38 || key === 39 || key === 40 ||
        key === 65 || key === 68 || key === 83 || key === 87 ||
        key === 72 || key === 74 || key === 75 || key === 76) {
      self.close();
    }
  });
};

MenuManager.prototype.open = function () {
  if (this.isOpen) return;
  this.isOpen = true;
  this.dropdown.hidden = false;
  this.toggleButton.setAttribute("aria-expanded", "true");
};

MenuManager.prototype.close = function () {
  if (!this.isOpen) return;
  this.isOpen = false;
  this.dropdown.hidden = true;
  this.toggleButton.setAttribute("aria-expanded", "false");
};

MenuManager.prototype.toggle = function () {
  if (this.isOpen) {
    this.close();
  } else {
    this.open();
  }
};
