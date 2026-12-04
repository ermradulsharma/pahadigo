import connectDB from '../../Config/db.js';
import { loadEnv } from '../../Helpers/env.js';
import { seedBlogs } from './BlogSeeder.js';

const run = async () => {
    try {
        loadEnv();
        console.info('[Runner] Connecting to database...');
        await connectDB();
        console.info('[Runner] Populating travel blogs...');
        const res = await seedBlogs();
        console.info('[Runner] Blog seeding finished:', res);
        process.exit(0);
    } catch (err) {
        console.error('[Runner] Seeding error:', err);
        process.exit(1);
    }
};

if (process.env.NODE_ENV !== 'test') {
    run();
}

export default run;
