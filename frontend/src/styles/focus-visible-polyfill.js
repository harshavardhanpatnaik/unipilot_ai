// Focus-visible polyfill for browsers that don't support it natively
// This ensures keyboard navigation users get visible focus indicators
// Based on https://github.com/WICG/focus-visible

(function() {
  // Feature detection for native :focus-visible support
  var root = document.documentElement;

  // Check if browser supports :focus-visible via CSS.supports or computed style
  var supportsFocusVisible = false;

  if (typeof CSS !== 'undefined' && CSS.supports) {
    // Try to detect if :focus-visible is supported
    try {
      supportsFocusVisible = CSS.supports('selector(:focus-visible)');
    } catch (e) {
      // Fallback detection
      var testEl = document.createElement('button');
      var hasPseudo = false;
      try {
        testEl.style.setProperty('outline', 'none', 'important');
        hasPseudo = testEl.style.outline === 'none';
      } catch (e) {}
      supportsFocusVisible = hasPseudo;
    }
  }

  if (supportsFocusVisible) {
    // Browser supports :focus-visible natively - add class for CSS targeting
    root.classList.add('js-focus-visible');
    return;
  }

  // Browser doesn't support :focus-visible - add polyfill class
  root.classList.add('js-focus-visible');

  var isKeyDown = false;

  // Track keyboard usage
  document.addEventListener('keydown', function() {
    isKeyDown = true;
  });

  document.addEventListener('keyup', function() {
    isKeyDown = false;
  });

  // Apply focus-visible class when using keyboard
  document.addEventListener('focus', function(e) {
    if (isKeyDown) {
      e.classList.add('focus-visible');
    }
  }, true);

  // Remove focus-visible class on blur
  document.addEventListener('blur', function(e) {
    e.classList.remove('focus-visible');
  }, true);

  // Also handle mouse/touch to remove focus styles
  document.addEventListener('mousedown', function() {
    isKeyDown = false;
  }, true);

  document.addEventListener('touchstart', function() {
    isKeyDown = false;
  }, true);
})();