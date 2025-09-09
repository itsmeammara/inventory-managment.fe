/**
 * Alternative approach to suppress ResizeObserver errors using CSS and debounced observers
 * This method provides multiple strategies to prevent layout thrashing
 */

/**
 * Apply CSS-based fix to prevent ResizeObserver loop errors
 */
export const applyResizeObserverFix = () => {
  // Create a style element to apply the fix
  const style = document.createElement('style');
  style.textContent = `
    /* Prevent ResizeObserver loop errors */
    * {
      box-sizing: border-box;
    }
    
    /* Ensure consistent sizing */
    html, body {
      overflow-x: hidden;
    }
    
    /* Prevent layout shifts */
    .resize-observer-fix {
      contain: layout style paint;
    }
    
    /* Prevent overflow issues */
    .prevent-overflow {
      overflow: hidden;
    }
  `;
  
  document.head.appendChild(style);
  
  // Add resize-observer-fix class to body
  document.body.classList.add('resize-observer-fix');
};

/**
 * Debounced ResizeObserver implementation
 * Use this instead of direct ResizeObserver for better performance
 */
export const createDebouncedResizeObserver = (callback, delay = 16) => {
  let timeoutId;
  
  return new ResizeObserver((entries) => {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => {
      callback(entries);
    }, delay);
  });
};

/**
 * Throttled ResizeObserver implementation
 * Limits the frequency of callback execution
 */
export const createThrottledResizeObserver = (callback, limit = 100) => {
  let inThrottle;
  
  return new ResizeObserver((entries) => {
    if (!inThrottle) {
      callback(entries);
      inThrottle = true;
      setTimeout(() => inThrottle = false, limit);
    }
  });
};

/**
 * Safe ResizeObserver wrapper that handles errors gracefully
 */
export const createSafeResizeObserver = (callback, options = {}) => {
  const { 
    debounceDelay = 16, 
    throttleLimit = null,
    onError = null 
  } = options;

  let observer;
  
  try {
    if (throttleLimit) {
      observer = createThrottledResizeObserver(callback, throttleLimit);
    } else if (debounceDelay) {
      observer = createDebouncedResizeObserver(callback, debounceDelay);
    } else {
      observer = new ResizeObserver(callback);
    }
    
    return observer;
  } catch (error) {
    console.warn('Failed to create ResizeObserver:', error);
    if (onError) onError(error);
    
    // Return a mock observer that does nothing
    return {
      observe: () => {},
      unobserve: () => {},
      disconnect: () => {}
    };
  }
};

/**
 * Apply all available fixes for ResizeObserver issues
 */
export const applyAllResizeObserverFixes = () => {
  // Apply CSS fix
  applyResizeObserverFix();
  
  // Apply global error suppression
  if (window.suppressResizeObserverError) {
    window.suppressResizeObserverError();
  }
};

// Auto-apply fixes when module is imported
if (typeof window !== 'undefined') {
  applyAllResizeObserverFixes();
}
