function GameManager(size, InputManager, Actuator, StorageManager, achievementManager) {
  this.size               = size; // Size of the grid
  this.inputManager       = new InputManager;
  this.storageManager     = new StorageManager;
  this.actuator           = new Actuator;
  this.achievementManager = achievementManager || new AchievementManager(this.storageManager);

  this.startTiles         = 2;

  this.inputManager.on("move", this.move.bind(this));
  this.inputManager.on("restart", this.restart.bind(this));
  this.inputManager.on("keepPlaying", this.keepPlaying.bind(this));
  this.inputManager.on("tileHold", this.showTileHint.bind(this));
  this.inputManager.on("tileHoldRelease", this.releaseTileHint.bind(this));
  this.inputManager.on("dismissHint", this.dismissTileHint.bind(this));

  this.setup();
}

// Restart the game
GameManager.prototype.restart = function () {
  this.actuator.hidePrimeHint();
  this.storageManager.clearGameState();
  this.actuator.continueGame(); // Clear the game won/lost message
  this.setup();
};

// Keep playing after winning (allows going over 2048)
GameManager.prototype.keepPlaying = function () {
  this.actuator.hidePrimeHint();
  this.keepPlaying = true;
  this.actuator.continueGame(); // Clear the game won/lost message
};

// Show next reachable prime merge targets for a long-pressed tile
GameManager.prototype.showTileHint = function (position) {
  if (this.isGameTerminated()) return;

  var tile = this.grid.cellContent(position);
  if (!tile) return;

  var hints = getNextReachablePrimes(tile.value, 5);
  this.actuator.showPrimeHint(tile, hints);
};

// Start the transient auto-hide timer once the user releases the long-press
GameManager.prototype.releaseTileHint = function () {
  this.actuator.scheduleHidePrimeHint(3000);
};

// Immediately hide any active prime hint popover
GameManager.prototype.dismissTileHint = function () {
  this.actuator.hidePrimeHint();
};

// Pause or resume gameplay input (e.g. while Achievements page is open)
GameManager.prototype.setInputPaused = function (paused) {
  if (paused) {
    this.actuator.hidePrimeHint();
  }
  if (this.inputManager && this.inputManager.setInputPaused) {
    this.inputManager.setInputPaused(paused);
  }
};

// Return true if the game is lost, or has won and the user hasn't kept playing
GameManager.prototype.isGameTerminated = function () {
  return this.over || (this.won && !this.keepPlaying);
};

// Set up the game
GameManager.prototype.setup = function () {
  var previousState = this.storageManager.getGameState();

  // Reload the game from a previous game if present
  if (previousState) {
    this.grid        = new Grid(previousState.grid.size,
                                previousState.grid.cells); // Reload grid
    this.score       = previousState.score;
    this.over        = previousState.over;
    this.won         = previousState.won;
    this.keepPlaying = previousState.keepPlaying;
  } else {
    this.grid        = new Grid(this.size);
    this.score       = 0;
    this.over        = false;
    this.won         = false;
    this.keepPlaying = false;

    // Add the initial tiles
    this.addStartTiles();
  }

  // Silently record tiles already present on the board (existing save or initial spawn)
  this.syncBoardAchievementsSilent();

  // Update the actuator
  this.actuate();
};

GameManager.prototype.syncBoardAchievementsSilent = function () {
  if (!this.achievementManager) return;

  var values = [];
  this.grid.eachCell(function (x, y, tile) {
    if (tile) {
      values.push(tile.value);
    }
  });

  if (values.length > 0) {
    this.achievementManager.recordValues(values, true);
  }
};

// Set up the initial tiles to start the game with
GameManager.prototype.addStartTiles = function () {
  for (var i = 0; i < this.startTiles; i++) {
    this.addRandomTile();
  }
};

