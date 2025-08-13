import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { userProfilesTable } from '../db/schema';
import { type CreateUserProfileInput } from '../schema';
import { createUserProfile } from '../handlers/create_user_profile';
import { eq } from 'drizzle-orm';

// Test input with all required fields
const testInput: CreateUserProfileInput = {
  email: 'test@example.com',
  name: 'John Doe',
  age: 25,
  bio: 'Looking for meaningful connections',
  gender: 'male',
  interested_in: 'female',
  location_lat: 40.7128,
  location_lng: -74.0060,
  city: 'New York'
};

// Minimal test input with nullable fields as null
const minimalInput: CreateUserProfileInput = {
  email: 'minimal@example.com',
  name: 'Jane Smith',
  age: 28,
  bio: null,
  gender: 'female',
  interested_in: 'both',
  location_lat: null,
  location_lng: null,
  city: null
};

describe('createUserProfile', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should create a user profile with all fields', async () => {
    const result = await createUserProfile(testInput);

    // Verify all fields are correctly set
    expect(result.email).toEqual('test@example.com');
    expect(result.name).toEqual('John Doe');
    expect(result.age).toEqual(25);
    expect(result.bio).toEqual('Looking for meaningful connections');
    expect(result.gender).toEqual('male');
    expect(result.interested_in).toEqual('female');
    expect(result.location_lat).toEqual(40.7128);
    expect(result.location_lng).toEqual(-74.0060);
    expect(result.city).toEqual('New York');
    expect(result.is_active).toBe(true);
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should create a user profile with minimal fields (nullables as null)', async () => {
    const result = await createUserProfile(minimalInput);

    expect(result.email).toEqual('minimal@example.com');
    expect(result.name).toEqual('Jane Smith');
    expect(result.age).toEqual(28);
    expect(result.bio).toBeNull();
    expect(result.gender).toEqual('female');
    expect(result.interested_in).toEqual('both');
    expect(result.location_lat).toBeNull();
    expect(result.location_lng).toBeNull();
    expect(result.city).toBeNull();
    expect(result.is_active).toBe(true);
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should save user profile to database', async () => {
    const result = await createUserProfile(testInput);

    // Query the database to verify data persistence
    const profiles = await db.select()
      .from(userProfilesTable)
      .where(eq(userProfilesTable.id, result.id))
      .execute();

    expect(profiles).toHaveLength(1);
    const profile = profiles[0];
    expect(profile.email).toEqual('test@example.com');
    expect(profile.name).toEqual('John Doe');
    expect(profile.age).toEqual(25);
    expect(profile.bio).toEqual('Looking for meaningful connections');
    expect(profile.gender).toEqual('male');
    expect(profile.interested_in).toEqual('female');
    expect(profile.location_lat).toEqual(40.7128);
    expect(profile.location_lng).toEqual(-74.0060);
    expect(profile.city).toEqual('New York');
    expect(profile.is_active).toBe(true);
    expect(profile.created_at).toBeInstanceOf(Date);
    expect(profile.updated_at).toBeInstanceOf(Date);
  });

  it('should enforce unique email constraint', async () => {
    // Create first profile
    await createUserProfile(testInput);

    // Attempt to create second profile with same email
    const duplicateInput: CreateUserProfileInput = {
      ...testInput,
      name: 'Different Name'
    };

    await expect(createUserProfile(duplicateInput)).rejects.toThrow(/unique/i);
  });

  it('should handle different gender and interested_in combinations', async () => {
    const testCases = [
      { gender: 'female' as const, interested_in: 'male' as const },
      { gender: 'other' as const, interested_in: 'both' as const },
      { gender: 'male' as const, interested_in: 'male' as const }
    ];

    for (let i = 0; i < testCases.length; i++) {
      const testCase = testCases[i];
      const input: CreateUserProfileInput = {
        ...testInput,
        email: `test${i}@example.com`,
        gender: testCase.gender,
        interested_in: testCase.interested_in
      };

      const result = await createUserProfile(input);
      
      expect(result.gender).toEqual(testCase.gender);
      expect(result.interested_in).toEqual(testCase.interested_in);
      expect(result.email).toEqual(`test${i}@example.com`);
    }
  });

  it('should handle GPS coordinates edge cases', async () => {
    const edgeCaseInput: CreateUserProfileInput = {
      ...testInput,
      email: 'edge@example.com',
      location_lat: -90, // Minimum latitude
      location_lng: 180  // Maximum longitude
    };

    const result = await createUserProfile(edgeCaseInput);

    expect(result.location_lat).toEqual(-90);
    expect(result.location_lng).toEqual(180);
  });

  it('should set is_active to true by default', async () => {
    const result = await createUserProfile(testInput);
    expect(result.is_active).toBe(true);
  });

  it('should set timestamps correctly', async () => {
    const beforeCreate = new Date();
    const result = await createUserProfile(testInput);
    const afterCreate = new Date();

    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);
    expect(result.created_at.getTime()).toBeGreaterThanOrEqual(beforeCreate.getTime());
    expect(result.created_at.getTime()).toBeLessThanOrEqual(afterCreate.getTime());
    expect(result.updated_at.getTime()).toBeGreaterThanOrEqual(beforeCreate.getTime());
    expect(result.updated_at.getTime()).toBeLessThanOrEqual(afterCreate.getTime());
  });
});