import { registerMvuSchema } from 'https://testingcf.jsdelivr.net/gh/StageDog/tavern_resource/dist/util/mvu_zod.js';
import { Schema, type OutpostDelta } from '../../schema';
import {
  FAME_KEY,
  generateRandomFameSeed,
  settleParkFameForDay,
} from '../../park-fame';
import {
  applyOutpostUpdatesToArchive,
  ARCHIVE_KEY,
  sanitizeArchive,
} from '../../界面/状态栏/roster-archive';
import {
  pruneRewoundMilestones,
  sanitizeStoryMilestones,
  STORY_MILESTONES_KEY,
  type StoryMilestonesMap,
} from '../../story-milestones';
import {
  CG_GALLERY_KEY,
  reconcileCgGalleryWithFloors,
  sanitizeCgGallery,
  type SimpleChatFloor,
} from '../../cg-catalog';
import {
  settleShopStateForDay,
  SHOP_STATE_KEY,
} from '../../shop-catalog';
import { applyPostUpdateRules } from './limits';

function readRecentMessagePair(): { lastAiMessage: string; lastUserMessage: string } {
  try {
    if (typeof getChatMessages !== 'function') return { lastAiMessage: '', lastUserMessage: '' };
    const lastId = typeof getLastMessageId === 'function' ? getLastMessageId() : -1;
    const range = lastId >= 0 ? `${Math.max(0, lastId - 3)}-${lastId}` : -1;
    const msgs = getChatMessages(range);
    let lastAiMessage = '';
    let lastUserMessage = '';
    for (let i = msgs.length - 1; i >= 0; i--) {
      const m = msgs[i];
      if (!m || typeof m.message !== 'string') continue;
      if (!lastAiMessage && m.role === 'assistant') lastAiMessage = m.message;
      if (!lastUserMessage && m.role === 'user') lastUserMessage = m.message;
      if (lastAiMessage && lastUserMessage) break;
    }
    return { lastAiMessage, lastUserMessage };
  } catch {
    return { lastAiMessage: '', lastUserMessage: '' };
  }
}

function readCurrentMilestones(): {
  milestones: StoryMilestonesMap;
  latestFloorId?: number;
  prunedChanged: boolean;
} {
  try {
    const latestFloorId = typeof getLastMessageId === 'function' ? getLastMessageId() : undefined;
    if (typeof getVariables !== 'function') {
      return { milestones: {}, latestFloorId, prunedChanged: false };
    }
    const vars = getVariables({ type: 'chat' }) as Record<string, unknown> | undefined;
    const raw = sanitizeStoryMilestones(vars?.[STORY_MILESTONES_KEY]);
    const pruned = pruneRewoundMilestones(raw, latestFloorId);
    return { milestones: pruned.next, latestFloorId, prunedChanged: pruned.changed };
  } catch {
    return { milestones: {}, latestFloorId: undefined, prunedChanged: false };
  }
}

function readAllAssistantFloors(latestFloorId?: number): SimpleChatFloor[] {
  try {
    if (typeof getChatMessages !== 'function') return [];
    const lastId =
      latestFloorId !== undefined && Number.isFinite(latestFloorId) && latestFloorId >= 0
        ? Math.floor(latestFloorId)
        : typeof getLastMessageId === 'function'
          ? getLastMessageId()
          : 0;
    const range = lastId >= 0 ? `0-${lastId}` : 0;
    const msgs = getChatMessages(range, { role: 'assistant' }) as SimpleChatFloor[];
    return Array.isArray(msgs) ? msgs : [];
  } catch {
    return [];
  }
}

async function syncCgGalleryOnly(currentDayHint?: number) {
  if (typeof getVariables !== 'function' || typeof updateVariablesWith !== 'function') return;
  try {
    const latestFloorId = typeof getLastMessageId === 'function' ? getLastMessageId() : undefined;
    const vars = getVariables({ type: 'chat' }) as Record<string, unknown> | undefined;
    const existingGallery = sanitizeCgGallery(vars?.[CG_GALLERY_KEY]);
    const floors = readAllAssistantFloors(latestFloorId);
    const fallbackDay =
      currentDayHint !== undefined && Number.isFinite(currentDayHint) && currentDayHint >= 1
        ? Math.floor(currentDayHint)
        : (() => {
            try {
              const latestVars =
                latestFloorId !== undefined && latestFloorId >= 0
                  ? (getVariables({ type: 'message', message_id: latestFloorId }) as Record<string, any> | undefined)
                  : undefined;
              const d = Number(latestVars?.stat_data?.系统?.天数 ?? 1);
              return Number.isFinite(d) && d >= 1 ? Math.floor(d) : 1;
            } catch {
              return 1;
            }
          })();

    const galleryRes = reconcileCgGalleryWithFloors(existingGallery, floors, fallbackDay, latestFloorId);
    if (!galleryRes.changed) return;

    await updateVariablesWith(
      chatVars => {
        chatVars[CG_GALLERY_KEY] = galleryRes.next;
        return chatVars;
      },
      { type: 'chat' },
    );
    if (galleryRes.newlyUnlocked.length > 0) {
      console.info(`[拌面园区] 正文插图已自动收录至 CG 图库: ${galleryRes.newlyUnlocked.join('、')}`);
    }
  } catch (error) {
    console.error('[拌面园区] CG 图库自动同步失败', error);
  }
}

