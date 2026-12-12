import {
  CG_CATALOG,
  CG_GALLERY_KEY,
  mergeGlobalUnlockedCgIds,
  pruneRewoundCgGallery,
  readGlobalUnlockedCgIds,
  reconcileCgGalleryWithFloors,
  sanitizeCgGallery,
  type CgCatalogEntry,
  type CgGalleryMap,
  type SimpleChatFloor,
} from '../../cg-catalog';

export function readChatCgGallery(source: 'tavern' | 'preview'): CgGalleryMap {
  if (source !== 'tavern') return {};
  try {
    if (typeof getVariables !== 'function') return {};
    const vars = getVariables({ type: 'chat' }) as Record<string, unknown> | undefined;
    return sanitizeCgGallery(vars?.[CG_GALLERY_KEY]);
  } catch {
    return {};
  }
}

export async function writeChatCgGallery(
  source: 'tavern' | 'preview',
  gallery: CgGalleryMap,
): Promise<void> {
  if (source !== 'tavern') return;
  if (typeof updateVariablesWith !== 'function') return;
  try {
    await updateVariablesWith(
      vars => {
        vars[CG_GALLERY_KEY] = gallery;
        return vars;
      },
      { type: 'chat' },
    );
  } catch (error) {
    console.error('[拌面园区] CG 图库状态写入失败', error);
  }
}

/**
 * Reads assistant messages up to `maxFloorId` so prose-embedded CGs light up immediately
 * even before MVU finishes running, and handles swipe-away / floor deletion cleanly.
 */
export function scanTavernFloorsForCgGallery(
  existing: CgGalleryMap,
  currentDay: number,
  maxFloorId?: number,
  catalog: readonly CgCatalogEntry[] = CG_CATALOG,
): { next: CgGalleryMap; changed: boolean; newlyUnlocked: string[] } {
  const pruned = pruneRewoundCgGallery(existing, maxFloorId);
  try {
    if (typeof getChatMessages !== 'function') {
      return { next: pruned.next, changed: pruned.changed, newlyUnlocked: [] };
    }
    const lastId =
      maxFloorId !== undefined && Number.isFinite(maxFloorId) && maxFloorId >= 0
        ? Math.floor(maxFloorId)
        : typeof getLastMessageId === 'function'
          ? getLastMessageId()
          : 0;
    const range = lastId >= 0 ? `0-${lastId}` : 0;
    const msgs = getChatMessages(range, { role: 'assistant' }) as SimpleChatFloor[];
    const reconciled = reconcileCgGalleryWithFloors(pruned.next, msgs ?? [], currentDay, lastId, catalog);
    return {
      next: reconciled.next,
      changed: pruned.changed || reconciled.changed,
      newlyUnlocked: reconciled.newlyUnlocked,
    };
  } catch {
    return { next: pruned.next, changed: pruned.changed, newlyUnlocked: [] };
  }
}

export function syncGlobalCgIds(unlockedIds: readonly string[]): Set<string> {
  if (unlockedIds.length === 0) return readGlobalUnlockedCgIds();
  return mergeGlobalUnlockedCgIds(unlockedIds);
}
