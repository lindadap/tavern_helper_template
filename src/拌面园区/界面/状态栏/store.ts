import { defineMvuDataStore } from '@util/mvu';
import { Schema } from '../../schema';

export function useDataStore() {
  return defineMvuDataStore(Schema, { type: 'message', message_id: getCurrentMessageId() })();
}

export function resolvePreviewData(): Schema {
  const raw = location.hash.slice(1);
  if (!raw) return Schema.parse({});
  if (raw === 'demo=all3') {
    return Schema.parse({
      系统: {
        天数: 14,
        时段: '黄昏',
        玩家位置: '办公区',
        战斗中: false,
      },
      吕青青: {
        塑形度: 215,
        爱恋确认: false,
        情绪: '开心',
        在场: true,
        位置: '办公区',
        心声: '今天带大家去喵星逛一圈,青青一定护好主人!',
      },
      吴恬恬: {
        已入园: true,
        养分值: 118,
        已结算阶段: '匀称',
        情绪: '开心',
        在场: true,
        位置: '办公区',
        心声: '恬恬吃饱喝足啦,待会儿让王子殿下摸摸耳朵嘛。',
      },
      谭丧丧: {
        已入园: true,
        融化度: 245,
        爱恋确认: true,
        情绪: '傲娇',
        在场: true,
        位置: '办公区',
        心声: '哼，昨天没捂热糖壳又硬了……快摸摸耳朵给颗草莓糖嘛！',
      },
    });
  }
  const value = JSON.parse(decodeURIComponent(raw));
  return Schema.parse(value.stat_data ?? value);
}
