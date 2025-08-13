import { serial, text, pgTable, timestamp, integer, boolean, real, pgEnum } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

// Enums
export const genderEnum = pgEnum('gender', ['male', 'female', 'other']);
export const interestedInEnum = pgEnum('interested_in', ['male', 'female', 'both']);

// User profiles table
export const userProfilesTable = pgTable('user_profiles', {
  id: serial('id').primaryKey(),
  email: text('email').notNull().unique(),
  name: text('name').notNull(),
  age: integer('age').notNull(),
  bio: text('bio'), // Nullable
  gender: genderEnum('gender').notNull(),
  interested_in: interestedInEnum('interested_in').notNull(),
  location_lat: real('location_lat'), // Nullable - real for GPS coordinates
  location_lng: real('location_lng'), // Nullable - real for GPS coordinates
  city: text('city'), // Nullable
  is_active: boolean('is_active').notNull().default(true),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull(),
});

// User photos table
export const userPhotosTable = pgTable('user_photos', {
  id: serial('id').primaryKey(),
  user_id: integer('user_id').notNull().references(() => userProfilesTable.id, { onDelete: 'cascade' }),
  photo_url: text('photo_url').notNull(),
  is_primary: boolean('is_primary').notNull().default(false),
  display_order: integer('display_order').notNull().default(0),
  created_at: timestamp('created_at').defaultNow().notNull(),
});

// User interests table
export const userInterestsTable = pgTable('user_interests', {
  id: serial('id').primaryKey(),
  user_id: integer('user_id').notNull().references(() => userProfilesTable.id, { onDelete: 'cascade' }),
  interest: text('interest').notNull(),
  created_at: timestamp('created_at').defaultNow().notNull(),
});

// Matches table
export const matchesTable = pgTable('matches', {
  id: serial('id').primaryKey(),
  user1_id: integer('user1_id').notNull().references(() => userProfilesTable.id, { onDelete: 'cascade' }),
  user2_id: integer('user2_id').notNull().references(() => userProfilesTable.id, { onDelete: 'cascade' }),
  matched_at: timestamp('matched_at').defaultNow().notNull(),
  is_active: boolean('is_active').notNull().default(true),
});

// Swipes table (tracks all swipe actions)
export const swipesTable = pgTable('swipes', {
  id: serial('id').primaryKey(),
  swiper_id: integer('swiper_id').notNull().references(() => userProfilesTable.id, { onDelete: 'cascade' }),
  swiped_id: integer('swiped_id').notNull().references(() => userProfilesTable.id, { onDelete: 'cascade' }),
  is_like: boolean('is_like').notNull(),
  created_at: timestamp('created_at').defaultNow().notNull(),
});

// Relations
export const userProfilesRelations = relations(userProfilesTable, ({ many }) => ({
  photos: many(userPhotosTable),
  interests: many(userInterestsTable),
  swipesGiven: many(swipesTable, { relationName: 'swiper' }),
  swipesReceived: many(swipesTable, { relationName: 'swiped' }),
  matchesAsUser1: many(matchesTable, { relationName: 'user1' }),
  matchesAsUser2: many(matchesTable, { relationName: 'user2' }),
}));

export const userPhotosRelations = relations(userPhotosTable, ({ one }) => ({
  user: one(userProfilesTable, {
    fields: [userPhotosTable.user_id],
    references: [userProfilesTable.id],
  }),
}));

export const userInterestsRelations = relations(userInterestsTable, ({ one }) => ({
  user: one(userProfilesTable, {
    fields: [userInterestsTable.user_id],
    references: [userProfilesTable.id],
  }),
}));

export const matchesRelations = relations(matchesTable, ({ one }) => ({
  user1: one(userProfilesTable, {
    fields: [matchesTable.user1_id],
    references: [userProfilesTable.id],
    relationName: 'user1',
  }),
  user2: one(userProfilesTable, {
    fields: [matchesTable.user2_id],
    references: [userProfilesTable.id],
    relationName: 'user2',
  }),
}));

export const swipesRelations = relations(swipesTable, ({ one }) => ({
  swiper: one(userProfilesTable, {
    fields: [swipesTable.swiper_id],
    references: [userProfilesTable.id],
    relationName: 'swiper',
  }),
  swiped: one(userProfilesTable, {
    fields: [swipesTable.swiped_id],
    references: [userProfilesTable.id],
    relationName: 'swiped',
  }),
}));

// TypeScript types for the table schemas
export type UserProfile = typeof userProfilesTable.$inferSelect;
export type NewUserProfile = typeof userProfilesTable.$inferInsert;
export type UserPhoto = typeof userPhotosTable.$inferSelect;
export type NewUserPhoto = typeof userPhotosTable.$inferInsert;
export type UserInterest = typeof userInterestsTable.$inferSelect;
export type NewUserInterest = typeof userInterestsTable.$inferInsert;
export type Match = typeof matchesTable.$inferSelect;
export type NewMatch = typeof matchesTable.$inferInsert;
export type Swipe = typeof swipesTable.$inferSelect;
export type NewSwipe = typeof swipesTable.$inferInsert;

// Export all tables for proper query building
export const tables = {
  userProfiles: userProfilesTable,
  userPhotos: userPhotosTable,
  userInterests: userInterestsTable,
  matches: matchesTable,
  swipes: swipesTable,
};