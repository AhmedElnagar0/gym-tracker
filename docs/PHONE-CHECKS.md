# iPhone checks still to do

Built and tested on the laptop, not yet tried on the phone. Export a backup before starting.
When a section passes, note it in docs/PLAN.md and delete it here.

## Number pad: select on tap
1. In a workout, log a set of 60 × 8. The next set opens with weight 60 filled in.
2. Tap **Weight**: the 60 is highlighted. Type 7: it becomes 7, not 607.
3. Tap a highlighted value again: the highlight goes. Typing now adds to the end, and ⌫ removes one digit.
4. Tap a saved set to edit it: its reps are highlighted, and typing replaces them.

## M7: Splits
1. Splits → New split → **Use Push / Pull / Legs**: 6 days with exercises, marked Active.
2. Open Push B: reorder two exercises, change a set target, remove one, add one (By muscle). Back
   returns to the day, then to the split.
3. Create the same premade split again: it is named "… 2" and has the original exercises.
4. Create a blank split, add two days, rename them. Switch it to **By weekday** and map Mon / Wed / Fri.
5. Make it active: the first split is no longer active. Force-quit and reopen: everything is kept.
6. Delete the spare splits. An exercise that a split uses can't be deleted.

## M8: Today's workout
1. With Push / Pull / Legs active in rotation, Today suggests a day. Start it: its exercises are listed
   in order with "0/4 sets".
2. Open one: there is a dashed row for each target set. Log them all: the overview shows ✓ and "4/4 sets".
3. Finish: Today says "✓ Push A done today" and "Next: Pull A". History shows the day's name.
4. **Choose another day**, do Legs A: the next suggestion is Push B (the one after Legs A).
5. Delete that workout in History: the suggestion moves back.
6. Set the split to **By weekday**: Today shows the mapped day, or "Rest day" with **Train anyway**.
7. Leave the app open overnight: in the morning, Today shows the new day by itself.

## M9: Machine photos
1. Exercises → Bench Press → **Add photo** → Take photo (allow the camera for Expo Go). It is the right
   way up, and shows on the page and as a thumbnail in the Exercises list.
2. Its variants show the same photo ("Photo from Bench Press"). Add a different one to a variant, from
   the library: only that variant changes.
3. In a workout: thumbnail in the overview, large photo on the logging screen, hidden while the number
   pad is open. Tap it: full screen, pinch to zoom.
4. Replace a photo, then delete it: a variant goes back to its parent's.
5. Say no to camera access (iPhone Settings → Expo Go): the app explains and offers to open Settings.
6. Export a backup with photos, change a photo, then restore the backup: the old photo is back.
