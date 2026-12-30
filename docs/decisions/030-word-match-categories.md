# 030: Every Word Match level is a category (2026-12-30)

- **Owner's request:** more categories, and no levels that are not categories.
- **Added:** Fruits, Vegetables, Clothes, Beach, At home, Dishes and School. "Dishes" is things on the table (plate, bowl, fork); meals are in Food.
- **Removed:** the three Short words levels and Bigger words (turned off in `flags.js`, so they can come back). Level Reading teaches short words. Counting stays: numbers are a category.
- **19 levels.** Medals come after Levels 6, 13 and 19. A new game now starts with Colors.
- **A game saved on a removed level** keeps its hearts and level number, and gets the category now at that number.
- **No mushroom in Vegetables:** the OpenMoji picture is a poisonous toadstool.
- **Pictures** are OpenMoji's or our own (`scripts/draw_word_art.py`). Things that look alike, such as a cup and a mug, are never in the same round.
