import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import type {
  ActiveCookingTimer,
  Language,
  MealPlanEntry,
  Recipe,
  Review,
  ShoppingListItem,
  UserProfile,
} from '../types';

function clampStr(val: string | undefined, max: number, fallback = ''): string {
  const s = (val ?? fallback).trim();
  return s.length > max ? s.slice(0, max) : s;
}

function sanitizeDocId(raw: string): string {
  const clean = raw.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 120);
  return clean || `doc-${Date.now()}`;
}

export async function ensureUserProfileDoc(
  uid: string,
  email: string,
  fullName: string,
  language: Language
): Promise<UserProfile> {
  const userRef = doc(db, 'users', uid);
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      const data = snap.data();
      return {
        id: uid,
        email: String(data.email || email),
        fullName: String(data.fullName || fullName),
        bio: String(data.bio || ''),
        favoriteCuisine: data.favoriteCuisine || 'uzbek',
        dietaryPreference: data.dietaryPreference || 'none',
        telegramChatId: data.telegramChatId || '',
        telegramUsername: data.telegramUsername || '',
        telegramLinked: Boolean(data.telegramLinked),
        createdAt: new Date().toISOString(),
      };
    }

    const payload = {
      uid,
      email: clampStr(email, 200, 'chef@littlechef.kitchen'),
      fullName: clampStr(fullName, 120, 'Little Chef'),
      bio: 'Home cook exploring global flavors on Little_Chef.',
      favoriteCuisine: 'uzbek',
      dietaryPreference: 'none',
      language,
      favorites: ['rec-uzbek-plov', 'rec-italian-tiramisu'],
      telegramChatId: '',
      telegramUsername: '',
      telegramLinked: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    await setDoc(userRef, payload);
    return {
      id: uid,
      email: payload.email,
      fullName: payload.fullName,
      bio: payload.bio,
      favoriteCuisine: 'uzbek',
      dietaryPreference: 'none',
      telegramChatId: '',
      telegramUsername: '',
      telegramLinked: false,
      createdAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserProfileFields(
  uid: string,
  profile: UserProfile,
  language: Language
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      fullName: clampStr(profile.fullName, 120, 'Little Chef'),
      bio: clampStr(profile.bio, 600),
      favoriteCuisine: profile.favoriteCuisine || 'uzbek',
      dietaryPreference: profile.dietaryPreference || 'none',
      language,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateUserTelegramLink(
  uid: string,
  linked: boolean,
  telegramChatId = '',
  telegramUsername = ''
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      telegramLinked: linked,
      telegramChatId: clampStr(telegramChatId, 64),
      telegramUsername: clampStr(telegramUsername, 64),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveFavoritesToFirestore(uid: string, favorites: string[]): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      favorites: favorites.slice(0, 100),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createPairingCodeDoc(
  uid: string,
  code: string,
  language: Language
): Promise<void> {
  const cleanCode = code.replace(/[^A-Z0-9]/g, '').slice(0, 16);
  const path = `telegramPairingCodes/${cleanCode}`;
  try {
    await setDoc(doc(db, 'telegramPairingCodes', cleanCode), {
      ownerId: uid,
      code: cleanCode,
      language,
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function syncShoppingListToFirestore(
  uid: string,
  items: ShoppingListItem[]
): Promise<void> {
  const colPath = `users/${uid}/shoppingItems`;
  try {
    const q = query(collection(db, colPath), where('ownerId', '==', uid), limit(120));
    const existingSnap = await getDocs(q);
    const batch = writeBatch(db);
    const incomingIds = new Set(items.map((i) => sanitizeDocId(i.id)));

    for (const d of existingSnap.docs) {
      if (!incomingIds.has(d.id)) {
        batch.delete(d.ref);
      }
    }

    for (const item of items.slice(0, 100)) {
      const id = sanitizeDocId(item.id);
      const ref = doc(db, colPath, id);
      const exists = existingSnap.docs.some((d) => d.id === id);
      if (exists) {
        batch.update(ref, {
          name: clampStr(item.name, 140, 'Ingredient'),
          quantity: Math.max(0, Math.min(100000, Number(item.quantity) || 1)),
          unit: clampStr(item.unit, 40, 'pcs'),
          aisle: item.aisle || 'other',
          checked: Boolean(item.checked),
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.set(ref, {
          ownerId: uid,
          name: clampStr(item.name, 140, 'Ingredient'),
          quantity: Math.max(0, Math.min(100000, Number(item.quantity) || 1)),
          unit: clampStr(item.unit, 40, 'pcs'),
          aisle: item.aisle || 'other',
          checked: Boolean(item.checked),
          recipeTitle: clampStr(item.recipeTitle, 140),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, colPath);
  }
}

export async function syncMealPlanToFirestore(
  uid: string,
  entries: MealPlanEntry[]
): Promise<void> {
  const colPath = `users/${uid}/mealPlan`;
  try {
    const q = query(collection(db, colPath), where('ownerId', '==', uid), limit(60));
    const existingSnap = await getDocs(q);
    const batch = writeBatch(db);
    const incomingIds = new Set(entries.map((e) => sanitizeDocId(e.id)));

    for (const d of existingSnap.docs) {
      if (!incomingIds.has(d.id)) {
        batch.delete(d.ref);
      }
    }

    for (const entry of entries.slice(0, 50)) {
      const id = sanitizeDocId(entry.id);
      const ref = doc(db, colPath, id);
      const exists = existingSnap.docs.some((d) => d.id === id);
      if (exists) {
        batch.update(ref, {
          day: entry.day,
          slot: entry.slot,
          recipeId: sanitizeDocId(entry.recipeId),
          servings: Math.max(1, Math.min(32, Number(entry.servings) || 2)),
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.set(ref, {
          ownerId: uid,
          day: entry.day,
          slot: entry.slot,
          recipeId: sanitizeDocId(entry.recipeId),
          servings: Math.max(1, Math.min(32, Number(entry.servings) || 2)),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, colPath);
  }
}

export async function saveCookingTimerToFirestore(
  uid: string,
  timer: ActiveCookingTimer
): Promise<void> {
  const id = sanitizeDocId(timer.id);
  const path = `users/${uid}/timers/${id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'timers', id), {
      ownerId: uid,
      recipeSlug: clampStr(timer.recipeSlug, 160, 'recipe'),
      recipeTitle: clampStr(timer.recipeTitle, 160, 'Dish'),
      stepNumber: Math.max(0, Math.min(100, Number(timer.stepNumber) || 1)),
      durationSeconds: Math.max(1, Math.min(86400, Number(timer.durationSeconds) || 60)),
      endsAtMs: Number(timer.endsAtMs),
      status: timer.status,
      notifyTelegram: Boolean(timer.notifyTelegram),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteCookingTimerFromFirestore(uid: string, timerId: string): Promise<void> {
  const id = sanitizeDocId(timerId);
  const path = `users/${uid}/timers/${id}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'timers', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createCommunityRecipeInFirestore(
  recipe: Recipe,
  source: 'web' | 'telegram' | 'miniapp' = 'web'
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) return;
  const id = sanitizeDocId(recipe.id);
  const path = `communityRecipes/${id}`;
  try {
    await setDoc(doc(db, 'communityRecipes', id), {
      id,
      slug: clampStr(recipe.slug, 160, id),
      title: {
        en: clampStr(recipe.title.en, 160, 'Recipe'),
        ru: clampStr(recipe.title.ru, 160, recipe.title.en),
        uz: clampStr(recipe.title.uz, 160, recipe.title.en),
      },
      description: {
        en: clampStr(recipe.description.en, 1000, 'Homemade dish'),
        ru: clampStr(recipe.description.ru, 1000, recipe.description.en),
        uz: clampStr(recipe.description.uz, 1000, recipe.description.en),
      },
      country: recipe.country,
      category: recipe.category,
      isVegan: Boolean(recipe.isVegan),
      isVegetarian: Boolean(recipe.isVegetarian),
      prepTimeMinutes: Math.max(0, Math.min(1440, Number(recipe.prepTimeMinutes) || 10)),
      cookTimeMinutes: Math.max(0, Math.min(1440, Number(recipe.cookTimeMinutes) || 20)),
      totalTimeMinutes: Math.max(1, Math.min(2880, Number(recipe.totalTimeMinutes) || 30)),
      difficulty: recipe.difficulty,
      servings: Math.max(1, Math.min(32, Number(recipe.servings) || 4)),
      image: clampStr(recipe.image, 400, '/images/hero-table.jpg'),
      ingredients: recipe.ingredients.slice(0, 40),
      steps: recipe.steps.slice(0, 30),
      nutrition: recipe.nutrition,
      tags: recipe.tags.slice(0, 12),
      authorId: uid,
      authorName: clampStr(recipe.authorName, 120, 'Little Chef'),
      source,
      isPublished: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchCommunityRecipesFromFirestore(): Promise<Recipe[]> {
  const path = 'communityRecipes';
  try {
    const q = query(collection(db, path), where('isPublished', '==', true), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: String(data.id || d.id),
        slug: String(data.slug || d.id),
        title: data.title,
        description: data.description,
        country: data.country,
        category: data.category,
        isVegan: Boolean(data.isVegan),
        isVegetarian: Boolean(data.isVegetarian),
        prepTimeMinutes: Number(data.prepTimeMinutes) || 10,
        cookTimeMinutes: Number(data.cookTimeMinutes) || 20,
        totalTimeMinutes: Number(data.totalTimeMinutes) || 30,
        difficulty: data.difficulty || 'easy',
        servings: Number(data.servings) || 4,
        image: String(data.image || '/images/hero-table.jpg'),
        galleryImages: [String(data.image || '/images/hero-table.jpg')],
        ingredients: Array.isArray(data.ingredients) ? data.ingredients : [],
        steps: Array.isArray(data.steps) ? data.steps : [],
        nutrition: data.nutrition || { calories: 350, protein: 12, fat: 10, carbs: 45 },
        rating: 5.0,
        reviewCount: 1,
        tags: Array.isArray(data.tags) ? data.tags : ['community'],
        authorId: String(data.authorId || ''),
        authorName: String(data.authorName || ''),
        createdAt: new Date().toISOString(),
      } as Recipe;
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createReviewInFirestore(review: Review): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) return;
  const id = sanitizeDocId(review.id);
  const path = `recipeReviews/${id}`;
  try {
    await setDoc(doc(db, 'recipeReviews', id), {
      recipeId: sanitizeDocId(review.recipeId),
      userId: uid,
      userName: clampStr(review.userName, 120, 'Chef'),
      rating: Math.max(1, Math.min(5, Number(review.rating) || 5)),
      comment: clampStr(review.comment, 800, 'Delicious!'),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchReviewsFromFirestore(): Promise<Review[]> {
  const path = 'recipeReviews';
  try {
    const q = query(collection(db, path), where('rating', '>=', 1), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        recipeId: String(data.recipeId),
        userId: String(data.userId),
        userName: String(data.userName),
        rating: Number(data.rating) || 5,
        comment: String(data.comment || ''),
        createdAt: new Date().toISOString(),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export function subscribeUserKitchen(
  uid: string,
  callbacks: {
    onProfile: (patch: Partial<UserProfile> & { favorites?: string[] }) => void;
    onShoppingList: (items: ShoppingListItem[]) => void;
    onMealPlan: (entries: MealPlanEntry[]) => void;
    onTimers: (timers: ActiveCookingTimer[]) => void;
  }
): () => void {
  const unsubUser = onSnapshot(
    doc(db, 'users', uid),
    (snap) => {
      if (!snap.exists()) return;
      const d = snap.data();
      callbacks.onProfile({
        fullName: d.fullName,
        bio: d.bio,
        favoriteCuisine: d.favoriteCuisine,
        dietaryPreference: d.dietaryPreference,
        telegramChatId: d.telegramChatId || '',
        telegramUsername: d.telegramUsername || '',
        telegramLinked: Boolean(d.telegramLinked),
        favorites: Array.isArray(d.favorites) ? d.favorites : undefined,
      });
    },
    (error) => handleFirestoreError(error, OperationType.GET, `users/${uid}`)
  );

  const shopPath = `users/${uid}/shoppingItems`;
  const unsubShop = onSnapshot(
    query(collection(db, shopPath), where('ownerId', '==', uid), limit(100)),
    (snap) => {
      const items: ShoppingListItem[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          name: String(data.name || ''),
          quantity: Number(data.quantity) || 1,
          unit: String(data.unit || 'pcs'),
          aisle: data.aisle || 'other',
          checked: Boolean(data.checked),
          recipeTitle: data.recipeTitle ? String(data.recipeTitle) : undefined,
        };
      });
      callbacks.onShoppingList(items);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, shopPath)
  );

  const planPath = `users/${uid}/mealPlan`;
  const unsubPlan = onSnapshot(
    query(collection(db, planPath), where('ownerId', '==', uid), limit(50)),
    (snap) => {
      const entries: MealPlanEntry[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          day: data.day,
          slot: data.slot,
          recipeId: String(data.recipeId),
          servings: Number(data.servings) || 2,
        };
      });
      callbacks.onMealPlan(entries);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, planPath)
  );

  const timersPath = `users/${uid}/timers`;
  const unsubTimers = onSnapshot(
    query(collection(db, timersPath), where('ownerId', '==', uid), limit(20)),
    (snap) => {
      const timers: ActiveCookingTimer[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          recipeSlug: String(data.recipeSlug || 'recipe'),
          recipeTitle: String(data.recipeTitle || 'Dish'),
          stepNumber: Number(data.stepNumber) || 1,
          durationSeconds: Number(data.durationSeconds) || 60,
          endsAtMs: Number(data.endsAtMs) || Date.now(),
          status: data.status || 'running',
          notifyTelegram: Boolean(data.notifyTelegram),
        };
      });
      callbacks.onTimers(timers);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, timersPath)
  );

  return () => {
    unsubUser();
    unsubShop();
    unsubPlan();
    unsubTimers();
  };
}
