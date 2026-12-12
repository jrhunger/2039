function HTMLActuator() {
  this.gameContainer          = document.querySelector(".game-container");
  this.tileContainer          = document.querySelector(".tile-container");
  this.scoreContainer         = document.querySelector(".score-container");
  this.bestContainer          = document.querySelector(".best-container");
  this.messageContainer       = document.querySelector(".game-message");
  this.primeHintContainer     = document.querySelector(".prime-hint");
  this.achievementToastAnchor = document.querySelector(".achievement-toast-anchor");

  this.score          = 0;
  this.hintHideTimer  = null;
  this.hintTargetTile = null;
}

HTMLActuator.prototype.actuate = function (grid, metadata) {
  var self = this;

  window.requestAnimationFrame(function () {
    self.clearContainer(self.tileContainer);

    grid.cells.forEach(function (column) {
      column.forEach(function (cell) {
        if (cell) {
          self.addTile(cell);
        }
      });
    });

    self.updateScore(metadata.score);
    self.updateBestScore(metadata.bestScore);

    if (metadata.newAchievements && metadata.newAchievements.length > 0) {
      self.showAchievementIndicators(metadata.newAchievements);
    }

    if (metadata.terminated) {
      if (metadata.over) {
        self.message(false); // You lose
      } else if (metadata.won) {
        self.message(true); // You win!
      }
    }

  });
};

// Continues the game (both restart and keep playing)
HTMLActuator.prototype.continueGame = function () {
  this.clearMessage();
};

HTMLActuator.prototype.clearContainer = function (container) {
  while (container.firstChild) {
    container.removeChild(container.firstChild);
  }
};

HTMLActuator.prototype.addTile = function (tile) {
  var self = this;

  var wrapper   = document.createElement("div");
  var inner     = document.createElement("div");
  var position  = tile.previousPosition || { x: tile.x, y: tile.y };
  var positionClass = this.positionClass(position);

  // We can't use classlist because it somehow glitches when replacing classes
  var classes = ["tile", "tile-" + tile.value, positionClass];

  var colorClass = this.colorClass(tile.value);
  if (colorClass) {
    classes.push(colorClass);
  }

  if (tile.value >= 10000) {
    classes.push("tile-digits-5");
  } else if (tile.value >= 1000) {
    classes.push("tile-digits-4");
  } else if (tile.value >= 100) {
    classes.push("tile-digits-3");
  }

  this.applyClasses(wrapper, classes);
  wrapper.setAttribute("data-x", tile.x);
  wrapper.setAttribute("data-y", tile.y);

  inner.classList.add("tile-inner");
  inner.textContent = tile.value;

  if (tile.previousPosition) {
    // Make sure that the tile gets rendered in the previous position first
    window.requestAnimationFrame(function () {
      classes[2] = self.positionClass({ x: tile.x, y: tile.y });
      self.applyClasses(wrapper, classes); // Update the position
    });
  } else if (tile.mergedFrom) {
    classes.push("tile-merged");
    this.applyClasses(wrapper, classes);
  wrapper.setAttribute("data-x", tile.x);
  wrapper.setAttribute("data-y", tile.y);

    // Render the tiles that merged
    tile.mergedFrom.forEach(function (merged) {
      self.addTile(merged);
    });
  } else {
    classes.push("tile-new");
    this.applyClasses(wrapper, classes);
  wrapper.setAttribute("data-x", tile.x);
  wrapper.setAttribute("data-y", tile.y);
  }

  // Add the inner part of the tile to the wrapper
  wrapper.appendChild(inner);

  // Put the tile on the board
  this.tileContainer.appendChild(wrapper);
};

HTMLActuator.prototype.applyClasses = function (element, classes) {
  element.setAttribute("class", classes.join(" "));
};

HTMLActuator.prototype.colorClass = function (value) {
  return getTileColorClass(value);
};

HTMLActuator.prototype.normalizePosition = function (position) {
  return { x: position.x + 1, y: position.y + 1 };
};

