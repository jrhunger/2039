Summary:
Achievements provide goals other than just the high tile/score. When an achievement is reached
during gameplay, there should be an ephemeral visual indicator that doesn't interfere with
gameplay (similar to the +### that appear by the score when it increments).

A new button opens the achievements page, which temporarily renders over (or completely replaces 
if that's easier) the play page.

Achievements:
* unlocking new tile colors / number thresholds (you got a tile > 1024)
* unlocking prime numbers - because the game is about primes this is the most involved
  * should be a grid that expands to include all primes up to and including the highest unlocked
  * initially can be populated with all primes up to 100
  * primes that are on the grid but not yet unlocked are in an unshaded box
  * primes that are unlocked are shaded according to their tile color
  * example: after unlocking 139, all the primes between 100 and 139 would be added to the grid and 139 would be shaded
* unlocking non-primes
  * this grid should work similarly to the prime grid except:
    * it is not prepopulated
    * only the unlocked numbers are added
