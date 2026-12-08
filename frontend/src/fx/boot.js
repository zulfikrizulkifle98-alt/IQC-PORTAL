/**
 * boot.js - RUNS FIRST, BEFORE THE PAGE APPEARS
 *
 * Reads the saved settings and sets "animations on" and "dark mode" straight away,
 * so the page does not flash the wrong theme when it loads.
 */
/* Runs first: sets the animation and dark-mode classes before the page paints. */
(function(){var d=document.documentElement,rm=false;try{rm=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches}catch(e){}var s=null,th=null;try{s=localStorage.getItem('iqc-fx');th=localStorage.getItem('iqc-theme')}catch(e){}if(s==='on'||(s!=='off'&&!rm))d.classList.add('fx-on');if(th==='dark'){d.setAttribute('data-theme','dark');}})();
