import * as events from '@/events/BusinessEvents.js';

describe('Events: BusinessEvents.js', () => {
    it('should export event instances and constants', () => {
        expect(events).toBeDefined();
        const keys = Object.keys(events);
        expect(keys.length).toBeGreaterThan(0);
    });
});
