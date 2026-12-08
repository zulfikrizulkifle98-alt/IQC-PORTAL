/**
 * styles.js - SHARED TAILWIND CLASS STRINGS
 *
 * Ready-made class names for inputs, buttons, panels and category colours,
 * so every page looks the same. Change a look here once instead of in every page.
 */


export const inputCls = 'w-full h-11 px-3 rounded-md border border-line bg-white text-[15px] text-ink placeholder:text-mute/60 disabled:bg-paper disabled:text-mute';
export const btnPrimary = 'inline-flex items-center justify-center gap-2 h-11 px-5 rounded-md bg-brand text-white font-semibold hover:bg-brand-dark disabled:opacity-40 disabled:hover:bg-brand';
export const btnGhost = 'inline-flex items-center justify-center gap-2 h-11 px-5 rounded-md border border-line bg-white font-semibold text-ink hover:bg-paper disabled:opacity-40';
export const panel = 'bg-white border border-line rounded-lg';
// Category colours (defined in styles/widgets.css, .cat-*): new = blue, similar = green, recheck = amber.
export const catSolid = { new: 'cat-solid cat-new', similar: 'cat-solid cat-similar', recheck: 'cat-solid cat-recheck' };
export const catSoft = {
    new: 'cat-soft cat-new',
    similar: 'cat-soft cat-similar',
    recheck: 'cat-soft cat-recheck',
};
export const catSelected = {
    new: 'cat-sel cat-new',
    similar: 'cat-sel cat-similar',
    recheck: 'cat-sel cat-recheck',
};
