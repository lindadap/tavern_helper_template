import {
  createInitialShopState,
  resolveOutfitImages,
  sanitizeShopState,
  SHOP_STATE_KEY,
  type ParkShopState,
  type ShopItemSpec,
} from '../../shop-catalog';
import type { NutritionStage, Schema } from '../../schema';

export function readShopState(source: 'tavern' | 'preview'): { exists: boolean; state: ParkShopState } {
  if (source !== 'tavern') {
    return { exists: false, state: createInitialShopState() };
  }
  try {
    if (typeof getVariables !== 'function') {
      return { exists: false, state: createInitialShopState() };
    }
    const vars = getVariables({ type: 'chat' }) as Record<string, unknown> | undefined;
    const raw = vars?.[SHOP_STATE_KEY];
    if (raw === undefined || raw === null) {
      return { exists: false, state: createInitialShopState() };
    }
    return { exists: true, state: sanitizeShopState(raw) };
  } catch {
    return { exists: false, state: createInitialShopState() };
  }
}

export async function writeShopState(
  source: 'tavern' | 'preview',
  state: ParkShopState,
): Promise<void> {
  if (source !== 'tavern') return;
  if (typeof updateVariablesWith !== 'function') return;
  try {
    await updateVariablesWith(
      vars => {
        vars[SHOP_STATE_KEY] = state;
        return vars;
      },
      { type: 'chat' },
    );
  } catch (error) {
    console.error('[拌面园区] 网购商店状态写入失败', error);
  }
}

function escapeAttr(value: string): string {
  return value.replace(/"/g, "'").replace(/[\r\n<>]+/g, ' ').trim();
}

export interface WttNutritionOrderEffect {
  delta: number;
  before: number;
  after: number;
  settledStage: NutritionStage;
}

/**
 * Builds a "prose visible, system masked" instant-delivery shopping prompt:
 * - Player's handwritten reason/dialogue stays outside `<ShopOrderEvent>` visible in chat.
 * - System delivery, immediate weekly ±50 nutrition privilege notice, and first-wear `<StoryCg>`
 *   tags for newly bought outfits stay inside `<ShopOrderEvent>` masked by display regex.
 * - Strictly ZERO `JSONPatch` wording (MVU Extra-Model safe).
 */
export function buildShopOrderPrompt(
  reasonInput: string,
  data: Schema,
  purchased: readonly ShopItemSpec[],
  totalCost: number,
  remainingCredits: number,
  wttNutritionApplied?: WttNutritionOrderEffect,
): string {
  const itemNames = purchased.map(it => it.name).join('、');
  const trimmedReason = reasonInput.trim();
  const visibleProse =
    trimmedReason ||
    `我在办公区的全息终端上下单买了${itemNames}，话音刚落，乌托邦极速物流就把包装精致的包裹当场递送到了面前。`;

  const dayText = `第${data.系统.天数}天`;
  const slotText = data.系统.时段;
  const locText = data.系统.玩家位置;

  const itemDetailLines = purchased.map(
    it =>
      `- 【${it.name}】（${it.category}｜${it.price}信用点${it.pairHint ? `｜${it.pairHint}` : ''}）：${it.summary}`,
  );

  const outfitCgLines: string[] = [];
  for (const it of purchased) {
    if (!it.outfit) continue;
    const pool = resolveOutfitImages(it, data.吴恬恬.已结算阶段, data.吴恬恬.养分值);
    const firstUrl = pool[0] || it.imageUrl;
    if (!firstUrl) continue;
    outfitCgLines.push(
      `- 【${it.name}】（${it.outfit.heroine}新穿搭：${it.outfit.aiAppearance}）｜ 必出插图标签：<StoryCg src="${firstUrl}" alt="${escapeAttr(it.name)}"/>`,
    );
  }

  const extraDirectives: string[] = [];
  if (wttNutritionApplied && wttNutritionApplied.delta !== 0) {
    const signStr = wttNutritionApplied.delta > 0 ? `+${wttNutritionApplied.delta}` : `${wttNutritionApplied.delta}`;
    extraDirectives.push(
      `【特供养分特权】吴恬恬的养分值已由系统无条件即时结算 ${signStr}（${wttNutritionApplied.before} → ${wttNutritionApplied.after}/200），当前生效体型阶段仍保持「${wttNutritionApplied.settledStage}」，将于次日跨天结算生效体型变化；本回合变量更新时请保持 /吴恬恬/养分值 为 ${wttNutritionApplied.after}，严禁重复增减！`,
    );
  }
  if (outfitCgLines.length > 0) {
    extraDirectives.push(
      '【新购服装首穿插图（本回合必出）】本次下单包含全新服装！请在本回合正文中生动描写对应女主拆箱换上新装现身展示的画面，并在紧跟换装亮相的段落后另起一行，原样输出下方对应 `<StoryCg .../>` 标签（禁止改动链接，禁止口头提及系统解锁字眼）：',
      ...outfitCgLines,
    );
  }

  const hiddenBlock = [
    `<ShopOrderEvent day="${escapeAttr(dayText)}" slot="${escapeAttr(slotText)}" total="${totalCost} 信用点" items="${escapeAttr(itemNames)}">`,
    `【乌托邦极速物流 · 当场秒达】（${dayText} · ${slotText}｜当前位置：${locText}｜本次消费 ${totalCost} 信用点，剩余 ${remainingCredits} 信用点）`,
    '{{user}}刚刚通过 1F 办公区的乌托邦全息网购终端下单采购了以下商品，2099 年发达的园区气动速递管道 / 静音微型物流无人机在数秒内便将实物精准送达面前（已同步收入园区仓库）：',
    ...itemDetailLines,
    ...(extraDirectives.length > 0 ? ['', ...extraDirectives] : []),
    '',
    '【演出指引】',
    '1. 紧承上方{{user}}的行动与话语，生动展现 2099 乌托邦不可思议的秒速物流递送与当场开箱质感（包装无菌恒温、科技感拉满）。',
    '2. 写出当前在场异种娘（如吕青青、吴恬恬或同室名册成员）看到这些新奇现代装备/机关/防护道具/美食或新衣服时的好奇、惊艳、眼馋或脸红反应；严禁在正文中念出“信用点数值、仓库系统”等界面词。',
    '3. 若购买了斗兽场机关或对应的己方防护道具，可自然埋下之后去 B1 斗兽场试手或替她提前穿戴防护的伏笔；若购买了个人装备（如次元储物手环、星际翻译耳钉等），可展现{{user}}当场佩戴调试、随时用于日常或跨星前往喵星探索的高科技质感；若购买了特供减肥药或高热量增肥甜点，请自然描写吴恬恬服下/吃下后的可爱反应（严禁报出精确体重数字）。',
    '</ShopOrderEvent>',
  ].join('\n');

  return `${visibleProse}\n\n${hiddenBlock}`;
}

export async function sendShopOrderPrompt(source: 'tavern' | 'preview', prompt: string): Promise<void> {
  if (source === 'preview') return;
  await createChatMessages([{ role: 'user', message: prompt, is_hidden: false }], {
    insert_before: 'end',
    refresh: 'affected',
  });
  await triggerSlash('/trigger');
}
