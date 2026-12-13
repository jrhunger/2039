function getTileColorClass(value) {
  if (value <= 2) return "tile-color-base";
  if (value <= 7) return "tile-color-low";
  if (!isPrime(value)) return "tile-color-composite";
  if (value >= 2039) return "tile-color-win";

  if (value < 16) return "tile-color-p1";
  if (value < 32) return "tile-color-p2";
  if (value < 64) return "tile-color-p3";
  if (value < 128) return "tile-color-p4";
  if (value < 256) return "tile-color-p5";
  if (value < 512) return "tile-color-p6";
  if (value < 1024) return "tile-color-p7";
  return "tile-color-p8";
}

function getPrimesUpTo(limit) {
  var max = Math.floor(limit);
  if (max < 2) return [];

  var isComposite = new Array(max + 1);
  var primes = [];
  var sqrtMax = Math.floor(Math.sqrt(max));
  var i, j;

  for (i = 2; i <= sqrtMax; i++) {
    if (!isComposite[i]) {
      for (j = i * i; j <= max; j += i) {
        isComposite[j] = true;
      }
    }
  }

  for (i = 2; i <= max; i++) {
    if (!isComposite[i]) {
      primes.push(i);
    }
  }

  return primes;
}

function AchievementManager(storageManager) {
  this.storageManager = storageManager;
  this.primes = {};
  this.composites = {};
  this.milestones = {};
  this.highestPrime = 0;

  this.load();
}

AchievementManager.BASE_PRIME_LIMIT = 100;

AchievementManager.MILESTONES = [
  { id: "composite", label: "Composite \u2265 8", detail: "First non-prime \u2265 8", colorClass: "tile-color-composite" },
  { id: "p1",        label: "Prime > 8",          detail: "11\u201313",             colorClass: "tile-color-p1" },
  { id: "p2",        label: "Prime > 16",         detail: "17\u201331",             colorClass: "tile-color-p2" },
  { id: "p3",        label: "Prime > 32",         detail: "37\u201361",             colorClass: "tile-color-p3" },
  { id: "p4",        label: "Prime > 64",         detail: "67\u2013127",            colorClass: "tile-color-p4" },
  { id: "p5",        label: "Prime > 128",        detail: "131\u2013251",           colorClass: "tile-color-p5" },
  { id: "p6",        label: "Prime > 256",        detail: "257\u2013509",           colorClass: "tile-color-p6" },
  { id: "p7",        label: "Prime > 512",        detail: "521\u20131021",          colorClass: "tile-color-p7" },
  { id: "p8",        label: "Prime > 1024",       detail: "1031\u20132029",         colorClass: "tile-color-p8" },
  { id: "win",       label: "Prime \u2265 2039",  detail: "2039+",                  colorClass: "tile-color-win" }
];

AchievementManager.MILESTONE_BY_ID = (function () {
  var map = {};
  for (var i = 0; i < AchievementManager.MILESTONES.length; i++) {
    var ms = AchievementManager.MILESTONES[i];
    map[ms.id] = ms;
  }
  return map;
})();

AchievementManager.prototype.load = function () {
  var saved = this.storageManager.getAchievements();
  if (!saved) return;

  var i, val, id;

  if (Array.isArray(saved.primes)) {
    for (i = 0; i < saved.primes.length; i++) {
      val = parseInt(saved.primes[i], 10);
      if (val >= 2 && isPrime(val)) {
        this.primes[val] = true;
        if (val > this.highestPrime) {
          this.highestPrime = val;
        }
      }
    }
  }

  if (Array.isArray(saved.composites)) {
    for (i = 0; i < saved.composites.length; i++) {
      val = parseInt(saved.composites[i], 10);
      if (val >= 4 && !isPrime(val)) {
        this.composites[val] = true;
      }
    }
  }

  if (Array.isArray(saved.milestones)) {
    for (i = 0; i < saved.milestones.length; i++) {
      id = saved.milestones[i];
      if (AchievementManager.MILESTONE_BY_ID[id]) {
        this.milestones[id] = true;
      }
    }
  }
};

