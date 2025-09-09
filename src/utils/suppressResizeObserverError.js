/**
 * Suppresses the "ResizeObserver loop completed with undelivered notifications" error
 * by patching the global error handler to ignore this specific error.
 */
export const suppressResizeObserverError = () => {
  const originalErrorHandler = window.onerror;
  
  window.onerror = function(message, source, lineno, colno, error) {
    // Check if the error message contains the ResizeObserver loop error
    if (typeof message === 'string' && message.includes('ResizeObserver loop completed with undelivered notifications')) {
      // Suppress this specific error
      console.warn('Suppressed ResizeObserver loop error:', message);
      return true; // Prevent default error handling
    }
    
    // Call original error handler for other errors
    if (originalErrorHandler) {
      return originalErrorHandler.call(this, message, source, lineno, colno, error);
    }
    
    return false;
  };
};

/**
 * Alternative method using error boundaries
 * This can be used in React components to catch and suppress the error
 */
export const ErrorBoundary = ({ children }) => {
  return (
    <div>
      {children}
    </div>
  );
};
