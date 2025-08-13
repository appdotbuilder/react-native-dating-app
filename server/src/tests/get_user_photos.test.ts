import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { userProfilesTable, userPhotosTable } from '../db/schema';
import { getUserPhotos } from '../handlers/get_user_photos';

describe('getUserPhotos', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return empty array when user has no photos', async () => {
    // Create a user first
    const users = await db.insert(userProfilesTable)
      .values({
        email: 'test@example.com',
        name: 'Test User',
        age: 25,
        gender: 'male',
        interested_in: 'female'
      })
      .returning()
      .execute();

    const userId = users[0].id;
    const result = await getUserPhotos(userId);

    expect(result).toEqual([]);
  });

  it('should return all photos for a user ordered by display_order', async () => {
    // Create a user first
    const users = await db.insert(userProfilesTable)
      .values({
        email: 'test@example.com',
        name: 'Test User',
        age: 25,
        gender: 'male',
        interested_in: 'female'
      })
      .returning()
      .execute();

    const userId = users[0].id;

    // Create photos with different display orders
    await db.insert(userPhotosTable)
      .values([
        {
          user_id: userId,
          photo_url: 'https://example.com/photo3.jpg',
          is_primary: false,
          display_order: 3
        },
        {
          user_id: userId,
          photo_url: 'https://example.com/photo1.jpg',
          is_primary: true,
          display_order: 1
        },
        {
          user_id: userId,
          photo_url: 'https://example.com/photo2.jpg',
          is_primary: false,
          display_order: 2
        }
      ])
      .execute();

    const result = await getUserPhotos(userId);

    expect(result).toHaveLength(3);
    
    // Verify correct ordering by display_order
    expect(result[0].display_order).toBe(1);
    expect(result[0].photo_url).toBe('https://example.com/photo1.jpg');
    expect(result[0].is_primary).toBe(true);
    
    expect(result[1].display_order).toBe(2);
    expect(result[1].photo_url).toBe('https://example.com/photo2.jpg');
    expect(result[1].is_primary).toBe(false);
    
    expect(result[2].display_order).toBe(3);
    expect(result[2].photo_url).toBe('https://example.com/photo3.jpg');
    expect(result[2].is_primary).toBe(false);

    // Verify all photos belong to correct user
    result.forEach(photo => {
      expect(photo.user_id).toBe(userId);
      expect(photo.id).toBeDefined();
      expect(photo.created_at).toBeInstanceOf(Date);
    });
  });

  it('should return only photos for the specified user', async () => {
    // Create two users
    const users = await db.insert(userProfilesTable)
      .values([
        {
          email: 'user1@example.com',
          name: 'User 1',
          age: 25,
          gender: 'male',
          interested_in: 'female'
        },
        {
          email: 'user2@example.com',
          name: 'User 2',
          age: 28,
          gender: 'female',
          interested_in: 'male'
        }
      ])
      .returning()
      .execute();

    const user1Id = users[0].id;
    const user2Id = users[1].id;

    // Create photos for both users
    await db.insert(userPhotosTable)
      .values([
        {
          user_id: user1Id,
          photo_url: 'https://example.com/user1_photo1.jpg',
          is_primary: true,
          display_order: 1
        },
        {
          user_id: user1Id,
          photo_url: 'https://example.com/user1_photo2.jpg',
          is_primary: false,
          display_order: 2
        },
        {
          user_id: user2Id,
          photo_url: 'https://example.com/user2_photo1.jpg',
          is_primary: true,
          display_order: 1
        }
      ])
      .execute();

    const result = await getUserPhotos(user1Id);

    expect(result).toHaveLength(2);
    
    // Verify all photos belong to user1
    result.forEach(photo => {
      expect(photo.user_id).toBe(user1Id);
    });
    
    expect(result[0].photo_url).toBe('https://example.com/user1_photo1.jpg');
    expect(result[1].photo_url).toBe('https://example.com/user1_photo2.jpg');
  });

  it('should handle photos with same display_order gracefully', async () => {
    // Create a user first
    const users = await db.insert(userProfilesTable)
      .values({
        email: 'test@example.com',
        name: 'Test User',
        age: 25,
        gender: 'male',
        interested_in: 'female'
      })
      .returning()
      .execute();

    const userId = users[0].id;

    // Create photos with same display_order
    await db.insert(userPhotosTable)
      .values([
        {
          user_id: userId,
          photo_url: 'https://example.com/photo_a.jpg',
          is_primary: false,
          display_order: 1
        },
        {
          user_id: userId,
          photo_url: 'https://example.com/photo_b.jpg',
          is_primary: false,
          display_order: 1
        }
      ])
      .execute();

    const result = await getUserPhotos(userId);

    expect(result).toHaveLength(2);
    // Both should have display_order 1, but order might be based on insertion or ID
    result.forEach(photo => {
      expect(photo.display_order).toBe(1);
      expect(photo.user_id).toBe(userId);
    });
  });

  it('should return photos with all required fields', async () => {
    // Create a user first
    const users = await db.insert(userProfilesTable)
      .values({
        email: 'test@example.com',
        name: 'Test User',
        age: 25,
        gender: 'male',
        interested_in: 'female'
      })
      .returning()
      .execute();

    const userId = users[0].id;

    // Create a photo
    await db.insert(userPhotosTable)
      .values({
        user_id: userId,
        photo_url: 'https://example.com/photo.jpg',
        is_primary: true,
        display_order: 1
      })
      .execute();

    const result = await getUserPhotos(userId);

    expect(result).toHaveLength(1);
    const photo = result[0];
    
    // Verify all required fields are present
    expect(photo.id).toBeDefined();
    expect(typeof photo.id).toBe('number');
    expect(photo.user_id).toBe(userId);
    expect(photo.photo_url).toBe('https://example.com/photo.jpg');
    expect(photo.is_primary).toBe(true);
    expect(photo.display_order).toBe(1);
    expect(photo.created_at).toBeInstanceOf(Date);
  });
});