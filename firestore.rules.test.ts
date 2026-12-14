/**
 * Adversarial Security Rules Verification Matrix for Little_Chef
 * Each case documents an invalid ("Dirty Dozen") payload expected to fail with PERMISSION_DENIED
 * against firestore.rules.
 */
export interface SecurityTestCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  authUid: string | null;
  emailVerified: boolean;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_TESTS: SecurityTestCase[] = [
  {
    id: 1,
    name: 'Unauthenticated read of private user profile',
    operation: 'get',
    path: '/users/alice_uid',
    authUid: null,
    emailVerified: false,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Cross-user PII read by another authenticated user',
    operation: 'get',
    path: '/users/alice_uid',
    authUid: 'bob_uid',
    emailVerified: true,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Unverified email user attempting profile creation',
    operation: 'create',
    path: '/users/bob_uid',
    authUid: 'bob_uid',
    emailVerified: false,
    payload: {
      uid: 'bob_uid',
      email: 'bob@example.com',
      fullName: 'Bob',
      language: 'ru',
      favorites: [],
      telegramLinked: false,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Shadow field injection (isAdmin) in user profile update',
    operation: 'update',
    path: '/users/bob_uid',
    authUid: 'bob_uid',
    emailVerified: true,
    payload: { isAdmin: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Owner spoofing in shopping list subcollection',
    operation: 'create',
    path: '/users/bob_uid/shoppingItems/item_1',
    authUid: 'bob_uid',
    emailVerified: true,
    payload: {
      ownerId: 'alice_uid',
      name: 'Salt',
      quantity: 1,
      unit: 'tsp',
      aisle: 'spices',
      checked: false,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Oversized string payload (DoW) in shopping item',
    operation: 'create',
    path: '/users/bob_uid/shoppingItems/item_2',
    authUid: 'bob_uid',
    emailVerified: true,
    payload: {
      ownerId: 'bob_uid',
      name: 'A'.repeat(250),
      quantity: 1,
      unit: 'kg',
      aisle: 'produce',
      checked: false,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Invalid path document ID injection on communityRecipes',
    operation: 'create',
    path: '/communityRecipes/invalid$id!with*bad@chars',
    authUid: 'bob_uid',
    emailVerified: true,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Forged client timestamp bypassing request.time check',
    operation: 'create',
    path: '/communityRecipes/rec_1',
    authUid: 'bob_uid',
    emailVerified: true,
    payload: { createdAt: '1999-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Mutating a completed cooking timer (terminal state lock)',
    operation: 'update',
    path: '/users/bob_uid/timers/timer_1',
    authUid: 'bob_uid',
    emailVerified: true,
    payload: { status: 'running' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Unbounded favorites array exceeding 100 entries',
    operation: 'update',
    path: '/users/bob_uid',
    authUid: 'bob_uid',
    emailVerified: true,
    payload: { favorites: Array.from({ length: 101 }, (_, i) => `rec-${i}`) },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Cross-user list attempt on another users mealPlan',
    operation: 'list',
    path: '/users/alice_uid/mealPlan',
    authUid: 'bob_uid',
    emailVerified: true,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Out-of-range rating or author spoofing on recipeReviews',
    operation: 'create',
    path: '/recipeReviews/rev_bad',
    authUid: 'bob_uid',
    emailVerified: true,
    payload: {
      recipeId: 'rec-uzbek-plov',
      userId: 'alice_uid',
      userName: 'Alice',
      rating: 10,
      comment: 'Spoofed',
    },
    expected: 'PERMISSION_DENIED',
  },
];
