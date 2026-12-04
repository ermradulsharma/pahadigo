import mongoose from 'mongoose';
import { loadEnv } from '../../Helpers/env.js';
import connectDB from '../../Config/db.js';

const resetAndSeed = async () => {
    try {
        loadEnv();
        if (process.env.NODE_ENV === 'production' || process.env.APP_ENV === 'production') {
            console.error('[FATAL] Cannot execute database reset and seeder in production environment.');
            process.exit(1);
        }

        await connectDB();

        if (mongoose.connection.db) {
            const collections = await mongoose.connection.db.collections();
            for (const collection of collections) {
                try {
                    await collection.deleteMany({});
                } catch (err) {
                    console.warn(`Could not clear collection ${collection.collectionName}:`, err.message);
                }
            }
        }

        const { seedCategories } = await import('./CategorySeeder.js');
        const { seedCategoryDocuments } = await import('./CategoryDocumentSeeder.js');
        const { seedUsers } = await import('./UserSeeder.js');
        const { seedSettings } = await import('./SettingSeeder.js');
        const { seedLocations } = await import('./LocationSeeder.js');
        const { seedPolicies } = await import('./PolicySeeder.js');
        const { seedCancellationPolicies } = await import('./CancellationPolicySeeder.js');
        const { seedBlogs } = await import('./BlogSeeder.js');

        await seedCategories();
        await seedCategoryDocuments();
        await seedUsers();
        await seedSettings();
        await seedLocations();
        await seedPolicies();
        await seedCancellationPolicies();
        await seedBlogs();

        // console.info('[ResetAndSeed] All seeders completed successfully.');
        process.exit(0);
    } catch (error) {
        console.error('[ResetAndSeed] Seeding failed:', error);
        process.exit(1);
    }
};

if (process.env.NODE_ENV !== 'test') await resetAndSeed();
export default resetAndSeed;
