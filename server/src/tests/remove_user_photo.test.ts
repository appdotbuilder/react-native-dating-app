import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { userProfilesTable, userPhotosTable } from '../db/schema';
import { removeUserPhoto } from '../handlers/remove_user_photo';
import { eq } from 'drizzle-orm';

describe('removeUserPhoto', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should remove an existing photo', async () => {
    // Create a test user first
    const [user] = await db.insert(userProfilesTable)
      .values({
        email: 'test@example.com',
        name: 'Test User',
        age: 25,
        bio: 'Test bio',
        gender: 'male',
        interested_in: 'female',
        location_lat: 40.7128,
        location_lng: -74.0060,
        city: 'New York'
      })
      .returning()
      .execute();

    // Create a test photo
    const [photo] = await db.insert(userPhotosTable)
      .values({
        user_id: user.id,
        photo_url: 'https://example.com/photo1.jpg',
        is_primary: false,
        display_order: 1
      })
      .returning()
      .execute();

    // Remove the photo
    const result = await removeUserPhoto(photo.id);

    // Should return true for successful deletion
    expect(result).toBe(true);

    // Verify photo was actually removed from database
    const remainingPhotos = await db.select()
      .from(userPhotosTable)
      .where(eq(userPhotosTable.id, photo.id))
      .execute();

    expect(remainingPhotos).toHaveLength(0);
  });

  it('should return false when photo does not exist', async () => {
    // Try to remove a non-existent photo
    const result = await removeUserPhoto(999);

    expect(result).toBe(false);
  });

  it('should not affect other photos when removing one photo', async () => {
    // Create a test user first
    const [user] = await db.insert(userProfilesTable)
      .values({
        email: 'test@example.com',
        name: 'Test User',
        age: 25,
        bio: 'Test bio',
        gender: 'female',
        interested_in: 'male',
        location_lat: 40.7128,
        location_lng: -74.0060,
        city: 'New York'
      })
      .returning()
      .execute();

    // Create multiple test photos
    const photos = await db.insert(userPhotosTable)
      .values([
        {
          user_id: user.id,
          photo_url: 'https://example.com/photo1.jpg',
          is_primary: true,
          display_order: 1
        },
        {
          user_id: user.id,
          photo_url: 'https://example.com/photo2.jpg',
          is_primary: false,
          display_order: 2
        },
        {
          user_id: user.id,
          photo_url: 'https://example.com/photo3.jpg',
          is_primary: false,
          display_order: 3
        }
      ])
      .returning()
      .execute();

    // Remove the second photo
    const result = await removeUserPhoto(photos[1].id);

    expect(result).toBe(true);

    // Verify only the targeted photo was removed
    const remainingPhotos = await db.select()
      .from(userPhotosTable)
      .where(eq(userPhotosTable.user_id, user.id))
      .execute();

    expect(remainingPhotos).toHaveLength(2);
    
    // Verify correct photos remain
    const photoIds = remainingPhotos.map(p => p.id);
    expect(photoIds).toContain(photos[0].id);
    expect(photoIds).toContain(photos[2].id);
    expect(photoIds).not.toContain(photos[1].id);
  });

  it('should handle primary photo removal correctly', async () => {
    // Create a test user first
    const [user] = await db.insert(userProfilesTable)
      .values({
        email: 'test@example.com',
        name: 'Test User',
        age: 30,
        bio: 'Test bio',
        gender: 'other',
        interested_in: 'both',
        location_lat: null,
        location_lng: null,
        city: null
      })
      .returning()
      .execute();

    // Create a primary photo
    const [primaryPhoto] = await db.insert(userPhotosTable)
      .values({
        user_id: user.id,
        photo_url: 'https://example.com/primary.jpg',
        is_primary: true,
        display_order: 0
      })
      .returning()
      .execute();

    // Remove the primary photo
    const result = await removeUserPhoto(primaryPhoto.id);

    expect(result).toBe(true);

    // Verify primary photo was removed
    const remainingPhotos = await db.select()
      .from(userPhotosTable)
      .where(eq(userPhotosTable.user_id, user.id))
      .execute();

    expect(remainingPhotos).toHaveLength(0);
  });

  it('should remove photo with foreign key relationship intact', async () => {
    // Create a test user first
    const [user] = await db.insert(userProfilesTable)
      .values({
        email: 'test@example.com',
        name: 'Test User',
        age: 28,
        bio: null,
        gender: 'male',
        interested_in: 'female',
        location_lat: 37.7749,
        location_lng: -122.4194,
        city: 'San Francisco'
      })
      .returning()
      .execute();

    // Create a photo
    const [photo] = await db.insert(userPhotosTable)
      .values({
        user_id: user.id,
        photo_url: 'https://example.com/test.jpg',
        is_primary: false,
        display_order: 5
      })
      .returning()
      .execute();

    // Verify photo exists before removal
    const photosBefore = await db.select()
      .from(userPhotosTable)
      .where(eq(userPhotosTable.id, photo.id))
      .execute();

    expect(photosBefore).toHaveLength(1);

    // Remove the photo
    const result = await removeUserPhoto(photo.id);

    expect(result).toBe(true);

    // Verify photo was removed
    const photosAfter = await db.select()
      .from(userPhotosTable)
      .where(eq(userPhotosTable.id, photo.id))
      .execute();

    expect(photosAfter).toHaveLength(0);

    // Verify user still exists
    const users = await db.select()
      .from(userProfilesTable)
      .where(eq(userProfilesTable.id, user.id))
      .execute();

    expect(users).toHaveLength(1);
    expect(users[0].email).toBe('test@example.com');
  });
});