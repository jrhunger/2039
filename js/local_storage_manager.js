window.fakeStorage = {
  _data: {},

  setItem: function (id, val) {
    return this._data[id] = String(val);
  },

  getItem: function (id) {
    return this._data.hasOwnProperty(id) ? this._data[id] : undefined;
  },

  removeItem: function (id) {
    return delete this._data[id];
  },

  clear: function () {
    return this._data = {};
  }
};

function LocalStorageManager() {
  this.bestScoreKey     = "2584_bestScore";
  this.gameStateKey     = "2584_gameState";
  this.themeKey         = "theme";
  this.achievementsKey  = "2584_achievements";

  var supported = this.localStorageSupported();
  this.storage = supported ? window.localStorage : window.fakeStorage;
}

LocalStorageManager.prototype.localStorageSupported = function () {
  var testKey = "test";
  var storage = window.localStorage;

  try {
    storage.setItem(testKey, "1");
    storage.removeItem(testKey);
    return true;
  } catch (error) {
    return false;
  }
};

// Best score getters/setters
LocalStorageManager.prototype.getBestScore = function () {
  return this.storage.getItem(this.bestScoreKey) || 0;
};

LocalStorageManager.prototype.setBestScore = function (score) {
  this.storage.setItem(this.bestScoreKey, score);
};

// Game state getters/setters and clearing
LocalStorageManager.prototype.getGameState = function () {
  var stateJSON = this.storage.getItem(this.gameStateKey);
  return stateJSON ? JSON.parse(stateJSON) : null;
};

LocalStorageManager.prototype.setGameState = function (gameState) {
  this.storage.setItem(this.gameStateKey, JSON.stringify(gameState));
};

LocalStorageManager.prototype.clearGameState = function () {
  this.storage.removeItem(this.gameStateKey);
};

// Theme preference getters/setters
LocalStorageManager.prototype.getTheme = function () {
  var theme = this.storage.getItem(this.themeKey);
  return theme === "dark" || theme === "light" ? theme : null;
};

LocalStorageManager.prototype.setTheme = function (theme) {
  this.storage.setItem(this.themeKey, theme);
};

// Achievements getters/setters
LocalStorageManager.prototype.getAchievements = function () {
  var raw = this.storage.getItem(this.achievementsKey);
  if (!raw) return null;

  try {
    var parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch (e) {
    return null;
  }
};

LocalStorageManager.prototype.setAchievements = function (data) {
  this.storage.setItem(this.achievementsKey, JSON.stringify(data));
};
