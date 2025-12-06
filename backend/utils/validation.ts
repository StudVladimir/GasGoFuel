/**
 * Common validation utilities
 * Following DRY principle - reusable validators
 */

/**
 * Validate required fields in object
 */
export function validateRequired(
    obj: any,
    fields: string[]
): { valid: boolean; missing: string[] } {
    const missing = fields.filter((field) => !obj[field]);
    return {
        valid: missing.length === 0,
        missing,
    };
}

/**
 * Validate positive number
 */
export function validatePositiveNumber(
    value: any,
    fieldName: string
): { valid: boolean; error?: string } {
    const num = Number(value);
    if (isNaN(num)) {
        return { valid: false, error: `${fieldName} must be a number` };
    }
    if (num <= 0) {
        return { valid: false, error: `${fieldName} must be positive` };
    }
    return { valid: true };
}

/**
 * Validate string length
 */
export function validateStringLength(
    value: string,
    fieldName: string,
    min: number,
    max: number
): { valid: boolean; error?: string } {
    if (typeof value !== 'string') {
        return { valid: false, error: `${fieldName} must be a string` };
    }
    if (value.length < min) {
        return {
            valid: false,
            error: `${fieldName} must be at least ${min} characters`,
        };
    }
    if (value.length > max) {
        return {
            valid: false,
            error: `${fieldName} must be at most ${max} characters`,
        };
    }
    return { valid: true };
}

/**
 * Validate enum value
 */
export function validateEnum<T>(
    value: any,
    fieldName: string,
    allowedValues: T[]
): { valid: boolean; error?: string } {
    if (!allowedValues.includes(value)) {
        return {
            valid: false,
            error: `${fieldName} must be one of: ${allowedValues.join(', ')}`,
        };
    }
    return { valid: true };
}
