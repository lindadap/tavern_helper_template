import {
  BATTLE_IDLE_SHUTOFF_TURNS,
  isCityLocation,
  normalizeMapLocation,
  normalizeWutiantianEmotion,
  NUTRITION_STAGES,
  nutritionStageOf,
  obedienceStageOf,
  pickLvqingqingLocation,
  pickNpcLocation,
  pickWutiantianLocation,
  settleWutiantianNutrition,
  stageOf,
  TIME_SLOTS,
  trustStageOf,
  type NutritionStage,
  type OutpostDelta,
  type TimeSlot,
} from '../../schema';
import {
  clampHeroineProgressWithLocks,
  resolveLvqingqingStage,
  type StoryMilestonesMap,
} from '../../story-milestones';

export function clampShapingChange(previous: number, proposed: number) {
  return Math.max(0, Math.min(300, Math.max(previous - 5, Math.min(previous + 7, proposed))));
}

export function clampNutritionChange(previous: number, proposed: number) {
  return Math.max(0, Math.min(200, Math.round(Math.max(previous - 25, Math.min(previous + 30, proposed)))));
}

function asNutritionStage(raw: unknown, fallbackValue: number): NutritionStage {
  return (NUTRITION_STAGES as readonly string[]).includes(String(raw))
    ? (String(raw) as NutritionStage)
    : nutritionStageOf(fallbackValue);
}

export interface PostUpdateContext {
  lastAiMessage?: string;
  lastUserMessage?: string;
  rng?: () => number;
  unlockedMilestones?: StoryMilestonesMap;
  latestFloorId?: number;
}

export interface PostUpdateResult {
  outpostChanges: Record<string, OutpostDelta>;
}

function asTimeSlot(raw: unknown): TimeSlot {
  return (TIME_SLOTS as readonly string[]).includes(String(raw)) ? (String(raw) as TimeSlot) : '上午';
}

export function hasCombatSignal(lastAiMessage = '', lastUserMessage = ''): boolean {
  return (
    lastAiMessage.includes('banmian-d20-panel') ||
    lastAiMessage.includes('D20 战术检定') ||
    lastAiMessage.includes('D20战术检定') ||
    lastUserMessage.includes('<ArenaBattleEvent') ||
    lastUserMessage.includes('【战斗开启】') ||
    lastUserMessage.includes('【斗兽场战斗中】')
  );
}

/**
 * Pure post-update hook executed after each MVU variable update:
 * 1. Enforces Lvqingqing shaping clamp [-5, +7] and recomputes stage.
 * 2. Clamps roster obedience/trust and recomputes derived stages.
 * 3. Extracts and clears transient `外勤变更` patches so background script merges them into chat archive.
 * 4. Runs 3-turn idle battle auto-shutoff fuse when D20 combat stops firing.
 * 5. Automatically rolls off-screen/new-day park locations at noon, dusk, or day change
 *    (respecting city companions, keeping Lvqingqing able to enter 老板办公室/老板卧室,
 *    restricting NPCs to park common rooms, and never auto-moving newcomers out of 调教室).
 */
