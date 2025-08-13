import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { userProfilesTable } from '../db/schema';
import { type UpdateUserProfileInput, type CreateUserProfileInput } from '../schema';
import { updateUserProfile } from '../handlers/update_user_profile';
import { eq } from 'drizzle-orm';

// Helper to create a test user
const createTestUser = async (): Promise<number> => {
  const testUserInput: CreateUserProfileInput = {
    email: 'test@example.com',
    name: 'Test User',
    age: 25,
    bio: 'Original bio',
    gender: 'male',
    interested_in: 'female',
    location_lat: 40.7128,
    location_lng: -74.0060,
    city: 'New York'
  };

  const result = await db.insert(userProfilesTable)
    .values({
      ...testUserInput,
      is_active: true,
      created_at: new Date(),
      updated_at: new Date()
    })
    .returning()
    .execute();

  return result[0].id;
};

describe('updateUserProfile', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should update all provided fields', async () => {
    const userId = await createTestUser();

    const updateInput: UpdateUserProfileInput = {
      id: userId,
      name: 'Updated Name',
      age: 30,
      bio: 'Updated bio',
      gender: 'female',
      interested_in: 'both',
      location_lat: 34.0522,
      location_lng: -118.2437,
      city: 'Los Angeles',
      is_active: false
    };

    const result = await updateUserProfile(updateInput);

    // Verify all fields were updated
    expect(result.id).toEqual(userId);
    expect(result.name).toEqual('Updated Name');
    expect(result.age).toEqual(30);
    expect(result.bio).toEqual('Updated bio');
    expect(result.gender).toEqual('female');
    expect(result.interested_in).toEqual('both');
    expect(result.location_lat).toEqual(34.0522);
    expect(result.location_lng).toEqual(-118.2437);
    expect(result.city).toEqual('Los Angeles');
    expect(result.is_active).toEqual(false);
    expect(result.updated_at).toBeInstanceOf(Date);
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.email).toEqual('test@example.com'); // Should remain unchanged
  });

  it('should update only provided fields and leave others unchanged', async () => {
    const userId = await createTestUser();

    const partialUpdateInput: UpdateUserProfileInput = {
      id: userId,
      name: 'Partially Updated',
      age: 35
    };

    const result = await updateUserProfile(partialUpdateInput);

    // Verify updated fields
    expect(result.name).toEqual('Partially Updated');
    expect(result.age).toEqual(35);

    // Verify unchanged fields
    expect(result.bio).toEqual('Original bio');
    expect(result.gender).toEqual('male');
    expect(result.interested_in).toEqual('female');
    expect(result.location_lat).toEqual(40.7128);
    expect(result.location_lng).toEqual(-74.0060);
    expect(result.city).toEqual('New York');
    expect(result.is_active).toEqual(true);
    expect(result.email).toEqual('test@example.com');
  });

  it('should update record in database', async () => {
    const userId = await createTestUser();

    const updateInput: UpdateUserProfileInput = {
      id: userId,
      name: 'Database Updated',
      bio: 'New database bio'
    };

    await updateUserProfile(updateInput);

    // Verify changes persisted to database
    const dbRecord = await db.select()
      .from(userProfilesTable)
      .where(eq(userProfilesTable.id, userId))
      .execute();

    expect(dbRecord).toHaveLength(1);
    expect(dbRecord[0].name).toEqual('Database Updated');
    expect(dbRecord[0].bio).toEqual('New database bio');
    expect(dbRecord[0].age).toEqual(25); // Unchanged
    expect(dbRecord[0].updated_at).toBeInstanceOf(Date);
  });

  it('should update nullable fields to null', async () => {
    const userId = await createTestUser();

    const updateInput: UpdateUserProfileInput = {
      id: userId,
      bio: null,
      location_lat: null,
      location_lng: null,
      city: null
    };

    const result = await updateUserProfile(updateInput);

    expect(result.bio).toBeNull();
    expect(result.location_lat).toBeNull();
    expect(result.location_lng).toBeNull();
    expect(result.city).toBeNull();
    
    // Verify other fields remain unchanged
    expect(result.name).toEqual('Test User');
    expect(result.age).toEqual(25);
  });

  it('should set updated_at timestamp', async () => {
    const userId = await createTestUser();

    // Get original timestamp
    const originalRecord = await db.select()
      .from(userProfilesTable)
      .where(eq(userProfilesTable.id, userId))
      .execute();

    const originalUpdatedAt = originalRecord[0].updated_at;

    // Wait a bit to ensure timestamp difference
    await new Promise(resolve => setTimeout(resolve, 10));

    const updateInput: UpdateUserProfileInput = {
      id: userId,
      name: 'Updated for timestamp test'
    };

    const result = await updateUserProfile(updateInput);

    expect(result.updated_at).toBeInstanceOf(Date);
    expect(result.updated_at.getTime()).toBeGreaterThan(originalUpdatedAt.getTime());
    expect(result.created_at).toEqual(originalRecord[0].created_at); // Should remain unchanged
  });

  it('should throw error for non-existent user', async () => {
    const updateInput: UpdateUserProfileInput = {
      id: 99999,
      name: 'Non-existent User'
    };

    await expect(updateUserProfile(updateInput))
      .rejects.toThrow(/User profile with ID 99999 not found/i);
  });

  it('should handle boolean false value correctly', async () => {
    const userId = await createTestUser();

    const updateInput: UpdateUserProfileInput = {
      id: userId,
      is_active: false
    };

    const result = await updateUserProfile(updateInput);

    expect(result.is_active).toEqual(false);
  });

  it('should preserve original data types', async () => {
    const userId = await createTestUser();

    const updateInput: UpdateUserProfileInput = {
      id: userId,
      age: 40,
      location_lat: -90.0,
      location_lng: 180.0
    };

    const result = await updateUserProfile(updateInput);

    expect(typeof result.age).toEqual('number');
    expect(typeof result.location_lat).toEqual('number');
    expect(typeof result.location_lng).toEqual('number');
    expect(result.age).toEqual(40);
    expect(result.location_lat).toEqual(-90.0);
    expect(result.location_lng).toEqual(180.0);
  });
});