AchievementManager.prototype.save = function () {
  this.storageManager.setAchievements({
    version: 1,
    primes: this.getSortedKeys(this.primes),
    composites: this.getSortedKeys(this.composites),
    milestones: this.getUnlockedMilestoneIds()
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

AchievementManager.prototype.getUnlockedMilestoneIds = function () {
  var ids = [];
  for (var i = 0; i < AchievementManager.MILESTONES.length; i++) {
    var id = AchievementManager.MILESTONES[i].id;
    if (this.milestones[id]) {
      ids.push(id);
    }
  }
  return ids;
};

AchievementManager.prototype.getMilestoneIdForValue = function (value) {
  if (value < 8) return null;

  if (!isPrime(value)) {
    return "composite";
  }

  if (value >= 2039) return "win";
  if (value >= 1024) return "p8";
  if (value >= 512)  return "p7";
  if (value >= 256)  return "p6";
  if (value >= 128)  return "p5";
  if (value >= 64)   return "p4";
  if (value >= 32)   return "p3";
  if (value >= 16)   return "p2";
  return "p1";
};

AchievementManager.prototype.recordSingleValue = function (value, unlocked) {
  if (typeof value !== "number" || value < 2 || value !== Math.round(value)) {
    return false;
  }

  var changed = false;
  var colorClass = getTileColorClass(value);

  if (isPrime(value)) {
    if (!this.primes[value]) {
      this.primes[value] = true;
      if (value > this.highestPrime) {
        this.highestPrime = value;
      }
      changed = true;
      unlocked.push({
        type: "prime",
        value: value,
        label: String(value),
        colorClass: colorClass
      });
    }
  } else if (value >= 4) {
    if (!this.composites[value]) {
      this.composites[value] = true;
      changed = true;
      unlocked.push({
        type: "composite",
        value: value,
        label: String(value),
        colorClass: colorClass
      });
    }
  }

  var milestoneId = this.getMilestoneIdForValue(value);
  if (milestoneId && !this.milestones[milestoneId]) {
    var ms = AchievementManager.MILESTONE_BY_ID[milestoneId];
    this.milestones[milestoneId] = true;
    changed = true;
    unlocked.push({
      type: "milestone",
      id: ms.id,
      value: value,
      label: ms.label,
      colorClass: ms.colorClass
    });
  }

  return changed;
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

  // Sort milestones first, then primes (highest first), then composites (highest first)
  var typePriority = { milestone: 0, prime: 1, composite: 2 };
  unlocked.sort(function (a, b) {
    var diff = typePriority[a.type] - typePriority[b.type];
    if (diff !== 0) return diff;
    return b.value - a.value;
  });

  return unlocked;
};

AchievementManager.prototype.getMilestoneEntries = function () {
  var entries = [];
  for (var i = 0; i < AchievementManager.MILESTONES.length; i++) {
    var ms = AchievementManager.MILESTONES[i];
    entries.push({
      id: ms.id,
      label: ms.label,
      detail: ms.detail,
      colorClass: ms.colorClass,
      unlocked: Boolean(this.milestones[ms.id])
    });
  }
  return entries;
};

AchievementManager.prototype.getPrimeGridEntries = function () {
  var limit = Math.max(AchievementManager.BASE_PRIME_LIMIT, this.highestPrime);
  var allPrimes = getPrimesUpTo(limit);
  var items = [];
  var unlockedCount = 0;

  for (var i = 0; i < allPrimes.length; i++) {
    var p = allPrimes[i];
    var unlocked = Boolean(this.primes[p]);
    if (unlocked) unlockedCount++;
    items.push({
      value: p,
      unlocked: unlocked,
      colorClass: getTileColorClass(p)
    });
  }

  return {
    limit: limit,
    highestUnlocked: this.highestPrime,
    unlockedCount: unlockedCount,
    totalCount: items.length,
    items: items
  };
};

AchievementManager.prototype.getCompositeGridEntries = function () {
  var composites = this.getSortedKeys(this.composites);
  var items = [];

  for (var i = 0; i < composites.length; i++) {
    var val = composites[i];
    items.push({
      value: val,
      unlocked: true,
      colorClass: getTileColorClass(val)
    });
  }

  return {
    unlockedCount: items.length,
    items: items
  };
};

AchievementManager.prototype.getSummary = function () {
  var milestoneCount = this.getUnlockedMilestoneIds().length;
  var primeCount = Object.keys(this.primes).length;
  var compositeCount = Object.keys(this.composites).length;

  return {
    milestonesUnlocked: milestoneCount,
    milestonesTotal: AchievementManager.MILESTONES.length,
    primesUnlocked: primeCount,
    compositesUnlocked: compositeCount,
    highestPrime: this.highestPrime
  };
};