HTMLActuator.prototype.positionClass = function (position) {
  position = this.normalizePosition(position);
  return "tile-position-" + position.x + "-" + position.y;
};

HTMLActuator.prototype.updateScore = function (score) {
  this.clearContainer(this.scoreContainer);

  var difference = score - this.score;
  this.score = score;

  this.scoreContainer.textContent = this.score;

  if (difference > 0) {
    var addition = document.createElement("div");
    addition.classList.add("score-addition");
    addition.textContent = "+" + difference;

    this.scoreContainer.appendChild(addition);
  }
};

HTMLActuator.prototype.updateBestScore = function (bestScore) {
  this.bestContainer.textContent = bestScore;
};

HTMLActuator.prototype.showAchievementIndicators = function (unlocks) {
  if (!this.achievementToastAnchor || !unlocks || !unlocks.length) {
    return;
  }

  var self = this;
  var maxVisible = 4;
  var itemsToShow = unlocks.slice(0, maxVisible);

  if (unlocks.length > maxVisible) {
    itemsToShow = unlocks.slice(0, maxVisible - 1);
    itemsToShow.push({
      type: "overflow",
      label: "+" + (unlocks.length - (maxVisible - 1)) + " more"
    });
  }

  for (var i = 0; i < itemsToShow.length; i++) {
    (function (item, index) {
      window.setTimeout(function () {
        self.spawnAchievementIndicator(item, index);
      }, index * 160);
    })(itemsToShow[i], i);
  }
};

HTMLActuator.prototype.spawnAchievementIndicator = function (item, index) {
  if (!this.achievementToastAnchor) return;

  var badge = document.createElement("div");
  var classes = ["achievement-float"];

  if (item.type === "milestone") {
    classes.push("achievement-float-milestone");
    if (item.colorClass) classes.push(item.colorClass);
    badge.textContent = "\u2605 " + item.label;
  } else if (item.type === "prime") {
    classes.push("achievement-float-number", "achievement-float-prime");
    if (item.colorClass) classes.push(item.colorClass);
    badge.textContent = "Prime " + item.value;
  } else if (item.type === "composite") {
    classes.push("achievement-float-number", "achievement-float-composite");
    if (item.colorClass) classes.push(item.colorClass);
    badge.textContent = "New " + item.value;
  } else {
    classes.push("achievement-float-number", "achievement-float-overflow");
    badge.textContent = item.label;
  }

  badge.className = classes.join(" ");
  if (index > 0) {
    badge.style.marginTop = (-index * 4) + "px";
  }

  var removed = false;
  function cleanup() {
    if (removed) return;
    removed = true;
    if (badge.parentNode) {
      badge.parentNode.removeChild(badge);
    }
  }

  badge.addEventListener("animationend", cleanup);
  badge.addEventListener("webkitAnimationEnd", cleanup);
  window.setTimeout(cleanup, 1800);

  this.achievementToastAnchor.appendChild(badge);
};

HTMLActuator.prototype.message = function (won) {
  var type    = won ? "game-won" : "game-over";
  var message = won ? "You win!" : "Game over!";

  this.messageContainer.classList.add(type);
  this.messageContainer.getElementsByTagName("p")[0].textContent = message;
};

HTMLActuator.prototype.clearMessage = function () {
  // IE only takes one value to remove at a time.
  this.messageContainer.classList.remove("game-won");
  this.messageContainer.classList.remove("game-over");
};

