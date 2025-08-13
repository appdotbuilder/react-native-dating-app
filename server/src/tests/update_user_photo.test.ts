import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { userProfilesTable, userPhotosTable } from '../db/schema';
import { type UpdateUserPhotoInput } from '../schema';
import { updateUserPhoto } from '../handlers/update_user_photo';
import { eq } from 'drizzle-orm';

describe('updateUserPhoto', () => {
  let testUserId: number;
  let testPhoto1Id: number;
  let testPhoto2Id: number;

  beforeEach(async () => {
    await createDB();

    // Create a test user
    const userResult = await db.insert(userProfilesTable)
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

    testUserId = userResult[0].id;

    // Create test photos
    const photo1Result = await db.insert(userPhotosTable)
      .values({
        user_id: testUserId,
        photo_url: 'https://example.com/photo1.jpg',
        is_primary: true,
        display_order: 1
      })
      .returning()
      .execute();

    const photo2Result = await db.insert(userPhotosTable)
      .values({
        user_id: testUserId,
        photo_url: 'https://example.com/photo2.jpg',
        is_primary: false,
        display_order: 2
      })
      .returning()
      .execute();

    testPhoto1Id = photo1Result[0].id;
    testPhoto2Id = photo2Result[0].id;
  });

  afterEach(resetDB);

  it('should update photo display order', async () => {
    const input: UpdateUserPhotoInput = {
      id: testPhoto1Id,
      display_order: 5
    };

    const result = await updateUserPhoto(input);

    expect(result.id).toEqual(testPhoto1Id);
    expect(result.user_id).toEqual(testUserId);
    expect(result.display_order).toEqual(5);
    expect(result.is_primary).toEqual(true); // Should remain unchanged
    expect(result.photo_url).toEqual('https://example.com/photo1.jpg');
    expect(result.created_at).toBeInstanceOf(Date);
  });

  it('should update photo primary status', async () => {
    const input: UpdateUserPhotoInput = {
      id: testPhoto2Id,
      is_primary: true
    };

    const result = await updateUserPhoto(input);

    expect(result.id).toEqual(testPhoto2Id);
    expect(result.user_id).toEqual(testUserId);
    expect(result.is_primary).toEqual(true);
    expect(result.display_order).toEqual(2); // Should remain unchanged
  });

  it('should unset primary status on other photos when setting new primary', async () => {
    const input: UpdateUserPhotoInput = {
      id: testPhoto2Id,
      is_primary: true
    };

    await updateUserPhoto(input);

    // Check that the original primary photo is no longer primary
    const photos = await db.select()
      .from(userPhotosTable)
      .where(eq(userPhotosTable.user_id, testUserId))
      .execute();

    const photo1 = photos.find(p => p.id === testPhoto1Id);
    const photo2 = photos.find(p => p.id === testPhoto2Id);

    expect(photo1?.is_primary).toEqual(false);
    expect(photo2?.is_primary).toEqual(true);
  });

  it('should update both primary status and display order', async () => {
    const input: UpdateUserPhotoInput = {
      id: testPhoto2Id,
      is_primary: true,
      display_order: 0
    };

    const result = await updateUserPhoto(input);

    expect(result.id).toEqual(testPhoto2Id);
    expect(result.is_primary).toEqual(true);
    expect(result.display_order).toEqual(0);

    // Verify other photo is no longer primary
    const otherPhoto = await db.select()
      .from(userPhotosTable)
      .where(eq(userPhotosTable.id, testPhoto1Id))
      .execute();

    expect(otherPhoto[0].is_primary).toEqual(false);
  });

  it('should handle setting primary to false', async () => {
    const input: UpdateUserPhotoInput = {
      id: testPhoto1Id,
      is_primary: false
    };

    const result = await updateUserPhoto(input);

    expect(result.is_primary).toEqual(false);
    expect(result.display_order).toEqual(1); // Should remain unchanged
  });

  it('should return unchanged photo when no updates provided', async () => {
    const input: UpdateUserPhotoInput = {
      id: testPhoto1Id
    };

    const result = await updateUserPhoto(input);

    expect(result.id).toEqual(testPhoto1Id);
    expect(result.is_primary).toEqual(true); // Original value
    expect(result.display_order).toEqual(1); // Original value
    expect(result.photo_url).toEqual('https://example.com/photo1.jpg');
  });

  it('should save changes to database', async () => {
    const input: UpdateUserPhotoInput = {
      id: testPhoto2Id,
      is_primary: true,
      display_order: 10
    };

    await updateUserPhoto(input);

    // Verify changes were persisted
    const photos = await db.select()
      .from(userPhotosTable)
      .where(eq(userPhotosTable.id, testPhoto2Id))
      .execute();

    expect(photos).toHaveLength(1);
    expect(photos[0].is_primary).toEqual(true);
    expect(photos[0].display_order).toEqual(10);
  });

  it('should throw error when photo does not exist', async () => {
    const input: UpdateUserPhotoInput = {
      id: 99999,
      is_primary: true
    };

    await expect(updateUserPhoto(input)).rejects.toThrow(/Photo with id 99999 not found/i);
  });

  it('should preserve original created_at timestamp', async () => {
    // Get original timestamp
    const originalPhoto = await db.select()
      .from(userPhotosTable)
      .where(eq(userPhotosTable.id, testPhoto1Id))
      .execute();

    const originalCreatedAt = originalPhoto[0].created_at;

    const input: UpdateUserPhotoInput = {
      id: testPhoto1Id,
      display_order: 99
    };

    const result = await updateUserPhoto(input);

    expect(result.created_at).toEqual(originalCreatedAt);
  });

  it('should handle multiple photos with primary logic correctly', async () => {
    // Create a third photo
    const photo3Result = await db.insert(userPhotosTable)
      .values({
        user_id: testUserId,
        photo_url: 'https://example.com/photo3.jpg',
        is_primary: false,
        display_order: 3
      })
      .returning()
      .execute();

    const testPhoto3Id = photo3Result[0].id;

    // Set photo 3 as primary
    await updateUserPhoto({
      id: testPhoto3Id,
      is_primary: true
    });

    // Check all photos
    const allPhotos = await db.select()
      .from(userPhotosTable)
      .where(eq(userPhotosTable.user_id, testUserId))
      .execute();

    const primaryPhotos = allPhotos.filter(p => p.is_primary);
    const nonPrimaryPhotos = allPhotos.filter(p => !p.is_primary);

    expect(primaryPhotos).toHaveLength(1);
    expect(primaryPhotos[0].id).toEqual(testPhoto3Id);
    expect(nonPrimaryPhotos).toHaveLength(2);
  });
});