// Adds a tile in a random position
GameManager.prototype.addRandomTile = function () {
  if (this.grid.cellsAvailable()) {
    var value = Math.random() < 0.9 ? 1 : 2;
    var tile = new Tile(this.grid.randomAvailableCell(), value);

    this.grid.insertTile(tile);
    return tile;
  }
  return null;
};

// Sends the updated grid to the actuator
GameManager.prototype.actuate = function (newAchievements) {
  if (this.storageManager.getBestScore() < this.score) {
    this.storageManager.setBestScore(this.score);
  }

  // Clear the state when the game is over (game over only, not win)
  if (this.over) {
    this.storageManager.clearGameState();
  } else {
    this.storageManager.setGameState(this.serialize());
  }

  this.actuator.actuate(this.grid, {
    score:           this.score,
    over:            this.over,
    won:             this.won,
    bestScore:       this.storageManager.getBestScore(),
    terminated:      this.isGameTerminated(),
    newAchievements: newAchievements || []
  });

};

// Represent the current game as an object
GameManager.prototype.serialize = function () {
  return {
    grid:        this.grid.serialize(),
    score:       this.score,
    over:        this.over,
    won:         this.won,
    keepPlaying: this.keepPlaying
  };
};

// Save all tile positions and remove merger info
GameManager.prototype.prepareTiles = function () {
  this.grid.eachCell(function (x, y, tile) {
    if (tile) {
      tile.mergedFrom = null;
      tile.savePosition();
    }
  });
};

// Move a tile and its representation
GameManager.prototype.moveTile = function (tile, cell) {
  this.grid.cells[tile.x][tile.y] = null;
  this.grid.cells[cell.x][cell.y] = tile;
  tile.updatePosition(cell);
};

// Move tiles on the grid in the specified direction
GameManager.prototype.move = function (direction) {
  // 0: up, 1: right, 2: down, 3: left
  var self = this;

  this.actuator.hidePrimeHint();

  if (this.isGameTerminated()) return; // Don't do anything if the game's over

  var cell, tile;

  var vector        = this.getVector(direction);
  var traversals    = this.buildTraversals(vector);
  var moved         = false;
  var createdValues = [];

  // Save the current tile positions and remove merger information
  this.prepareTiles();

  // Traverse the grid in the right direction and move tiles
  traversals.x.forEach(function (x) {
    traversals.y.forEach(function (y) {
      cell = { x: x, y: y };
      tile = self.grid.cellContent(cell);

      if (tile) {
        var positions = self.findFarthestPosition(cell, vector);
        var next      = self.grid.cellContent(positions.next);

        // Only one merger per row traversal?
        if (next && (next.value === tile.value) && !next.mergedFrom) {
          var merged = new Tile(positions.next, tile.value*2 );
          merged.mergedFrom = [tile, next];

          self.grid.insertTile(merged);
          self.grid.removeTile(tile);

          // Converge the two tiles' positions
          tile.updatePosition(positions.next);

          // Update the score
          self.score += merged.value;
          createdValues.push(merged.value);

          // The mighty 2048 tile
          if (merged.value === 2048) self.won = true;
	} else if (next && isPrime(next.value + tile.value) && !next.mergedFrom) {
          var merged = new Tile(positions.next, tile.value + next.value );
          merged.mergedFrom = [tile, next];

          self.grid.insertTile(merged);
          self.grid.removeTile(tile);

          // Converge the two tiles' positions
          tile.updatePosition(positions.next);

          // Update the score
          self.score += merged.value;
          createdValues.push(merged.value);

          // The mighty 2048 tile
          if (merged.value >= 2048) self.won = true;
        } else {
          self.moveTile(tile, positions.farthest);
        }

        if (!self.positionsEqual(cell, tile)) {
          moved = true; // The tile moved from its original cell!
        }
      }
    });
  });

  if (moved) {
    var spawnedTile = this.addRandomTile();
    if (spawnedTile) {
      createdValues.push(spawnedTile.value);
    }

    var newAchievements = this.achievementManager
      ? this.achievementManager.recordValues(createdValues, false)
      : [];

    if (!this.movesAvailable()) {
      this.over = true; // Game over!
    }

    this.actuate(newAchievements);
  }
};