export function applyPostUpdateRules(
  nextStat: Record<string, any> | undefined,
  prevStat: Record<string, any> | undefined,
  ctx: PostUpdateContext = {},
): PostUpdateResult {
  const outpostChanges: Record<string, OutpostDelta> = {};
  if (!nextStat || typeof nextStat !== 'object') return { outpostChanges };
  const rng = ctx.rng ?? Math.random;

  // 1. Lvqingqing shaping clamp (with milestone stage locks) & stage derivation
  const heroine = nextStat.吕青青;
  const prevHeroine = prevStat?.吕青青;
  const beforeShaping = Number(prevHeroine?.塑形度);
  const unlockedMilestones = ctx.unlockedMilestones ?? {};
  const milestoneCtx = { latestFloorId: ctx.latestFloorId };
  if (heroine && typeof heroine === 'object') {
    if (Number.isFinite(beforeShaping) && Number.isFinite(Number(heroine.塑形度))) {
      heroine.塑形度 = clampHeroineProgressWithLocks(
        '吕青青',
        beforeShaping,
        Number(heroine.塑形度),
        unlockedMilestones,
        milestoneCtx,
      );
      heroine.$阶段 = resolveLvqingqingStage(
        heroine.塑形度,
        heroine.爱恋确认 === true,
        unlockedMilestones,
        milestoneCtx,
      );
    } else if (Number.isFinite(Number(heroine.塑形度))) {
      heroine.$阶段 = resolveLvqingqingStage(
        Number(heroine.塑形度),
        heroine.爱恋确认 === true,
        unlockedMilestones,
        milestoneCtx,
      );
    }
    if (typeof heroine.位置 === 'string') {
      heroine.位置 = normalizeMapLocation(heroine.位置);
    }
  }

  // 1b. Wu Tiantian nutrition clamp [-25, +30], same-day stage lock & overnight settlement on day advance
  const wtt = nextStat.吴恬恬;
  const prevWtt = prevStat?.吴恬恬;
  const sysForDay = nextStat.系统;
  const prevSysForDay = prevStat?.系统;
  const prevDayVal = Number(prevSysForDay?.天数);
  const nextDayVal = Number(sysForDay?.天数);
  const daysElapsed =
    Number.isFinite(prevDayVal) && Number.isFinite(nextDayVal) && nextDayVal > prevDayVal
      ? Math.floor(nextDayVal - prevDayVal)
      : 0;

  if (wtt && typeof wtt === 'object') {
    if (wtt.已入园 !== true) {
      wtt.已入园 = false;
      wtt.在场 = false;
      const lockedVal = Number.isFinite(Number(prevWtt?.养分值))
        ? Math.max(0, Math.min(200, Math.round(Number(prevWtt.养分值))))
        : Number.isFinite(Number(wtt.养分值))
          ? Math.max(0, Math.min(200, Math.round(Number(wtt.养分值))))
          : 20;
      wtt.养分值 = lockedVal;
      wtt.已结算阶段 = asNutritionStage(prevWtt?.已结算阶段 ?? wtt.已结算阶段, lockedVal);
    } else {
      const prevNut = Number(prevWtt?.养分值);
      const proposedNut = Number(wtt.养分值);
      let workingNut = Number.isFinite(proposedNut)
        ? Math.max(0, Math.min(200, Math.round(proposedNut)))
        : Number.isFinite(prevNut)
          ? Math.max(0, Math.min(200, Math.round(prevNut)))
          : 20;
      const isPrivilegedShopNutrition =
        typeof ctx.lastUserMessage === 'string' && ctx.lastUserMessage.includes('【特供养分特权】');
      if (Number.isFinite(prevNut) && Number.isFinite(proposedNut)) {
        if (isPrivilegedShopNutrition) {
          // Weekly-limited diet capsule (-50) or high-calorie dessert (+50) bypasses the normal [-25, +30] cap.
          workingNut = Math.max(0, Math.min(200, Math.round(Math.max(prevNut - 75, Math.min(prevNut + 80, proposedNut)))));
        } else {
          workingNut = clampNutritionChange(prevNut, proposedNut);
        }
      }

      // Preserve settled stage during the same day; only update settled stage when day advances.
      const prevJoined = prevWtt?.已入园 === true;
      const baseSettledStage = prevJoined
        ? asNutritionStage(prevWtt?.已结算阶段, prevNut)
        : asNutritionStage(wtt.已结算阶段, workingNut);

      const isStomachRelapseEvent =
        typeof ctx.lastUserMessage === 'string' && ctx.lastUserMessage.includes('【胃病发作消耗】');

      if (daysElapsed > 0) {
        if (isStomachRelapseEvent) {
          // True stomach relapse event: skip +5/day healthy recovery across the 5-day sick span
          // so the nutrition drop immediately reflects her visibly slimmer stage.
          wtt.养分值 = workingNut;
          wtt.已结算阶段 = nutritionStageOf(workingNut);
        } else {
          const settled = settleWutiantianNutrition(workingNut, baseSettledStage, daysElapsed);
          wtt.养分值 = settled.nutrition;
          wtt.已结算阶段 = settled.settledStage;
        }
      } else {
        wtt.养分值 = workingNut;
        wtt.已结算阶段 = baseSettledStage;
      }
    }
    if (typeof wtt.情绪 === 'string') {
      wtt.情绪 = normalizeWutiantianEmotion(wtt.情绪);
    }
    if (typeof wtt.位置 === 'string') {
      wtt.位置 = normalizeMapLocation(wtt.位置);
    }
  }

  // 2. Roster obedience/trust clamps & stage derivation
  const roster = nextStat.名册 as Record<string, Record<string, any>> | undefined;
  const prevRoster = (prevStat?.名册 as Record<string, Record<string, any>> | undefined) ?? {};
  if (roster && typeof roster === 'object') {
    for (const member of Object.values(roster)) {
      if (!member || typeof member !== 'object') continue;
      if (Number.isFinite(Number(member.服从度))) {
        member.服从度 = Math.max(0, Math.min(100, Math.round(Number(member.服从度))));
        member.$驯服阶段 = obedienceStageOf(Number(member.服从度));
      }
      if (Number.isFinite(Number(member.好感度))) {
        member.好感度 = Math.max(0, Math.min(100, Math.round(Number(member.好感度))));
        member.$信任阶段 = trustStageOf(Number(member.好感度));
      }
      if (typeof member.位置 === 'string') {
        member.位置 = normalizeMapLocation(member.位置);
      }
    }
  }

  // 3. Extract transient outpost updates and clear from stat_data (0 token when idle)
  const rawOutpost = nextStat.外勤变更 as Record<string, Record<string, any>> | undefined;
  if (rawOutpost && typeof rawOutpost === 'object') {
    for (const [rawName, patch] of Object.entries(rawOutpost)) {
      const name = rawName.trim();
      if (!name || !patch || typeof patch !== 'object') continue;
      const entry: OutpostDelta = {};
      if (patch.好感度 !== undefined && Number.isFinite(Number(patch.好感度))) {
        entry.好感度 = Math.max(0, Math.min(100, Math.round(Number(patch.好感度))));
      }
      if (patch.服从度 !== undefined && Number.isFinite(Number(patch.服从度))) {
        entry.服从度 = Math.max(0, Math.min(100, Math.round(Number(patch.服从度))));
      }
      if (typeof patch.简介 === 'string' && patch.简介.trim()) {
        entry.简介 = patch.简介.trim();
      }
      if (entry.好感度 !== undefined || entry.服从度 !== undefined || entry.简介 !== undefined) {
        outpostChanges[name] = entry;
      }
    }
  }
  if ('外勤变更' in nextStat) {
    delete nextStat.外勤变更;
  }

  // 4. System fields normalization & 3-turn idle battle auto-shutoff fuse
  const sys = nextStat.系统;
  const prevSys = prevStat?.系统;
  if (!sys || typeof sys !== 'object') return { outpostChanges };

  if (typeof sys.玩家位置 === 'string') {
    sys.玩家位置 = normalizeMapLocation(sys.玩家位置);
  }
  const nextSlot = asTimeSlot(sys.时段);
  sys.时段 = nextSlot;
  const prevSlot = asTimeSlot(prevSys?.时段);

  const prevBattle = prevSys?.战斗中 === true;
  const nextBattle = sys.战斗中 === true;
  if (!nextBattle) {
    sys._战斗静止计数 = 0;
  } else {
    const freshlyStarted = !prevBattle && nextBattle;
    if (freshlyStarted || hasCombatSignal(ctx.lastAiMessage, ctx.lastUserMessage)) {
      sys._战斗静止计数 = 0;
    } else {
      const prevIdle = Number.isFinite(Number(prevSys?._战斗静止计数)) ? Number(prevSys._战斗静止计数) : 0;
      const nextIdle = prevIdle + 1;
      if (nextIdle >= BATTLE_IDLE_SHUTOFF_TURNS) {
        sys.战斗中 = false;
        sys._战斗静止计数 = 0;
      } else {
        sys._战斗静止计数 = nextIdle;
      }
    }
  }

  // 5. Automatic location scheduler on day advance or entering 中午 / 黄昏
  const prevDay = Number(prevSys?.天数);
  const nextDay = Number(sys.天数);
  const dayAdvanced = Number.isFinite(prevDay) && Number.isFinite(nextDay) && nextDay > prevDay;
  const enteredShiftSlot = prevSlot !== nextSlot && (nextSlot === '中午' || nextSlot === '黄昏');
  const isInBattle = sys.战斗中 === true;

  if (!isInBattle && (dayAdvanced || enteredShiftSlot)) {
    const playerLoc = typeof sys.玩家位置 === 'string' ? sys.玩家位置 : '';

    // Lvqingqing auto-schedule (respect explicit AI move, active 调教室 scene, or same-location active companionship)
    if (heroine && typeof heroine === 'object') {
      const prevLqqLoc = typeof prevHeroine?.位置 === 'string' ? normalizeMapLocation(prevHeroine.位置) : undefined;
      const currLqqLoc = typeof heroine.位置 === 'string' ? normalizeMapLocation(heroine.位置) : '训练场/斗兽场';
      const aiMovedHeroine = prevLqqLoc !== undefined && prevLqqLoc !== currLqqLoc;
      const activelyWithPlayer = !dayAdvanced && heroine.在场 === true && currLqqLoc === playerLoc;
      const accompanyingInCity = !dayAdvanced && isCityLocation(currLqqLoc) && currLqqLoc === playerLoc;
      const inTrainingRoom = !dayAdvanced && currLqqLoc === '调教室';

      if (!aiMovedHeroine && !activelyWithPlayer && !accompanyingInCity && !inTrainingRoom) {
        const stage =
          typeof heroine.$阶段 === 'string'
            ? heroine.$阶段
            : stageOf(Number(heroine.塑形度) || 0, heroine.爱恋确认 === true);
        heroine.位置 = pickLvqingqingLocation(stage, nextSlot, rng);
      }
    }

    // Wu Tiantian auto-schedule (only after she has joined the park; never auto-enters 调教室 or 训练场/斗兽场)
    if (wtt && typeof wtt === 'object' && wtt.已入园 === true) {
      const prevWttLoc = typeof prevWtt?.位置 === 'string' ? normalizeMapLocation(prevWtt.位置) : undefined;
      const currWttLoc = typeof wtt.位置 === 'string' ? normalizeMapLocation(wtt.位置) : '医疗室';
      const aiMovedWtt = prevWttLoc !== undefined && prevWttLoc !== currWttLoc;
      const activelyWithPlayer = !dayAdvanced && wtt.在场 === true && currWttLoc === playerLoc;
      const accompanyingInCity = !dayAdvanced && isCityLocation(currWttLoc) && currWttLoc === playerLoc;
      const inTrainingRoom = !dayAdvanced && currWttLoc === '调教室';

      if (!aiMovedWtt && !activelyWithPlayer && !accompanyingInCity && !inTrainingRoom) {
        wtt.位置 = pickWutiantianLocation(nextSlot, rng);
      }
    }

    // Roster NPC auto-schedule (never auto-leaves 调教室; never enters 老板办公室/老板卧室; never abandons active city outing)
    if (roster && typeof roster === 'object') {
      for (const [name, member] of Object.entries(roster)) {
        if (!member || typeof member !== 'object') continue;
        const currLoc = typeof member.位置 === 'string' ? normalizeMapLocation(member.位置) : '调教室';
        if (currLoc === '调教室') continue;
        if (!dayAdvanced && isCityLocation(currLoc) && currLoc === playerLoc) continue;

        const prevMember = prevRoster[name];
        const prevLoc = typeof prevMember?.位置 === 'string' ? normalizeMapLocation(prevMember.位置) : undefined;
        const aiMovedNpc = prevLoc === undefined || prevLoc !== currLoc;
        const activelyWithPlayer = !dayAdvanced && currLoc === playerLoc;

        if (!aiMovedNpc && !activelyWithPlayer) {
          member.位置 = pickNpcLocation(nextSlot, rng);
        }
      }
    }
  }

  return { outpostChanges };
}