HTMLActuator.prototype.showPrimeHint = function (tile, hints) {
  if (!this.primeHintContainer || !this.gameContainer || !hints || !hints.length) {
    return;
  }

  this.hidePrimeHint();

  var selector = '.tile[data-x="' + tile.x + '"][data-y="' + tile.y + '"]';
  var matches = this.tileContainer.querySelectorAll(selector);
  if (!matches.length) return;

  var tileEl = matches[matches.length - 1];
  tileEl.classList.add("tile-hint-target");
  this.hintTargetTile = tileEl;

  this.clearContainer(this.primeHintContainer);

  var title = document.createElement("div");
  title.className = "prime-hint-title";
  title.textContent = "From " + tile.value;
  this.primeHintContainer.appendChild(title);

  var list = document.createElement("ul");
  list.className = "prime-hint-list";

  for (var i = 0; i < hints.length; i++) {
    var hint = hints[i];
    var item = document.createElement("li");
    item.className = "prime-hint-item";

    var dot = document.createElement("span");
    dot.className = "prime-hint-dot " + this.colorClass(hint.prime);

    var primeSpan = document.createElement("span");
    primeSpan.className = "prime-hint-prime";
    primeSpan.textContent = hint.prime;

    var addSpan = document.createElement("span");
    addSpan.className = "prime-hint-add";
    addSpan.textContent = "(+" + hint.needed + ")";

    item.appendChild(dot);
    item.appendChild(primeSpan);
    item.appendChild(addSpan);
    list.appendChild(item);
  }

  this.primeHintContainer.appendChild(list);

  var containerRect = this.gameContainer.getBoundingClientRect();
  var tileRect = tileEl.getBoundingClientRect();
  var popoverWidth = this.primeHintContainer.offsetWidth;
  var popoverHeight = this.primeHintContainer.offsetHeight;
  var edgePadding = 8;
  var gap = 12;

  var tileCenterX = (tileRect.left - containerRect.left) + (tileRect.width / 2);
  var left = tileCenterX - (popoverWidth / 2);
  var maxLeft = containerRect.width - popoverWidth - edgePadding;
  if (left < edgePadding) left = edgePadding;
  if (left > maxLeft) left = Math.max(edgePadding, maxLeft);

  var placeBelow = (tile.y === 0) || (tileRect.top - popoverHeight - gap - 4 < 0);
  var top = placeBelow
    ? (tileRect.bottom - containerRect.top) + gap
    : (tileRect.top - containerRect.top) - popoverHeight - gap;

  var arrowLeft = tileCenterX - left;
  var minArrow = 18;
  var maxArrow = Math.max(minArrow, popoverWidth - 18);
  if (arrowLeft < minArrow) arrowLeft = minArrow;
  if (arrowLeft > maxArrow) arrowLeft = maxArrow;

  this.primeHintContainer.style.left = Math.round(left) + "px";
  this.primeHintContainer.style.top = Math.round(top) + "px";
  this.primeHintContainer.style.setProperty("--hint-arrow-left", Math.round(arrowLeft) + "px");
  this.primeHintContainer.classList.remove("prime-hint-above");
  this.primeHintContainer.classList.remove("prime-hint-below");
  this.primeHintContainer.classList.add(placeBelow ? "prime-hint-below" : "prime-hint-above");
  this.primeHintContainer.setAttribute("aria-hidden", "false");
  this.primeHintContainer.classList.add("prime-hint-visible");
};

HTMLActuator.prototype.scheduleHidePrimeHint = function (delayMs) {
  var self = this;
  if (!this.primeHintContainer ||
      !this.primeHintContainer.classList.contains("prime-hint-visible")) {
    return;
  }

  if (this.hintHideTimer !== null) {
    window.clearTimeout(this.hintHideTimer);
  }

  this.hintHideTimer = window.setTimeout(function () {
    self.hintHideTimer = null;
    self.hidePrimeHint();
  }, delayMs || 3000);
};

HTMLActuator.prototype.hidePrimeHint = function () {
  if (this.hintHideTimer !== null) {
    window.clearTimeout(this.hintHideTimer);
    this.hintHideTimer = null;
  }

  if (this.hintTargetTile) {
    this.hintTargetTile.classList.remove("tile-hint-target");
    this.hintTargetTile = null;
  }

  if (this.primeHintContainer) {
    this.primeHintContainer.classList.remove("prime-hint-visible");
    this.primeHintContainer.setAttribute("aria-hidden", "true");
  }
};
