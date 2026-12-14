var FIB_COLOR_CLASSES = [
  "tile-color-f1",   // 1
  "tile-color-f2",   // 2
  "tile-color-f3",   // 3
  "tile-color-f4",   // 5
  "tile-color-f5",   // 8
  "tile-color-f6",   // 13
  "tile-color-f7",   // 21
  "tile-color-f8",   // 34
  "tile-color-f9",   // 55
  "tile-color-f10",  // 89
  "tile-color-f11",  // 144
  "tile-color-f12",  // 233
  "tile-color-f13",  // 377
  "tile-color-f14",  // 610
  "tile-color-f15",  // 987
  "tile-color-f16",  // 1597
  "tile-color-win"   // 2584
];

function getTileColorClass(value) {
  var idx = getFibonacciIndex(value);
  if (idx < 0) {
    if (value <= 1) return "tile-color-f1";
    return "tile-color-super";
  }
  if (idx < FIB_COLOR_CLASSES.length) {
    return FIB_COLOR_CLASSES[idx];
  }
  return "tile-color-super";
}

function AchievementManager(storageManager) {
  this.storageManager = storageManager;
  this.tiles = {};
  this.highestTile = 0;

  this.load();
}

AchievementManager.BASE_TILE_LIMIT = 2584;

AchievementManager.prototype.load = function () {
  var saved = this.storageManager.getAchievements();
  if (!saved) return;

  if (Array.isArray(saved.tiles)) {
    for (var i = 0; i < saved.tiles.length; i++) {
      var val = parseInt(saved.tiles[i], 10);
      if (isFibonacci(val)) {
        this.tiles[val] = true;
        if (val > this.highestTile) {
          this.highestTile = val;
        }
      }
    }
  }
};

AchievementManager.prototype.save = function () {
  this.storageManager.setAchievements({
    version: 2,
    tiles: this.getSortedKeys(this.tiles)
  });
};

AchievementManager.prototype.getSortedKeys = function (map) {
  var keys = Object.keys(map);
  var numbers = [];
  for (var i = 0; i < keys.length; i++) {
    numbers.push(parseInt(keys[i], 10));
  }
  numbers.sort(function (a, b) { return a - b; });
  return numbers;
};

AchievementManager.prototype.recordSingleValue = function (value, unlocked) {
  if (!isFibonacci(value)) {
    return false;
  }

  if (this.tiles[value]) {
    return false;
  }

  this.tiles[value] = true;
  if (value > this.highestTile) {
    this.highestTile = value;
  }

  unlocked.push({
    type: "tile",
    value: value,
    label: "Tile " + value,
    colorClass: getTileColorClass(value)
  });

  return true;
};

AchievementManager.prototype.recordValue = function (value, silent) {
  return this.recordValues([value], silent);
};

AchievementManager.prototype.recordValues = function (values, silent) {
  var unlocked = [];
  var changed = false;

  for (var i = 0; i < values.length; i++) {
    if (this.recordSingleValue(values[i], unlocked)) {
      changed = true;
    }
  }

  if (changed) {
    this.save();
  }

  if (silent || unlocked.length === 0) {
    return [];
  }

  // Show highest newly reached tile first
  unlocked.sort(function (a, b) {
    return b.value - a.value;
  });

  return unlocked;
};

AchievementManager.prototype.getTilesReachedEntries = function () {
  var limit = Math.max(AchievementManager.BASE_TILE_LIMIT, this.highestTile);
  var allTiles = getFibonacciUpTo(limit);
  var items = [];
  var unlockedCount = 0;

  for (var i = 0; i < allTiles.length; i++) {
    var val = allTiles[i];
    var unlocked = Boolean(this.tiles[val]);
    if (unlocked) unlockedCount++;
    items.push({
      value: val,
      unlocked: unlocked,
      colorClass: getTileColorClass(val)
    });
  }

  return {
    limit: limit,
    highestUnlocked: this.highestTile,
    unlockedCount: unlockedCount,
    totalCount: items.length,
    items: items
  };
};

AchievementManager.prototype.getSummary = function () {
  var data = this.getTilesReachedEntries();

  return {
    tilesUnlocked: data.unlockedCount,
    tilesTotal: data.totalCount,
    highestTile: this.highestTile
  };
};
