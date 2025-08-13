import { z } from 'zod';

// User profile schema
export const userProfileSchema = z.object({
  id: z.number(),
  email: z.string().email(),
  name: z.string(),
  age: z.number().int().min(18).max(100),
  bio: z.string().nullable(),
  gender: z.enum(['male', 'female', 'other']),
  interested_in: z.enum(['male', 'female', 'both']),
  location_lat: z.number().min(-90).max(90).nullable(),
  location_lng: z.number().min(-180).max(180).nullable(),
  city: z.string().nullable(),
  is_active: z.boolean(),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date()
});

export type UserProfile = z.infer<typeof userProfileSchema>;

// User photo schema
export const userPhotoSchema = z.object({
  id: z.number(),
  user_id: z.number(),
  photo_url: z.string().url(),
  is_primary: z.boolean(),
  display_order: z.number().int(),
  created_at: z.coerce.date()
});

export type UserPhoto = z.infer<typeof userPhotoSchema>;

// User interest schema
export const userInterestSchema = z.object({
  id: z.number(),
  user_id: z.number(),
  interest: z.string(),
  created_at: z.coerce.date()
});

export type UserInterest = z.infer<typeof userInterestSchema>;

// Match schema
export const matchSchema = z.object({
  id: z.number(),
  user1_id: z.number(),
  user2_id: z.number(),
  matched_at: z.coerce.date(),
  is_active: z.boolean()
});

export type Match = z.infer<typeof matchSchema>;

// Swipe schema (for tracking user swipes/likes/dislikes)
export const swipeSchema = z.object({
  id: z.number(),
  swiper_id: z.number(),
  swiped_id: z.number(),
  is_like: z.boolean(),
  created_at: z.coerce.date()
});

export type Swipe = z.infer<typeof swipeSchema>;

// Input schemas for creating/updating profiles
export const createUserProfileInputSchema = z.object({
  email: z.string().email(),
  name: z.string().min(1).max(100),
  age: z.number().int().min(18).max(100),
  bio: z.string().max(500).nullable(),
  gender: z.enum(['male', 'female', 'other']),
  interested_in: z.enum(['male', 'female', 'both']),
  location_lat: z.number().min(-90).max(90).nullable(),
  location_lng: z.number().min(-180).max(180).nullable(),
  city: z.string().max(100).nullable()
});

export type CreateUserProfileInput = z.infer<typeof createUserProfileInputSchema>;

export const updateUserProfileInputSchema = z.object({
  id: z.number(),
  name: z.string().min(1).max(100).optional(),
  age: z.number().int().min(18).max(100).optional(),
  bio: z.string().max(500).nullable().optional(),
  gender: z.enum(['male', 'female', 'other']).optional(),
  interested_in: z.enum(['male', 'female', 'both']).optional(),
  location_lat: z.number().min(-90).max(90).nullable().optional(),
  location_lng: z.number().min(-180).max(180).nullable().optional(),
  city: z.string().max(100).nullable().optional(),
  is_active: z.boolean().optional()
});

export type UpdateUserProfileInput = z.infer<typeof updateUserProfileInputSchema>;

// Photo input schemas
export const addUserPhotoInputSchema = z.object({
  user_id: z.number(),
  photo_url: z.string().url(),
  is_primary: z.boolean().optional(),
  display_order: z.number().int().optional()
});

export type AddUserPhotoInput = z.infer<typeof addUserPhotoInputSchema>;

export const updateUserPhotoInputSchema = z.object({
  id: z.number(),
  is_primary: z.boolean().optional(),
  display_order: z.number().int().optional()
});

export type UpdateUserPhotoInput = z.infer<typeof updateUserPhotoInputSchema>;

// Interest input schemas
export const addUserInterestInputSchema = z.object({
  user_id: z.number(),
  interest: z.string().min(1).max(50)
});

export type AddUserInterestInput = z.infer<typeof addUserInterestInputSchema>;

// Search filters schema
export const searchFiltersSchema = z.object({
  user_id: z.number(),
  min_age: z.number().int().min(18).max(100).optional(),
  max_age: z.number().int().min(18).max(100).optional(),
  gender: z.enum(['male', 'female', 'other']).optional(),
  max_distance_km: z.number().positive().max(500).optional(), // Max 500km radius
  interests: z.array(z.string()).optional()
});

export type SearchFilters = z.infer<typeof searchFiltersSchema>;

// Swipe action input schema
export const swipeActionInputSchema = z.object({
  swiper_id: z.number(),
  swiped_id: z.number(),
  is_like: z.boolean()
});

export type SwipeActionInput = z.infer<typeof swipeActionInputSchema>;

// Full user profile with photos and interests (for detailed views)
export const fullUserProfileSchema = z.object({
  profile: userProfileSchema,
  photos: z.array(userPhotoSchema),
  interests: z.array(userInterestSchema)
});

export type FullUserProfile = z.infer<typeof fullUserProfileSchema>;