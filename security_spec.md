# Firestore Security Specification (Little_Chef)

## 1. Data Invariants
1. A `UserKitchenProfile` at `/users/{userId}` contains PII (`email`, `telegramChatId`) and can ONLY be read, created, or updated by the verified owner (`request.auth.uid == userId && request.auth.token.email_verified == true`), with `uid == userId` immutable and `createdAt == request.time`.
2. Subcollections under `/users/{userId}/shoppingItems/{itemId}`, `/users/{userId}/mealPlan/{entryId}`, and `/users/{userId}/timers/{timerId}` enforce the **Master Gate**: parent `/users/{userId}` must exist, `ownerId == userId == request.auth.uid`, and `list` queries explicitly require `resource.data.ownerId == request.auth.uid`.
3. A `CookingTimerItem` locks transitions once `status == 'completed'` (terminal state lock).
4. A `TelegramPairingCode` at `/telegramPairingCodes/{code}` can only be read, created, or deleted by `ownerId == request.auth.uid` and requires alphanumeric uppercase ID (`^[A-Z0-9]{6,16}$`).
5. A `CommunityRecipe` at `/communityRecipes/{recipeId}` enforces `authorId == request.auth.uid` on create/update/delete, bounded arrays (`ingredients.size() <= 40`, `steps.size() <= 30`, `tags.size() <= 12`), bounded strings, server timestamps, and `isPublished == true` for public reads/lists.
6. A `RecipeReview` at `/recipeReviews/{reviewId}` enforces `userId == request.auth.uid`, `rating` in `[1, 5]`, comment `<= 800` chars, and server `createdAt`.

## 2. The Dirty Dozen Adversarial Payloads
1. **Unauthenticated read of `/users/alice`** -> `PERMISSION_DENIED` (no auth token).
2. **Cross-user read of `/users/alice` by `bob`** -> `PERMISSION_DENIED` (`uid != userId`).
3. **Unverified email write to `/users/bob`** (`email_verified: false`) -> `PERMISSION_DENIED`.
4. **Shadow field injection on `/users/bob`** (`{ ..., isAdmin: true }`) -> `PERMISSION_DENIED` (`keys().hasOnly(...)`).
5. **Owner spoofing on `/users/bob/shoppingItems/item1`** (`ownerId: 'alice'`) -> `PERMISSION_DENIED`.
6. **Oversized string DoW on shopping item** (`name` 500 chars > 140) -> `PERMISSION_DENIED`.
7. **Bad document ID injection on `communityRecipes`** (`id` with spaces/slashes > 128 chars) -> `PERMISSION_DENIED` (`isValidId`).
8. **Forged client timestamp on `communityRecipes`** (`createdAt` != `request.time`) -> `PERMISSION_DENIED`.
9. **Terminal timer mutation** (updating `timers/t1` after `status == 'completed'`) -> `PERMISSION_DENIED`.
10. **Unbounded array injection on `UserKitchenProfile.favorites`** (`favorites.size() == 150 > 100`) -> `PERMISSION_DENIED`.
11. **Blanket collection list scraping on `/users/{uid}/mealPlan`** without `ownerId` match -> `PERMISSION_DENIED`.
12. **Out-of-range rating or spoofed author on `/recipeReviews/rev1`** (`rating: 99` or `userId: 'other'`) -> `PERMISSION_DENIED`.
