import * as events from '@/core/Events/UserEvents.js';

describe('Events: UserEvents.js', () => {
    it('should export event instances and constants', () => {
        expect(events).toBeDefined();
        const keys = Object.keys(events);
        expect(keys.length).toBeGreaterThan(0);
    });
});
