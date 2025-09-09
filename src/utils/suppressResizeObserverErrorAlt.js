/**
 * Alternative approach to suppress ResizeObserver errors using CSS
 * This method adds a global style to prevent layout thrashing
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