// Get the vector representing the chosen direction
GameManager.prototype.getVector = function (direction) {
  // Vectors representing tile movement
  var map = {
    0: { x: 0,  y: -1 }, // Up
    1: { x: 1,  y: 0 },  // Right
    2: { x: 0,  y: 1 },  // Down
    3: { x: -1, y: 0 }   // Left
  };

  return map[direction];
};

// Build a list of positions to traverse in the right order
GameManager.prototype.buildTraversals = function (vector) {
  var traversals = { x: [], y: [] };

  for (var pos = 0; pos < this.size; pos++) {
    traversals.x.push(pos);
    traversals.y.push(pos);
  }

  // Always traverse from the farthest cell in the chosen direction
  if (vector.x === 1) traversals.x = traversals.x.reverse();
  if (vector.y === 1) traversals.y = traversals.y.reverse();

  return traversals;
};

GameManager.prototype.findFarthestPosition = function (cell, vector) {
  var previous;

  // Progress towards the vector direction until an obstacle is found
  do {
    previous = cell;
    cell     = { x: previous.x + vector.x, y: previous.y + vector.y };
  } while (this.grid.withinBounds(cell) &&
           this.grid.cellAvailable(cell));

  return {
    farthest: previous,
    next: cell // Used to check if a merge is required
  };
};

GameManager.prototype.movesAvailable = function () {
  return this.grid.cellsAvailable() || this.tileMatchesAvailable();
};

// Check for available matches between tiles (more expensive check)
GameManager.prototype.tileMatchesAvailable = function () {
  var self = this;

  var tile;

  for (var x = 0; x < this.size; x++) {
    for (var y = 0; y < this.size; y++) {
      tile = this.grid.cellContent({ x: x, y: y });

      if (tile) {
        for (var direction = 0; direction < 4; direction++) {
          var vector = self.getVector(direction);
          var cell   = { x: x + vector.x, y: y + vector.y };

          var other  = self.grid.cellContent(cell);

          if (other && ((other.value === tile.value) || (isPrime(other.value + tile.value)))) {
            return true; // These two tiles can be merged
          }
        }
      }
    }
  }

  return false;
};

function isPrime(n) {
   // If n is less than 2 or not an integer then by definition cannot be prime.
   if (n < 2) {return false;}
   if (n != Math.round(n)) {return false;}

   // Check every whole number from 2 to the square root of n. If any divides n, n cannot be prime.
   for (var i = 2; i <= Math.sqrt(n); i++) {
      if (n % i == 0) {return false;}
   }

   return true;
}

// A value can appear on a tile iff stripping all factors of 2 leaves 1 or a prime
// (tiles spawn as 1/2, prime-merges produce primes, and equal-merges double).
function isReachableTileValue(n) {
  if (n < 1 || n !== Math.round(n)) return false;

  while (n % 2 === 0) {
    n = n / 2;
  }

  return n === 1 || isPrime(n);
}

// Return up to `count` primes strictly greater than `value` whose needed
// merge addend (`prime - value`) is a reachable tile value.
function getNextReachablePrimes(value, count) {
  var results = [];
  var targetCount = count || 5;
  var candidate = value + 1;
  var maxChecks = 10000;
  var checks = 0;

  while (results.length < targetCount && checks < maxChecks) {
    if (isPrime(candidate)) {
      var needed = candidate - value;
      if (isReachableTileValue(needed)) {
        results.push({ prime: candidate, needed: needed });
      }
    }
    candidate++;
    checks++;
  }

  return results;
}

GameManager.prototype.positionsEqual = function (first, second) {
  return first.x === second.x && first.y === second.y;
};
