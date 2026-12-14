function AchievementsView(achievementManager, gameManager) {
  this.achievementManager = achievementManager;
  this.gameManager        = gameManager;
  this.isOpen             = false;

  this.playView         = document.querySelector(".play-view");
  this.achievementsView = document.querySelector(".achievements-view");
  this.openButton       = document.querySelector(".achievements-button");
  this.backButton       = document.querySelector(".achievements-back-button");
  this.summaryEl        = document.querySelector(".achievements-summary");
  this.tilesMeta        = document.querySelector(".achievements-tiles-meta");
  this.tilesGrid        = document.querySelector(".achievements-tiles-grid");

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
  this.renderTilesReached();
};

AchievementsView.prototype.renderSummary = function () {
  if (!this.summaryEl) return;

  var summary = this.achievementManager.getSummary();
  var text = summary.tilesUnlocked + " / " + summary.tilesTotal + " tiles reached";
  if (summary.highestTile > 0) {
    text += " \u00b7 Highest: " + summary.highestTile;
  }
  this.summaryEl.textContent = text;
};

AchievementsView.prototype.renderTilesReached = function () {
  if (!this.tilesGrid) return;

  this.clearElement(this.tilesGrid);
  var data = this.achievementManager.getTilesReachedEntries();

  if (this.tilesMeta) {
    var metaText = data.unlockedCount + " / " + data.totalCount;
    if (data.limit > AchievementManager.BASE_TILE_LIMIT) {
      metaText += " (up to " + data.limit + ")";
    }
    this.tilesMeta.textContent = metaText;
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

  this.tilesGrid.appendChild(fragment);
};
