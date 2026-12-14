// Wait till the browser is ready to render the game (avoids glitches)
window.requestAnimationFrame(function () {
  var storageManager = new LocalStorageManager();
  var achievementManager = new AchievementManager(storageManager);

  new ThemeManager(LocalStorageManager);
  new MenuManager();
  var gameManager = new GameManager(
    4,
    KeyboardInputManager,
    HTMLActuator,
    LocalStorageManager,
    achievementManager
  );
  new AchievementsView(achievementManager, gameManager);
});
