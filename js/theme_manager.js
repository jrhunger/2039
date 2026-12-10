function ThemeManager(StorageManager) {
  this.storageManager = new StorageManager();
  this.toggleButton = document.querySelector(".theme-toggle");
  this.mediaQuery = window.matchMedia
    ? window.matchMedia("(prefers-color-scheme: dark)")
    : null;

  this.init();
}

ThemeManager.prototype.init = function () {
  var self = this;
  var saved = this.storageManager.getTheme();

  if (saved) {
    document.documentElement.setAttribute("data-theme", saved);
  }

  this.updateButton();

  if (this.toggleButton) {
    this.toggleButton.addEventListener("click", function () {
      self.toggle();
    });
  }

  if (this.mediaQuery) {
    var onSystemChange = function () {
      if (!self.storageManager.getTheme()) {
        self.updateButton();
      }
    };

    if (this.mediaQuery.addEventListener) {
      this.mediaQuery.addEventListener("change", onSystemChange);
    } else if (this.mediaQuery.addListener) {
      this.mediaQuery.addListener(onSystemChange);
    }
  }
};

ThemeManager.prototype.isDark = function () {
  var explicit = document.documentElement.getAttribute("data-theme");
  if (explicit === "dark") return true;
  if (explicit === "light") return false;
  return Boolean(this.mediaQuery && this.mediaQuery.matches);
};

ThemeManager.prototype.toggle = function () {
  var nextTheme = this.isDark() ? "light" : "dark";
  document.documentElement.setAttribute("data-theme", nextTheme);
  this.storageManager.setTheme(nextTheme);
  this.updateButton();
};

ThemeManager.prototype.updateButton = function () {
  if (!this.toggleButton) return;
  var dark = this.isDark();
  this.toggleButton.textContent = dark ? "Light Mode" : "Dark Mode";
  this.toggleButton.setAttribute("aria-pressed", dark ? "true" : "false");
};
