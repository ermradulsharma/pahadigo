import { seedLocations } from './LocationSeeder.js';
import { loadEnv } from '../../Helpers/env.js';
import connectDB from '../../Config/db.js';

const run = async () => {
    try {
        loadEnv();
        await connectDB();
        const result = await seedLocations();
        if (!result) {
            console.error('[RunLocationSeeder] Location seeding returned false.');
            process.exit(1);
        }
        process.exit(0);
    } catch (error) {
        console.error('[RunLocationSeeder] Seeding error:', error);
        process.exit(1);
    }
};

if (process.env.NODE_ENV !== 'test') {
    run();
}

export default run;
