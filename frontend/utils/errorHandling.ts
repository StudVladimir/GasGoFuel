/**
 * API Error Handling Utilities
 * Implements retry logic with exponential backoff and circuit breaker pattern
 * Following KISS principle - simple, clear error handling
 */

interface RetryOptions {
    maxRetries?: number;
    initialDelay?: number;
    maxDelay?: number;
    backoffMultiplier?: number;
    onRetry?: (attempt: number, error: Error) => void;
}

interface CircuitBreakerState {
    failures: number;
    lastFailureTime: number;
    isOpen: boolean;
}

// Circuit breaker state per service
const circuitBreakers = new Map<string, CircuitBreakerState>();

const CIRCUIT_BREAKER_THRESHOLD = 1; // Open after 1 failure (immediate)
const CIRCUIT_BREAKER_TIMEOUT = 10000; // Reset after 10 seconds (shorter)

/**
 * Check if circuit breaker is open for a service
 */
function isCircuitBreakerOpen(serviceKey: string): boolean {
    const state = circuitBreakers.get(serviceKey);
    if (!state || !state.isOpen) return false;

    // Check if timeout has passed
    if (Date.now() - state.lastFailureTime > CIRCUIT_BREAKER_TIMEOUT) {
        // Reset circuit breaker
        circuitBreakers.set(serviceKey, {
            failures: 0,
            lastFailureTime: 0,
            isOpen: false,
        });
        return false;
    }

    return true;
}

/**
 * Record failure for circuit breaker
 */
function recordFailure(serviceKey: string): void {
    const state = circuitBreakers.get(serviceKey) || {
        failures: 0,
        lastFailureTime: 0,
        isOpen: false,
    };

    state.failures += 1;
    state.lastFailureTime = Date.now();

    if (state.failures >= CIRCUIT_BREAKER_THRESHOLD) {
        state.isOpen = true;
        console.warn(`[Circuit Breaker] ${serviceKey} is now OPEN (too many failures)`);
    }

    circuitBreakers.set(serviceKey, state);
}

/**
 * Record success for circuit breaker
 */
function recordSuccess(serviceKey: string): void {
    circuitBreakers.set(serviceKey, {
        failures: 0,
        lastFailureTime: 0,
        isOpen: false,
    });
}

/**
 * Sleep utility for delays
 */
function sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Retry a function with exponential backoff
 * @param fn Function to retry
 * @param options Retry configuration
 * @returns Result of the function
 */
export async function retryWithBackoff<T>(
    fn: () => Promise<T>,
    options: RetryOptions = {}
): Promise<T> {
    const {
        maxRetries = 2, // Only retry twice by default
        initialDelay = 1000,
        maxDelay = 5000,
        backoffMultiplier = 2,
        onRetry,
    } = options;

    let lastError: Error;
    let delay = initialDelay;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
        try {
            const result = await fn();
            return result;
        } catch (error) {
            lastError = error as Error;

            // Don't retry on last attempt
            if (attempt === maxRetries) {
                break;
            }

            // Don't retry on authentication errors (401, 403)
            if (error instanceof Error && error.message.includes('401')) {
                console.log('[Retry] Skipping retry for auth error');
                break;
            }

            // Notify about retry
            if (onRetry) {
                onRetry(attempt + 1, lastError);
            }

            console.log(`[Retry] Attempt ${attempt + 1}/${maxRetries} failed, retrying in ${delay}ms...`);

            // Wait before retrying
            await sleep(delay);

            // Exponential backoff
            delay = Math.min(delay * backoffMultiplier, maxDelay);
        }
    }

    throw lastError!;
}

/**
 * Fetch with circuit breaker and retry logic
 * @param serviceKey Unique key for this service (e.g., 'search-history', 'vehicles')
 * @param fn Function to execute
 * @param options Retry options
 * @param bypassCircuitBreaker If true, skip circuit breaker check (for manual refresh)
 * @returns Result or null on circuit breaker open
 */
export async function fetchWithCircuitBreaker<T>(
    serviceKey: string,
    fn: () => Promise<T>,
    options: RetryOptions = {},
    bypassCircuitBreaker: boolean = false
): Promise<T | null> {
    // Check circuit breaker (unless bypassed for manual refresh)
    if (!bypassCircuitBreaker && isCircuitBreakerOpen(serviceKey)) {
        console.warn(`[Circuit Breaker] ${serviceKey} is OPEN, skipping request`);
        return null;
    }

    try {
        const result = await retryWithBackoff(fn, options);
        recordSuccess(serviceKey);
        return result;
    } catch (error) {
        recordFailure(serviceKey);
        throw error;
    }
}

/**
 * Safe API call wrapper - never throws, returns null on error
 * Use this for non-critical data fetching
 */
export async function safeApiCall<T>(
    fn: () => Promise<T>,
    fallback: T | null = null
): Promise<T | null> {
    try {
        return await fn();
    } catch (error) {
        console.error('[Safe API Call] Error:', error);
        return fallback;
    }
}

/**
 * Check if error is a network error
 */
export function isNetworkError(error: any): boolean {
    return (
        error instanceof TypeError ||
        error.message?.includes('Network request failed') ||
        error.message?.includes('Failed to fetch')
    );
}

/**
 * Check if error is an authentication error
 */
export function isAuthError(error: any): boolean {
    return (
        error.message?.includes('401') ||
        error.message?.includes('403') ||
        error.message?.includes('Unauthorized')
    );
}

/**
 * Get user-friendly error message
 */
export function getUserFriendlyError(error: any): string {
    if (isAuthError(error)) {
        return 'Please log in to continue';
    }

    if (isNetworkError(error)) {
        return 'Network error. Please check your connection.';
    }

    return error.message || 'An unexpected error occurred';
}

/**
 * Reset circuit breaker for a service (useful for manual retry)
 */
export function resetCircuitBreaker(serviceKey: string): void {
    circuitBreakers.delete(serviceKey);
    console.log(`[Circuit Breaker] ${serviceKey} has been reset`);
}
