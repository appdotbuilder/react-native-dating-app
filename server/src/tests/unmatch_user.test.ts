import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { userProfilesTable, matchesTable } from '../db/schema';
import { unmatchUser } from '../handlers/unmatch_user';
import { eq, and, or } from 'drizzle-orm';

describe('unmatchUser', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should deactivate an existing match (user1 -> user2 direction)', async () => {
    // Create test users
    const users = await db.insert(userProfilesTable)
      .values([
        {
          email: 'user1@example.com',
          name: 'User One',
          age: 25,
          gender: 'male',
          interested_in: 'female'
        },
        {
          email: 'user2@example.com',
          name: 'User Two',
          age: 23,
          gender: 'female',
          interested_in: 'male'
        }
      ])
      .returning()
      .execute();

    const user1Id = users[0].id;
    const user2Id = users[1].id;

    // Create a match between the users
    await db.insert(matchesTable)
      .values({
        user1_id: user1Id,
        user2_id: user2Id,
        is_active: true
      })
      .execute();

    // Unmatch users
    const result = await unmatchUser(user1Id, user2Id);

    expect(result).toBe(true);

    // Verify match is deactivated
    const matches = await db.select()
      .from(matchesTable)
      .where(
        and(
          eq(matchesTable.user1_id, user1Id),
          eq(matchesTable.user2_id, user2Id)
        )
      )
      .execute();

    expect(matches).toHaveLength(1);
    expect(matches[0].is_active).toBe(false);
  });

  it('should deactivate an existing match (user2 -> user1 direction)', async () => {
    // Create test users
    const users = await db.insert(userProfilesTable)
      .values([
        {
          email: 'user1@example.com',
          name: 'User One',
          age: 25,
          gender: 'male',
          interested_in: 'female'
        },
        {
          email: 'user2@example.com',
          name: 'User Two',
          age: 23,
          gender: 'female',
          interested_in: 'male'
        }
      ])
      .returning()
      .execute();

    const user1Id = users[0].id;
    const user2Id = users[1].id;

    // Create a match between the users (reverse direction)
    await db.insert(matchesTable)
      .values({
        user1_id: user2Id,
        user2_id: user1Id,
        is_active: true
      })
      .execute();

    // Unmatch users (calling with original order)
    const result = await unmatchUser(user1Id, user2Id);

    expect(result).toBe(true);

    // Verify match is deactivated
    const matches = await db.select()
      .from(matchesTable)
      .where(
        and(
          eq(matchesTable.user1_id, user2Id),
          eq(matchesTable.user2_id, user1Id)
        )
      )
      .execute();

    expect(matches).toHaveLength(1);
    expect(matches[0].is_active).toBe(false);
  });

  it('should return false when no active match exists', async () => {
    // Create test users
    const users = await db.insert(userProfilesTable)
      .values([
        {
          email: 'user1@example.com',
          name: 'User One',
          age: 25,
          gender: 'male',
          interested_in: 'female'
        },
        {
          email: 'user2@example.com',
          name: 'User Two',
          age: 23,
          gender: 'female',
          interested_in: 'male'
        }
      ])
      .returning()
      .execute();

    const user1Id = users[0].id;
    const user2Id = users[1].id;

    // Try to unmatch users without any existing match
    const result = await unmatchUser(user1Id, user2Id);

    expect(result).toBe(false);
  });

  it('should return false when trying to unmatch an already inactive match', async () => {
    // Create test users
    const users = await db.insert(userProfilesTable)
      .values([
        {
          email: 'user1@example.com',
          name: 'User One',
          age: 25,
          gender: 'male',
          interested_in: 'female'
        },
        {
          email: 'user2@example.com',
          name: 'User Two',
          age: 23,
          gender: 'female',
          interested_in: 'male'
        }
      ])
      .returning()
      .execute();

    const user1Id = users[0].id;
    const user2Id = users[1].id;

    // Create an inactive match
    await db.insert(matchesTable)
      .values({
        user1_id: user1Id,
        user2_id: user2Id,
        is_active: false
      })
      .execute();

    // Try to unmatch an already inactive match
    const result = await unmatchUser(user1Id, user2Id);

    expect(result).toBe(false);

    // Verify match remains inactive
    const matches = await db.select()
      .from(matchesTable)
      .where(
        and(
          eq(matchesTable.user1_id, user1Id),
          eq(matchesTable.user2_id, user2Id)
        )
      )
      .execute();

    expect(matches).toHaveLength(1);
    expect(matches[0].is_active).toBe(false);
  });

  it('should only deactivate the specific match when multiple matches exist', async () => {
    // Create test users
    const users = await db.insert(userProfilesTable)
      .values([
        {
          email: 'user1@example.com',
          name: 'User One',
          age: 25,
          gender: 'male',
          interested_in: 'both'
        },
        {
          email: 'user2@example.com',
          name: 'User Two',
          age: 23,
          gender: 'female',
          interested_in: 'male'
        },
        {
          email: 'user3@example.com',
          name: 'User Three',
          age: 24,
          gender: 'male',
          interested_in: 'male'
        }
      ])
      .returning()
      .execute();

    const user1Id = users[0].id;
    const user2Id = users[1].id;
    const user3Id = users[2].id;

    // Create multiple matches for user1
    await db.insert(matchesTable)
      .values([
        {
          user1_id: user1Id,
          user2_id: user2Id,
          is_active: true
        },
        {
          user1_id: user1Id,
          user2_id: user3Id,
          is_active: true
        }
      ])
      .execute();

    // Unmatch user1 and user2
    const result = await unmatchUser(user1Id, user2Id);

    expect(result).toBe(true);

    // Verify only the specific match is deactivated
    const allMatches = await db.select()
      .from(matchesTable)
      .where(eq(matchesTable.user1_id, user1Id))
      .execute();

    expect(allMatches).toHaveLength(2);

    const matchWithUser2 = allMatches.find(m => m.user2_id === user2Id);
    const matchWithUser3 = allMatches.find(m => m.user2_id === user3Id);

    expect(matchWithUser2?.is_active).toBe(false);
    expect(matchWithUser3?.is_active).toBe(true);
  });

  it('should handle bidirectional match correctly', async () => {
    // Create test users
    const users = await db.insert(userProfilesTable)
      .values([
        {
          email: 'user1@example.com',
          name: 'User One',
          age: 25,
          gender: 'male',
          interested_in: 'female'
        },
        {
          email: 'user2@example.com',
          name: 'User Two',
          age: 23,
          gender: 'female',
          interested_in: 'male'
        }
      ])
      .returning()
      .execute();

    const user1Id = users[0].id;
    const user2Id = users[1].id;

    // Create a match stored as user1 -> user2
    await db.insert(matchesTable)
      .values({
        user1_id: user1Id,
        user2_id: user2Id,
        is_active: true
      })
      .execute();

    // Unmatch from the reverse direction (user2 unmatching user1)
    const result = await unmatchUser(user2Id, user1Id);

    expect(result).toBe(true);

    // Verify the match is deactivated regardless of call direction
    const matches = await db.select()
      .from(matchesTable)
      .where(
        or(
          and(
            eq(matchesTable.user1_id, user1Id),
            eq(matchesTable.user2_id, user2Id)
          ),
          and(
            eq(matchesTable.user1_id, user2Id),
            eq(matchesTable.user2_id, user1Id)
          )
        )
      )
      .execute();

    expect(matches).toHaveLength(1);
    expect(matches[0].is_active).toBe(false);
  });
});