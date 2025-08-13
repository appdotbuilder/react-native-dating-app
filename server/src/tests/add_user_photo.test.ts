import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { userProfilesTable, userPhotosTable } from '../db/schema';
import { type AddUserPhotoInput } from '../schema';
import { addUserPhoto } from '../handlers/add_user_photo';
import { eq } from 'drizzle-orm';

// Test data
const testUser = {
  email: 'test@example.com',
  name: 'Test User',
  age: 25,
  bio: 'Test bio',
  gender: 'male' as const,
  interested_in: 'female' as const,
  location_lat: 40.7128,
  location_lng: -74.0060,
  city: 'New York'
};

const testPhotoInput: AddUserPhotoInput = {
  user_id: 1, // Will be updated with actual user ID
  photo_url: 'https://example.com/photo1.jpg',
  is_primary: true,
  display_order: 0
};

describe('addUserPhoto', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should add a photo to user profile', async () => {
    // Create test user first
    const userResult = await db.insert(userProfilesTable)
      .values(testUser)
      .returning()
      .execute();
    const userId = userResult[0].id;

    // Add photo
    const photoInput = { ...testPhotoInput, user_id: userId };
    const result = await addUserPhoto(photoInput);

    // Verify returned data
    expect(result.user_id).toBe(userId);
    expect(result.photo_url).toBe('https://example.com/photo1.jpg');
    expect(result.is_primary).toBe(true);
    expect(result.display_order).toBe(0);
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
  });

  it('should save photo to database', async () => {
    // Create test user first
    const userResult = await db.insert(userProfilesTable)
      .values(testUser)
      .returning()
      .execute();
    const userId = userResult[0].id;

    // Add photo
    const photoInput = { ...testPhotoInput, user_id: userId };
    const result = await addUserPhoto(photoInput);

    // Query database to verify
    const photos = await db.select()
      .from(userPhotosTable)
      .where(eq(userPhotosTable.id, result.id))
      .execute();

    expect(photos).toHaveLength(1);
    expect(photos[0].user_id).toBe(userId);
    expect(photos[0].photo_url).toBe('https://example.com/photo1.jpg');
    expect(photos[0].is_primary).toBe(true);
    expect(photos[0].display_order).toBe(0);
  });

  it('should auto-assign display_order when not provided', async () => {
    // Create test user first
    const userResult = await db.insert(userProfilesTable)
      .values(testUser)
      .returning()
      .execute();
    const userId = userResult[0].id;

    // Add first photo without display_order
    const photo1Input = {
      user_id: userId,
      photo_url: 'https://example.com/photo1.jpg'
    };
    const result1 = await addUserPhoto(photo1Input);
    expect(result1.display_order).toBe(0);

    // Add second photo without display_order
    const photo2Input = {
      user_id: userId,
      photo_url: 'https://example.com/photo2.jpg'
    };
    const result2 = await addUserPhoto(photo2Input);
    expect(result2.display_order).toBe(1);

    // Add third photo without display_order
    const photo3Input = {
      user_id: userId,
      photo_url: 'https://example.com/photo3.jpg'
    };
    const result3 = await addUserPhoto(photo3Input);
    expect(result3.display_order).toBe(2);
  });

  it('should handle primary photo logic correctly', async () => {
    // Create test user first
    const userResult = await db.insert(userProfilesTable)
      .values(testUser)
      .returning()
      .execute();
    const userId = userResult[0].id;

    // Add first primary photo
    const photo1Input = {
      user_id: userId,
      photo_url: 'https://example.com/photo1.jpg',
      is_primary: true
    };
    await addUserPhoto(photo1Input);

    // Add second primary photo (should make first non-primary)
    const photo2Input = {
      user_id: userId,
      photo_url: 'https://example.com/photo2.jpg',
      is_primary: true
    };
    await addUserPhoto(photo2Input);

    // Check that only the second photo is primary
    const allPhotos = await db.select()
      .from(userPhotosTable)
      .where(eq(userPhotosTable.user_id, userId))
      .execute();

    const primaryPhotos = allPhotos.filter(p => p.is_primary);
    expect(primaryPhotos).toHaveLength(1);
    expect(primaryPhotos[0].photo_url).toBe('https://example.com/photo2.jpg');

    // Verify first photo is no longer primary
    const firstPhoto = allPhotos.find(p => p.photo_url === 'https://example.com/photo1.jpg');
    expect(firstPhoto?.is_primary).toBe(false);
  });

  it('should allow non-primary photos without affecting existing primary', async () => {
    // Create test user first
    const userResult = await db.insert(userProfilesTable)
      .values(testUser)
      .returning()
      .execute();
    const userId = userResult[0].id;

    // Add primary photo
    const primaryPhotoInput = {
      user_id: userId,
      photo_url: 'https://example.com/primary.jpg',
      is_primary: true
    };
    await addUserPhoto(primaryPhotoInput);

    // Add non-primary photo
    const nonPrimaryPhotoInput = {
      user_id: userId,
      photo_url: 'https://example.com/secondary.jpg',
      is_primary: false
    };
    await addUserPhoto(nonPrimaryPhotoInput);

    // Check that primary photo is still primary
    const allPhotos = await db.select()
      .from(userPhotosTable)
      .where(eq(userPhotosTable.user_id, userId))
      .execute();

    const primaryPhotos = allPhotos.filter(p => p.is_primary);
    expect(primaryPhotos).toHaveLength(1);
    expect(primaryPhotos[0].photo_url).toBe('https://example.com/primary.jpg');
  });

  it('should default is_primary to false when not specified', async () => {
    // Create test user first
    const userResult = await db.insert(userProfilesTable)
      .values(testUser)
      .returning()
      .execute();
    const userId = userResult[0].id;

    // Add photo without specifying is_primary
    const photoInput = {
      user_id: userId,
      photo_url: 'https://example.com/photo.jpg'
    };
    const result = await addUserPhoto(photoInput);

    expect(result.is_primary).toBe(false);
  });

  it('should throw error when user does not exist', async () => {
    const photoInput = {
      user_id: 999, // Non-existent user
      photo_url: 'https://example.com/photo.jpg'
    };

    await expect(addUserPhoto(photoInput)).rejects.toThrow(/User not found/i);
  });

  it('should respect provided display_order', async () => {
    // Create test user first
    const userResult = await db.insert(userProfilesTable)
      .values(testUser)
      .returning()
      .execute();
    const userId = userResult[0].id;

    // Add photo with specific display_order
    const photoInput = {
      user_id: userId,
      photo_url: 'https://example.com/photo.jpg',
      display_order: 5
    };
    const result = await addUserPhoto(photoInput);

    expect(result.display_order).toBe(5);

    // Add another photo without display_order (should auto-assign to 6)
    const photo2Input = {
      user_id: userId,
      photo_url: 'https://example.com/photo2.jpg'
    };
    const result2 = await addUserPhoto(photo2Input);
    expect(result2.display_order).toBe(6);
  });
});