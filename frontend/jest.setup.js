// Mock console to reduce noise
global.console = {
    ...console,
    error: jest.fn(),
    warn: jest.fn(),
};

// Global fetch mock
global.fetch = jest.fn();

// Mock better-auth client
jest.mock('./services/betterAuth', () => ({
    authClient: {
        signIn: {
            email: jest.fn(),
        },
        signUp: {
            email: jest.fn(),
        },
        useSession: () => ({
            data: null,
            isPending: false,
            error: null,
        }),
    },
}));

// Mock config
jest.mock('./config', () => ({
    config: {
        baseUrl: 'http://localhost:3000',
        BETTER_AUTH_SECRET: 'test-secret',
        BETTER_AUTH_URL: 'http://localhost:3000'
    }
}));

// Reset mocks before each test
beforeEach(() => {
    jest.clearAllMocks();
});
