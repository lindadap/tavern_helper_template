import { registerMvuSchema } from 'https://testingcf.jsdelivr.net/gh/StageDog/tavern_resource/dist/util/mvu_zod.js';
import { Schema, type OutpostDelta } from '../../schema';
import {
  applyOutpostUpdatesToArchive,
  ARCHIVE_KEY,
  sanitizeArchive,
} from '../../界面/状态栏/roster-archive';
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

async function mergeOutpostUpdatesToChatArchive(changes: Record<string, OutpostDelta>) {
  if (Object.keys(changes).length === 0) return;
  if (typeof getVariables !== 'function' || typeof updateVariablesWith !== 'function') return;
  try {
    const vars = getVariables({ type: 'chat' }) as Record<string, unknown> | undefined;
    const currentArchive = sanitizeArchive(vars?.[ARCHIVE_KEY]);
    const { nextArchive, changedNames } = applyOutpostUpdatesToArchive(currentArchive, changes);
    if (changedNames.length === 0) return;
    await updateVariablesWith(
      chatVars => {
        chatVars[ARCHIVE_KEY] = nextArchive;
        return chatVars;
      },
      { type: 'chat' },
    );
    console.info(`[拌面园区] 已将外勤互动进展自动回写冷库: ${changedNames.join('、')}`);
  } catch (error) {
    console.error('[拌面园区] 外勤冷库回写失败', error);
  }
}

async function start() {
  await waitGlobalInitialized('Mvu');
  registerMvuSchema(Schema);
  eventOn(Mvu.events.VARIABLE_UPDATE_ENDED, (variables, previous) => {
    const { lastAiMessage, lastUserMessage } = readRecentMessagePair();
    const { outpostChanges } = applyPostUpdateRules(variables?.stat_data, previous?.stat_data, {
      lastAiMessage,
      lastUserMessage,
    });
    if (Object.keys(outpostChanges).length > 0) {
      void mergeOutpostUpdatesToChatArchive(outpostChanges);
    }
  });
  console.info('[拌面园区] 单角色变量结构已注册');
}

$(errorCatched(start));
