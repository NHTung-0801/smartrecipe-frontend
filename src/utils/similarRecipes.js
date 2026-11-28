/**
 * Ranks public recipes by shared tag overlap with the current recipe,
 * breaking ties by matching difficulty, like count, and recency.
 *
 * @param {object} currentRecipe
 * @param {Array} publicRecipes
 * @param {number} limit
 * @returns {Array}
 */
export function selectSimilarRecipes(currentRecipe, publicRecipes, limit = 3) {
  const candidates = Array.isArray(publicRecipes) ? publicRecipes : [];
  if (candidates.length === 0) return [];

  const currentId = Number(currentRecipe?.id);
  const others = candidates.filter((item) => item && Number(item.id) !== currentId);

  if (others.length === 0) {
    return candidates.slice(0, limit);
  }

  const tagIds = new Set(
    (currentRecipe?.tags || [])
      .map((t) => t?.id)
      .filter((id) => id !== undefined && id !== null)
  );
  const tagNames = new Set(
    (currentRecipe?.tags || [])
      .map((t) => t?.name?.trim().toLowerCase())
      .filter(Boolean)
  );

  const hasCurrentTags = tagIds.size > 0 || tagNames.size > 0;

  const scored = others.map((item) => {
    let sharedTags = 0;
    if (hasCurrentTags && Array.isArray(item.tags)) {
      for (const tag of item.tags) {
        const idMatch = tag?.id != null && tagIds.has(tag.id);
        const nameMatch = tag?.name && tagNames.has(tag.name.trim().toLowerCase());
        if (idMatch || nameMatch) {
          sharedTags += 1;
        }
      }
    }

    const sameDifficulty =
      currentRecipe?.difficulty && item.difficulty === currentRecipe.difficulty ? 1 : 0;
    const likeCount = Number(item.likeCount || 0);
    const createdAtTs = item.createdAt ? Date.parse(item.createdAt) || 0 : 0;

    return { item, sharedTags, sameDifficulty, likeCount, createdAtTs };
  });

  scored.sort((a, b) => {
    if (b.sharedTags !== a.sharedTags) return b.sharedTags - a.sharedTags;
    if (b.sameDifficulty !== a.sameDifficulty) return b.sameDifficulty - a.sameDifficulty;
    if (b.likeCount !== a.likeCount) return b.likeCount - a.likeCount;
    return b.createdAtTs - a.createdAtTs;
  });

  return scored.slice(0, limit).map((entry) => entry.item);
}
