import type { Schema } from '../../schema';
import {
  applyParkFameBonus,
  FAME_KEY,
  generateRandomFameSeed,
  writeParkFame,
} from '../../park-fame';
import { pickAdvanceEvent, type AdvanceHistory } from './time-advance-events';

const HISTORY_KEY = 'banmian_advance_history';

function readHistory(): AdvanceHistory {
  const vars = getVariables({ type: 'chat' }) as Record<string, unknown> | undefined;
  const raw = vars?.[HISTORY_KEY] as Partial<AdvanceHistory> | undefined;
  return {
    exclusiveTriggered:
      raw?.exclusiveTriggered && typeof raw.exclusiveTriggered === 'object'
        ? { ...(raw.exclusiveTriggered as Record<string, boolean>) }
        : {},
    recentCommonIds: Array.isArray(raw?.recentCommonIds)
      ? raw.recentCommonIds.filter((id): id is string => typeof id === 'string')
      : [],
  };
}

export async function requestTimeAdvance(
  source: 'tavern' | 'preview',
  data: Schema,
  effectiveStage?: Schema['吕青青']['$阶段'],
) {
  if (source === 'preview') return '预览模式不会发送消息。';

  const { prompt, nextHistory, nextDay, fameBonus } = pickAdvanceEvent(
    {
      day: data.系统.天数,
      shaping: data.吕青青.塑形度,
      stage: effectiveStage ?? data.吕青青.$阶段,
      wutiantianJoined: data.吴恬恬.已入园,
      wutiantianStage: data.吴恬恬.已结算阶段,
      wutiantianNutrition: data.吴恬恬.养分值,
      roster: data.名册,
    },
    readHistory(),
  );

  await updateVariablesWith(
    vars => {
      vars[HISTORY_KEY] = nextHistory;
      return vars;
    },
    { type: 'chat' },
  );

  // Do NOT mutate the previous AI floor's stat_data.吕青青.在场 (prevents retroactively
  // popping open a hidden heroine status bar on an off-stage floor). EJS worldbooks
  // read the newly inserted <TimeAdvanceEvent> directly via getChatMessages(-1, -1, 'user').
  await createChatMessages([{ role: 'user', message: prompt, is_hidden: false }], {
    insert_before: 'end',
    refresh: 'affected',
  });

  // Persist floating event fame bonus bound to the inserted event message floor (auto-reverts if deleted).
  if (fameBonus && fameBonus.gain > 0) {
    try {
      const eventFloorId = typeof getLastMessageId === 'function' ? getLastMessageId() : undefined;
      const chatVars = (getVariables({ type: 'chat' }) as Record<string, unknown> | undefined) ?? {};
      const bonusRes = applyParkFameBonus(
        chatVars[FAME_KEY],
        {
          id: fameBonus.id,
          source: 'event',
          title: fameBonus.title,
          reason: fameBonus.reason,
          day: nextDay,
          ...(eventFloorId !== undefined && eventFloorId >= 0 ? { floorId: eventFloorId } : {}),
          gain: fameBonus.gain,
        },
        generateRandomFameSeed(),
      );
      if (bonusRes.added) {
        await writeParkFame('tavern', bonusRes.state);
      }
    } catch (err) {
      console.warn('[拌面园区] 事件名气加成写入失败', err);
    }
  }

  await triggerSlash('/trigger');
  return '';
}