async function syncChatSidecars(
  changes: Record<string, OutpostDelta>,
  currentDay: number,
  latestFloorId?: number,
  prunedMilestones?: StoryMilestonesMap,
) {
  if (typeof getVariables !== 'function' || typeof updateVariablesWith !== 'function') return;
  try {
    const vars = getVariables({ type: 'chat' }) as Record<string, unknown> | undefined;
    const currentArchive = sanitizeArchive(vars?.[ARCHIVE_KEY]);
    const hasOutpostChanges = Object.keys(changes).length > 0;
    const { nextArchive, changedNames } = hasOutpostChanges
      ? applyOutpostUpdatesToArchive(currentArchive, changes)
      : { nextArchive: currentArchive, changedNames: [] as string[] };

    const safeDay = Number.isFinite(currentDay) && currentDay >= 1 ? Math.floor(currentDay) : 1;
    const fameRes = settleParkFameForDay(
      vars?.[FAME_KEY],
      safeDay,
      nextArchive,
      generateRandomFameSeed(),
      { latestFloorId },
    );

    const existingGallery = sanitizeCgGallery(vars?.[CG_GALLERY_KEY]);
    const floors = readAllAssistantFloors(latestFloorId);
    const galleryRes = reconcileCgGalleryWithFloors(existingGallery, floors, safeDay, latestFloorId);

    const shopRes = settleShopStateForDay(vars?.[SHOP_STATE_KEY], safeDay, nextArchive, {
      latestFloorId,
    });

    if (
      changedNames.length === 0 &&
      !fameRes.changed &&
      !prunedMilestones &&
      !galleryRes.changed &&
      !shopRes.changed
    ) {
      return;
    }

    await updateVariablesWith(
      chatVars => {
        if (changedNames.length > 0) {
          chatVars[ARCHIVE_KEY] = nextArchive;
        }
        if (fameRes.changed) {
          chatVars[FAME_KEY] = fameRes.state;
        }
        if (prunedMilestones) {
          chatVars[STORY_MILESTONES_KEY] = prunedMilestones;
        }
        if (galleryRes.changed) {
          chatVars[CG_GALLERY_KEY] = galleryRes.next;
        }
        if (shopRes.changed) {
          chatVars[SHOP_STATE_KEY] = shopRes.state;
        }
        return chatVars;
      },
      { type: 'chat' },
    );
    if (changedNames.length > 0) {
      console.info(`[拌面园区] 已将外勤互动进展自动回写冷库: ${changedNames.join('、')}`);
    }
    if (fameRes.newlySettled.length > 0) {
      const gained = fameRes.newlySettled.reduce((sum, r) => sum + r.gain, 0);
      console.info(
        `[拌面园区] 已完成 5 日名气结算（第${fameRes.state.lastSettledDay}天）：本次提升 ${gained} 名，当前第 ${fameRes.state.rank} 名（${fameRes.state.tier}）`,
      );
    }
    if (galleryRes.newlyUnlocked.length > 0) {
      console.info(`[拌面园区] 正文插图已自动收录至 CG 图库: ${galleryRes.newlyUnlocked.join('、')}`);
    }
    if (shopRes.earnedToday > 0) {
      console.info(`[拌面园区] 已自动结算外派每日信用点入账: +${shopRes.earnedToday} 点`);
    }
  } catch (error) {
    console.error('[拌面园区] 聊天级扩展数据同步失败', error);
  }
}

async function start() {
  await waitGlobalInitialized('Mvu');
  registerMvuSchema(Schema);
  eventOn(Mvu.events.VARIABLE_UPDATE_ENDED, (variables, previous) => {
    const { lastAiMessage, lastUserMessage } = readRecentMessagePair();
    const { milestones, latestFloorId, prunedChanged } = readCurrentMilestones();
    const { outpostChanges } = applyPostUpdateRules(variables?.stat_data, previous?.stat_data, {
      lastAiMessage,
      lastUserMessage,
      unlockedMilestones: milestones,
      latestFloorId,
    });
    const currentDay = Number(variables?.stat_data?.系统?.天数 ?? 1);
    let milestonesToPersist = prunedChanged ? milestones : undefined;
    // If Wu Tiantian joined via freeform chat dialogue (without clicking the Day 7 button),
    // automatically record her exact join day so +8d / +20d exclusive story timers start accurately.
    const prevWttJoined = previous?.stat_data?.吴恬恬?.已入园 === true;
    const nextWttJoined = variables?.stat_data?.吴恬恬?.已入园 === true;
    if (!prevWttJoined && nextWttJoined && !milestones.wtt_join_day7?.unlocked) {
      const safeJoinDay = Number.isFinite(currentDay) && currentDay >= 1 ? Math.floor(currentDay) : 1;
      milestonesToPersist = {
        ...milestones,
        wtt_join_day7: {
          unlocked: true,
          messageId: latestFloorId !== undefined && latestFloorId >= 0 ? latestFloorId : 0,
          day: safeJoinDay,
        },
      };
    }
    void syncChatSidecars(outpostChanges, currentDay, latestFloorId, milestonesToPersist);
  });

  if (typeof tavern_events !== 'undefined') {
    for (const evt of [
      tavern_events.MESSAGE_RECEIVED,
      tavern_events.MESSAGE_SWIPED,
      tavern_events.MESSAGE_DELETED,
      tavern_events.MESSAGE_EDITED,
    ]) {
      if (evt) {
        eventOn(evt, () => {
          void syncCgGalleryOnly();
        });
      }
    }
  }
  console.info('[拌面园区] 单角色变量结构已注册');
}

$(errorCatched(start));
