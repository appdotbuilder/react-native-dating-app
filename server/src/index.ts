import { initTRPC } from '@trpc/server';
import { createHTTPServer } from '@trpc/server/adapters/standalone';
import 'dotenv/config';
import cors from 'cors';
import superjson from 'superjson';
import { z } from 'zod';

// Import schemas
import {
  createUserProfileInputSchema,
  updateUserProfileInputSchema,
  addUserPhotoInputSchema,
  updateUserPhotoInputSchema,
  addUserInterestInputSchema,
  searchFiltersSchema,
  swipeActionInputSchema
} from './schema';

// Import handlers
import { createUserProfile } from './handlers/create_user_profile';
import { getUserProfile } from './handlers/get_user_profile';
import { updateUserProfile } from './handlers/update_user_profile';
import { addUserPhoto } from './handlers/add_user_photo';
import { removeUserPhoto } from './handlers/remove_user_photo';
import { updateUserPhoto } from './handlers/update_user_photo';
import { addUserInterest } from './handlers/add_user_interest';
import { removeUserInterest } from './handlers/remove_user_interest';
import { searchProfiles } from './handlers/search_profiles';
import { swipeProfile } from './handlers/swipe_profile';
import { getMatches } from './handlers/get_matches';
import { unmatchUser } from './handlers/unmatch_user';
import { getUserPhotos } from './handlers/get_user_photos';
import { getUserInterests } from './handlers/get_user_interests';

const t = initTRPC.create({
  transformer: superjson,
});

const publicProcedure = t.procedure;
const router = t.router;

const appRouter = router({
  // Health check
  healthcheck: publicProcedure.query(() => {
    return { status: 'ok', timestamp: new Date().toISOString() };
  }),

  // User profile management
  createUserProfile: publicProcedure
    .input(createUserProfileInputSchema)
    .mutation(({ input }) => createUserProfile(input)),

  getUserProfile: publicProcedure
    .input(z.object({ userId: z.number() }))
    .query(({ input }) => getUserProfile(input.userId)),

  updateUserProfile: publicProcedure
    .input(updateUserProfileInputSchema)
    .mutation(({ input }) => updateUserProfile(input)),

  // Photo management
  addUserPhoto: publicProcedure
    .input(addUserPhotoInputSchema)
    .mutation(({ input }) => addUserPhoto(input)),

  removeUserPhoto: publicProcedure
    .input(z.object({ photoId: z.number() }))
    .mutation(({ input }) => removeUserPhoto(input.photoId)),

  updateUserPhoto: publicProcedure
    .input(updateUserPhotoInputSchema)
    .mutation(({ input }) => updateUserPhoto(input)),

  getUserPhotos: publicProcedure
    .input(z.object({ userId: z.number() }))
    .query(({ input }) => getUserPhotos(input.userId)),

  // Interest management
  addUserInterest: publicProcedure
    .input(addUserInterestInputSchema)
    .mutation(({ input }) => addUserInterest(input)),

  removeUserInterest: publicProcedure
    .input(z.object({ interestId: z.number() }))
    .mutation(({ input }) => removeUserInterest(input.interestId)),

  getUserInterests: publicProcedure
    .input(z.object({ userId: z.number() }))
    .query(({ input }) => getUserInterests(input.userId)),

  // Matching and discovery
  searchProfiles: publicProcedure
    .input(searchFiltersSchema)
    .query(({ input }) => searchProfiles(input)),

  swipeProfile: publicProcedure
    .input(swipeActionInputSchema)
    .mutation(({ input }) => swipeProfile(input)),

  getMatches: publicProcedure
    .input(z.object({ userId: z.number() }))
    .query(({ input }) => getMatches(input.userId)),

  unmatchUser: publicProcedure
    .input(z.object({ userId: z.number(), matchedUserId: z.number() }))
    .mutation(({ input }) => unmatchUser(input.userId, input.matchedUserId)),
});

export type AppRouter = typeof appRouter;

async function start() {
  const port = process.env['SERVER_PORT'] || 2022;
  const server = createHTTPServer({
    middleware: (req, res, next) => {
      cors()(req, res, next);
    },
    router: appRouter,
    createContext() {
      return {};
    },
  });
  server.listen(port);
  console.log(`TRPC Dating App server listening at port: ${port}`);
}

start();