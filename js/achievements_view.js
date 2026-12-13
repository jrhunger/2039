function AchievementsView(achievementManager, gameManager) {
  this.achievementManager = achievementManager;
  this.gameManager        = gameManager;
  this.isOpen             = false;

  this.playView         = document.querySelector(".play-view");
  this.achievementsView = document.querySelector(".achievements-view");
  this.openButton       = document.querySelector(".achievements-button");
  this.backButton       = document.querySelector(".achievements-back-button");
  this.summaryEl        = document.querySelector(".achievements-summary");
  this.milestonesGrid   = document.querySelector(".achievements-milestones-grid");
  this.primesMeta       = document.querySelector(".achievements-primes-meta");
  this.primesGrid       = document.querySelector(".achievements-primes-grid");
  this.compositesMeta   = document.querySelector(".achievements-composites-meta");
  this.compositesGrid   = document.querySelector(".achievements-composites-grid");

  this.bindEvents();
}

AchievementsView.prototype.bindEvents = function () {
  var self = this;

  if (this.openButton) {
    this.openButton.addEventListener("click", function (event) {
      event.preventDefault();
      self.open();
    });
  }

  if (this.backButton) {
    this.backButton.addEventListener("click", function (event) {
      event.preventDefault();
      self.close();
    });
  }

  document.addEventListener("keydown", function (event) {
    if (!self.isOpen) return;
    if (event.key === "Escape" || event.which === 27) {
      event.preventDefault();
      self.close();
    }
  });
};

AchievementsView.prototype.open = function () {
  if (!this.playView || !this.achievementsView) return;

  this.isOpen = true;
  this.render();

  this.playView.hidden = true;
  this.achievementsView.hidden = false;

  if (this.gameManager && this.gameManager.setInputPaused) {
    this.gameManager.setInputPaused(true);
  }

  if (this.backButton && this.backButton.focus) {
    this.backButton.focus();
  }
};

AchievementsView.prototype.close = function () {
  if (!this.isOpen || !this.playView || !this.achievementsView) return;

  this.isOpen = false;
  this.achievementsView.hidden = true;
  this.playView.hidden = false;

  if (this.gameManager && this.gameManager.setInputPaused) {
    this.gameManager.setInputPaused(false);
  }

  if (this.openButton && this.openButton.focus) {
    this.openButton.focus();
  }
};

AchievementsView.prototype.clearElement = function (el) {
  while (el && el.firstChild) {
    el.removeChild(el.firstChild);
  }
};

AchievementsView.prototype.digitClass = function (value) {
  if (value >= 10000) return "cell-digits-5";
  if (value >= 1000) return "cell-digits-4";
  if (value >= 100) return "cell-digits-3";
  return "";
};

AchievementsView.prototype.render = function () {
  this.renderSummary();
  this.renderMilestones();
  this.renderPrimes();
  this.renderComposites();
};

AchievementsView.prototype.renderSummary = function () {
  if (!this.summaryEl) return;

  var summary = this.achievementManager.getSummary();
  this.summaryEl.textContent =
    summary.milestonesUnlocked + "/" + summary.milestonesTotal + " tiers \u00b7 " +
    summary.primesUnlocked + " primes \u00b7 " +
    summary.compositesUnlocked + " non-primes";
};

AchievementsView.prototype.renderMilestones = function () {
  if (!this.milestonesGrid) return;

  this.clearElement(this.milestonesGrid);
  var entries = this.achievementManager.getMilestoneEntries();
  var fragment = document.createDocumentFragment();

  for (var i = 0; i < entries.length; i++) {
    var entry = entries[i];
    var card = document.createElement("div");
    card.className = "achievement-milestone " +
      (entry.unlocked ? "is-unlocked " + entry.colorClass : "is-locked");

    var label = document.createElement("div");
    label.className = "achievement-milestone-label";
    label.textContent = entry.label;

    var detail = document.createElement("div");
    detail.className = "achievement-milestone-detail";
    detail.textContent = entry.detail;

    card.appendChild(label);
    card.appendChild(detail);
    fragment.appendChild(card);
  }

  this.milestonesGrid.appendChild(fragment);
};

AchievementsView.prototype.renderPrimes = function () {
  if (!this.primesGrid) return;

  this.clearElement(this.primesGrid);
  var data = this.achievementManager.getPrimeGridEntries();

  if (this.primesMeta) {
    var metaText = data.unlockedCount + " / " + data.totalCount;
    if (data.limit > AchievementManager.BASE_PRIME_LIMIT) {
      metaText += " (up to " + data.limit + ")";
    } else {
      metaText += " (up to 100)";
    }
    this.primesMeta.textContent = metaText;
  }

  var fragment = document.createDocumentFragment();
  for (var i = 0; i < data.items.length; i++) {
    var item = data.items[i];
    var cell = document.createElement("div");
    var classes = ["achievement-cell"];

    if (item.unlocked) {
      classes.push("is-unlocked", item.colorClass);
    } else {
      classes.push("is-locked");
    }

    var dClass = this.digitClass(item.value);
    if (dClass) classes.push(dClass);

    cell.className = classes.join(" ");
    cell.textContent = item.value;
    fragment.appendChild(cell);
  }

  this.primesGrid.appendChild(fragment);
};

AchievementsView.prototype.renderComposites = function () {
  if (!this.compositesGrid) return;

  this.clearElement(this.compositesGrid);
  var data = this.achievementManager.getCompositeGridEntries();

  if (this.compositesMeta) {
    this.compositesMeta.textContent = data.unlockedCount === 0
      ? "None yet"
      : data.unlockedCount + " unlocked";
  }

  if (data.items.length === 0) {
    var empty = document.createElement("p");
    empty.className = "achievements-empty";
    empty.textContent = "Merge matching tiles to unlock non-prime numbers (4, 6, 8, \u2026).";
    this.compositesGrid.appendChild(empty);
    return;
  }

  var fragment = document.createDocumentFragment();
  for (var i = 0; i < data.items.length; i++) {
    var item = data.items[i];
    var cell = document.createElement("div");
    var classes = ["achievement-cell", "is-unlocked", item.colorClass];

    var dClass = this.digitClass(item.value);
    if (dClass) classes.push(dClass);

    cell.className = classes.join(" ");
    cell.textContent = item.value;
    fragment.appendChild(cell);
  }

  this.compositesGrid.appendChild(fragment);
};
