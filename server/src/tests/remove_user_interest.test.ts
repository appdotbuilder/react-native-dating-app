import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { userProfilesTable, userInterestsTable } from '../db/schema';
import { removeUserInterest } from '../handlers/remove_user_interest';
import { eq } from 'drizzle-orm';

describe('removeUserInterest', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should remove an existing interest', async () => {
    // Create a user profile first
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
        city: 'New York',
        is_active: true
      })
      .returning()
      .execute();

    const userId = userResult[0].id;

    // Create an interest for the user
    const interestResult = await db.insert(userInterestsTable)
      .values({
        user_id: userId,
        interest: 'Photography'
      })
      .returning()
      .execute();

    const interestId = interestResult[0].id;

    // Remove the interest
    const result = await removeUserInterest(interestId);

    // Should return true indicating successful deletion
    expect(result).toBe(true);

    // Verify the interest is removed from database
    const interests = await db.select()
      .from(userInterestsTable)
      .where(eq(userInterestsTable.id, interestId))
      .execute();

    expect(interests).toHaveLength(0);
  });

  it('should return false when trying to remove non-existent interest', async () => {
    // Try to remove an interest that doesn't exist
    const result = await removeUserInterest(99999);

    // Should return false since no rows were affected
    expect(result).toBe(false);
  });

  it('should remove only the specified interest when user has multiple interests', async () => {
    // Create a user profile first
    const userResult = await db.insert(userProfilesTable)
      .values({
        email: 'test@example.com',
        name: 'Test User',
        age: 25,
        bio: 'Test bio',
        gender: 'female',
        interested_in: 'male',
        location_lat: 40.7128,
        location_lng: -74.0060,
        city: 'New York',
        is_active: true
      })
      .returning()
      .execute();

    const userId = userResult[0].id;

    // Create multiple interests for the user
    const interest1Result = await db.insert(userInterestsTable)
      .values({
        user_id: userId,
        interest: 'Photography'
      })
      .returning()
      .execute();

    const interest2Result = await db.insert(userInterestsTable)
      .values({
        user_id: userId,
        interest: 'Travel'
      })
      .returning()
      .execute();

    const interest3Result = await db.insert(userInterestsTable)
      .values({
        user_id: userId,
        interest: 'Cooking'
      })
      .returning()
      .execute();

    const interest1Id = interest1Result[0].id;
    const interest2Id = interest2Result[0].id;
    const interest3Id = interest3Result[0].id;

    // Remove only the second interest
    const result = await removeUserInterest(interest2Id);

    // Should return true
    expect(result).toBe(true);

    // Verify only the specified interest is removed
    const remainingInterests = await db.select()
      .from(userInterestsTable)
      .where(eq(userInterestsTable.user_id, userId))
      .execute();

    expect(remainingInterests).toHaveLength(2);
    
    const remainingInterestIds = remainingInterests.map(i => i.id);
    expect(remainingInterestIds).toContain(interest1Id);
    expect(remainingInterestIds).toContain(interest3Id);
    expect(remainingInterestIds).not.toContain(interest2Id);

    // Verify the remaining interests have correct data
    const photographyInterest = remainingInterests.find(i => i.id === interest1Id);
    const cookingInterest = remainingInterests.find(i => i.id === interest3Id);
    
    expect(photographyInterest?.interest).toBe('Photography');
    expect(cookingInterest?.interest).toBe('Cooking');
  });

  it('should handle deletion when interest belongs to different user', async () => {
    // Create two user profiles
    const user1Result = await db.insert(userProfilesTable)
      .values({
        email: 'user1@example.com',
        name: 'User One',
        age: 25,
        bio: 'User 1 bio',
        gender: 'male',
        interested_in: 'female',
        location_lat: 40.7128,
        location_lng: -74.0060,
        city: 'New York',
        is_active: true
      })
      .returning()
      .execute();

    const user2Result = await db.insert(userProfilesTable)
      .values({
        email: 'user2@example.com',
        name: 'User Two',
        age: 28,
        bio: 'User 2 bio',
        gender: 'female',
        interested_in: 'male',
        location_lat: 40.7589,
        location_lng: -73.9851,
        city: 'New York',
        is_active: true
      })
      .returning()
      .execute();

    const user1Id = user1Result[0].id;
    const user2Id = user2Result[0].id;

    // Create interests for both users
    const user1InterestResult = await db.insert(userInterestsTable)
      .values({
        user_id: user1Id,
        interest: 'Photography'
      })
      .returning()
      .execute();

    const user2InterestResult = await db.insert(userInterestsTable)
      .values({
        user_id: user2Id,
        interest: 'Travel'
      })
      .returning()
      .execute();

    const user1InterestId = user1InterestResult[0].id;
    const user2InterestId = user2InterestResult[0].id;

    // Remove user1's interest
    const result = await removeUserInterest(user1InterestId);

    // Should return true
    expect(result).toBe(true);

    // Verify user1's interest is removed but user2's interest remains
    const user1Interests = await db.select()
      .from(userInterestsTable)
      .where(eq(userInterestsTable.user_id, user1Id))
      .execute();

    const user2Interests = await db.select()
      .from(userInterestsTable)
      .where(eq(userInterestsTable.user_id, user2Id))
      .execute();

    expect(user1Interests).toHaveLength(0);
    expect(user2Interests).toHaveLength(1);
    expect(user2Interests[0].id).toBe(user2InterestId);
    expect(user2Interests[0].interest).toBe('Travel');
  });
});