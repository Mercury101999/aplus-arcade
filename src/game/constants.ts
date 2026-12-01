export const ROUND_SIZE = 10;

/** XP granted for any submitted answer, before correct-answer bonuses. */
export const PARTICIPATION_XP = 5;

/** Extra XP for a correct answer on top of participation. */
export const CORRECT_XP = 5;

/** Extra XP when a correct answer was marked Somewhat. */
export const SOMEWHAT_BONUS_XP = 5;

/** Extra XP when a correct answer was marked Sure. */
export const SURE_BONUS_XP = 10;

/** XP required to leave level 1. Each later level costs 80 XP more than the one before it. */
export const LEVEL_BASE_XP = 80;

/** Version 1 progress blob. Still written so a version 2 save can be rebuilt from it. */
export const STORAGE_KEY = 'aplus-arcade.progress.v1';

/** Version 2 save: the version 1 progress plus custom questions and the round filter. */
export const STORAGE_KEY_V2 = 'aplus-arcade.save.v2';

export const SAVE_VERSION = 2;

export const ACCURACY_SOLID_PERCENT = 70;
