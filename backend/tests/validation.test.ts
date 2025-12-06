/**
 * Tests for validation utilities
 * Tests reusable validation functions
 */
import {
    validateRequired,
    validatePositiveNumber,
    validateStringLength,
    validateEnum,
} from '../utils/validation';

describe('Validation Utilities', () => {
    describe('validateRequired', () => {
        it('should return valid when all fields are present', () => {
            const obj = { name: 'John', age: 30, email: 'john@example.com' };
            const result = validateRequired(obj, ['name', 'age', 'email']);

            expect(result.valid).toBe(true);
            expect(result.missing).toHaveLength(0);
        });

        it('should return invalid when fields are missing', () => {
            const obj = { name: 'John' };
            const result = validateRequired(obj, ['name', 'age', 'email']);

            expect(result.valid).toBe(false);
            expect(result.missing).toEqual(['age', 'email']);
        });

        it('should handle empty object', () => {
            const obj = {};
            const result = validateRequired(obj, ['name', 'age']);

            expect(result.valid).toBe(false);
            expect(result.missing).toEqual(['name', 'age']);
        });

        it('should handle null/undefined values as missing', () => {
            const obj = { name: null, age: undefined };
            const result = validateRequired(obj, ['name', 'age']);

            expect(result.valid).toBe(false);
            expect(result.missing).toEqual(['name', 'age']);
        });
    });

    describe('validatePositiveNumber', () => {
        it('should return valid for positive numbers', () => {
            const result = validatePositiveNumber(10, 'count');

            expect(result.valid).toBe(true);
            expect(result.error).toBeUndefined();
        });

        it('should return valid for positive decimals', () => {
            const result = validatePositiveNumber(10.5, 'price');

            expect(result.valid).toBe(true);
        });

        it('should return invalid for zero', () => {
            const result = validatePositiveNumber(0, 'count');

            expect(result.valid).toBe(false);
            expect(result.error).toContain('must be positive');
        });

        it('should return invalid for negative numbers', () => {
            const result = validatePositiveNumber(-5, 'count');

            expect(result.valid).toBe(false);
            expect(result.error).toContain('must be positive');
        });

        it('should return invalid for non-numbers', () => {
            const result = validatePositiveNumber('invalid', 'count');

            expect(result.valid).toBe(false);
            expect(result.error).toContain('must be a number');
        });

        it('should handle string numbers', () => {
            const result = validatePositiveNumber('10', 'count');

            expect(result.valid).toBe(true);
        });
    });

    describe('validateStringLength', () => {
        it('should return valid for strings within range', () => {
            const result = validateStringLength('Hello', 'name', 1, 10);

            expect(result.valid).toBe(true);
            expect(result.error).toBeUndefined();
        });

        it('should return invalid for strings too short', () => {
            const result = validateStringLength('Hi', 'name', 5, 10);

            expect(result.valid).toBe(false);
            expect(result.error).toContain('at least 5 characters');
        });

        it('should return invalid for strings too long', () => {
            const result = validateStringLength('Hello World!', 'name', 1, 5);

            expect(result.valid).toBe(false);
            expect(result.error).toContain('at most 5 characters');
        });

        it('should return invalid for non-strings', () => {
            const result = validateStringLength(123 as any, 'name', 1, 10);

            expect(result.valid).toBe(false);
            expect(result.error).toContain('must be a string');
        });

        it('should handle exact min length', () => {
            const result = validateStringLength('Hello', 'name', 5, 10);

            expect(result.valid).toBe(true);
        });

        it('should handle exact max length', () => {
            const result = validateStringLength('Hello', 'name', 1, 5);

            expect(result.valid).toBe(true);
        });
    });

    describe('validateEnum', () => {
        const colors = ['red', 'green', 'blue'];

        it('should return valid for allowed values', () => {
            const result = validateEnum('red', 'color', colors);

            expect(result.valid).toBe(true);
            expect(result.error).toBeUndefined();
        });

        it('should return invalid for disallowed values', () => {
            const result = validateEnum('yellow', 'color', colors);

            expect(result.valid).toBe(false);
            expect(result.error).toContain('must be one of');
            expect(result.error).toContain('red, green, blue');
        });

        it('should handle numeric enums', () => {
            const numbers = [1, 2, 3];
            const result = validateEnum(2, 'number', numbers);

            expect(result.valid).toBe(true);
        });

        it('should be case-sensitive', () => {
            const result = validateEnum('Red', 'color', colors);

            expect(result.valid).toBe(false);
        });
    });
});
