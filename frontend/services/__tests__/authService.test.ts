import { loginService, signupService } from '../authService';
import { authClient } from '../betterAuth';

// Mock the betterAuth module
jest.mock('../betterAuth');

describe('authService', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    describe('loginService', () => {
        it('should login successfully with valid credentials', async () => {
            const mockData = {
                user: {
                    id: '1',
                    email: 'test@example.com',
                    name: 'Test User'
                },
                session: {
                    token: 'mock-token',
                    expiresAt: Date.now() + 3600000
                }
            };

            (authClient.signIn.email as jest.Mock).mockResolvedValueOnce({
                data: mockData,
                error: null
            });

            const result = await loginService('test@example.com', 'password123');

            expect(result).toEqual(mockData);
            expect(authClient.signIn.email).toHaveBeenCalledWith({
                email: 'test@example.com',
                password: 'password123'
            });
        });

        it('should throw error when credentials are invalid', async () => {
            (authClient.signIn.email as jest.Mock).mockResolvedValueOnce({
                data: null,
                error: {
                    message: 'Invalid credentials'
                }
            });

            await expect(loginService('test@example.com', 'wrongpassword'))
                .rejects.toThrow('Invalid credentials');
        });

        it('should throw error when email is not found', async () => {
            (authClient.signIn.email as jest.Mock).mockResolvedValueOnce({
                data: null,
                error: {
                    message: 'User not found'
                }
            });

            await expect(loginService('nonexistent@example.com', 'password123'))
                .rejects.toThrow('User not found');
        });

        it('should throw generic error when error has no message', async () => {
            (authClient.signIn.email as jest.Mock).mockResolvedValueOnce({
                data: null,
                error: {}
            });

            await expect(loginService('test@example.com', 'password123'))
                .rejects.toThrow('Login failed');
        });

        it('should handle network errors', async () => {
            (authClient.signIn.email as jest.Mock).mockRejectedValueOnce(
                new Error('Network error')
            );

            await expect(loginService('test@example.com', 'password123'))
                .rejects.toThrow('Network error');
        });

        it('should handle empty email', async () => {
            (authClient.signIn.email as jest.Mock).mockResolvedValueOnce({
                data: null,
                error: {
                    message: 'Email is required'
                }
            });

            await expect(loginService('', 'password123'))
                .rejects.toThrow('Email is required');
        });

        it('should handle empty password', async () => {
            (authClient.signIn.email as jest.Mock).mockResolvedValueOnce({
                data: null,
                error: {
                    message: 'Password is required'
                }
            });

            await expect(loginService('test@example.com', ''))
                .rejects.toThrow('Password is required');
        });

        it('should call authClient with correct parameters', async () => {
            (authClient.signIn.email as jest.Mock).mockResolvedValueOnce({
                data: { user: {}, session: {} },
                error: null
            });

            await loginService('user@test.com', 'securepass');

            expect(authClient.signIn.email).toHaveBeenCalledTimes(1);
            expect(authClient.signIn.email).toHaveBeenCalledWith({
                email: 'user@test.com',
                password: 'securepass'
            });
        });
    });

    describe('signupService', () => {
        it('should signup successfully with valid data', async () => {
            const mockData = {
                user: {
                    id: '1',
                    email: 'newuser@example.com',
                    name: 'New User'
                },
                session: {
                    token: 'mock-token',
                    expiresAt: Date.now() + 3600000
                }
            };

            (authClient.signUp.email as jest.Mock).mockResolvedValueOnce({
                data: mockData,
                error: null
            });

            const result = await signupService('New User', 'newuser@example.com', 'password123');

            expect(result).toEqual(mockData);
            expect(authClient.signUp.email).toHaveBeenCalledWith({
                name: 'New User',
                email: 'newuser@example.com',
                password: 'password123'
            });
        });

        it('should throw error when email already exists', async () => {
            (authClient.signUp.email as jest.Mock).mockResolvedValueOnce({
                data: null,
                error: {
                    message: 'Email already exists'
                }
            });

            await expect(signupService('Test', 'existing@example.com', 'password123'))
                .rejects.toThrow('Email already exists');
        });

        it('should throw error when password is too weak', async () => {
            (authClient.signUp.email as jest.Mock).mockResolvedValueOnce({
                data: null,
                error: {
                    message: 'Password must be at least 8 characters'
                }
            });

            await expect(signupService('Test', 'test@example.com', '123'))
                .rejects.toThrow('Password must be at least 8 characters');
        });

        it('should throw error when email format is invalid', async () => {
            (authClient.signUp.email as jest.Mock).mockResolvedValueOnce({
                data: null,
                error: {
                    message: 'Invalid email format'
                }
            });

            await expect(signupService('Test', 'invalid-email', 'password123'))
                .rejects.toThrow('Invalid email format');
        });

        it('should throw generic error when error has no message', async () => {
            (authClient.signUp.email as jest.Mock).mockResolvedValueOnce({
                data: null,
                error: {}
            });

            await expect(signupService('Test', 'test@example.com', 'password123'))
                .rejects.toThrow('Signup failed');
        });

        it('should log error to console when signup fails', async () => {
            const consoleSpy = jest.spyOn(console, 'error');
            const mockError = { message: 'Test error' };

            (authClient.signUp.email as jest.Mock).mockResolvedValueOnce({
                data: null,
                error: mockError
            });

            await expect(signupService('Test', 'test@example.com', 'password123'))
                .rejects.toThrow();

            expect(consoleSpy).toHaveBeenCalledWith(mockError);
        });

        it('should handle network errors', async () => {
            (authClient.signUp.email as jest.Mock).mockRejectedValueOnce(
                new Error('Network error')
            );

            await expect(signupService('Test', 'test@example.com', 'password123'))
                .rejects.toThrow('Network error');
        });

        it('should handle empty name', async () => {
            (authClient.signUp.email as jest.Mock).mockResolvedValueOnce({
                data: null,
                error: {
                    message: 'Name is required'
                }
            });

            await expect(signupService('', 'test@example.com', 'password123'))
                .rejects.toThrow('Name is required');
        });

        it('should call authClient with correct parameters', async () => {
            (authClient.signUp.email as jest.Mock).mockResolvedValueOnce({
                data: { user: {}, session: {} },
                error: null
            });

            await signupService('John Doe', 'john@test.com', 'securepass123');

            expect(authClient.signUp.email).toHaveBeenCalledTimes(1);
            expect(authClient.signUp.email).toHaveBeenCalledWith({
                name: 'John Doe',
                email: 'john@test.com',
                password: 'securepass123'
            });
        });

        it('should handle special characters in name', async () => {
            (authClient.signUp.email as jest.Mock).mockResolvedValueOnce({
                data: { user: {}, session: {} },
                error: null
            });

            await signupService('Jöhn Döe-Smith', 'john@test.com', 'password123');

            expect(authClient.signUp.email).toHaveBeenCalledWith({
                name: 'Jöhn Döe-Smith',
                email: 'john@test.com',
                password: 'password123'
            });
        });
    });
});
