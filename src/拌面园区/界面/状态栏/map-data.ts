import type { CompanyLocation, MapLocation } from '../../schema';
import { PARK_ROOM_ART } from './park-map-art';

export type RoomIconKey = 'office' | 'bedroom' | 'dorm' | 'desk' | 'dining' | 'medical' | 'arena' | 'training';

export interface CompanyRoomSpec {
  id: CompanyLocation;
  floor: '3F' | '2F' | '1F' | 'B1';
  shortTitle: string;
  description: string;
  icon: RoomIconKey;
  /** Optional 2D room illustration URL; leave empty to use the CSS blueprint style. */
  imageUrl?: string;
}

export interface FloorBandSpec {
  code: '3F' | '2F' | '1F' | 'B1';
  label: string;
  columns: 1 | 2 | 3 | 'b1-split';
  rooms: readonly CompanyRoomSpec[];
}

export interface MapOccupant {
  id: string;
  name: string;
  kind: 'player' | 'heroine' | 'npc';
  location: MapLocation;
  color?: string;
}

export interface HeroineMapEntry {
  id: '吕青青' | '吴恬恬';
  name: string;
  location: MapLocation;
  colorHex: string;
  stageLabel: string;
}

export const COMPANY_FLOORS: readonly FloorBandSpec[] = [
  {
    code: '3F',
    label: '顶层专属',
    columns: 1,
    rooms: [
      {
        id: '老板办公室',
        floor: '3F',
        shortTitle: '老板办公室',
        description: '顶层专属办公与机密处理空间，安静私密。',
        icon: 'office',
        imageUrl: PARK_ROOM_ART['老板办公室'],
      },
    ],
  },
  {
    code: '2F',
    label: '生活起居',
    columns: 2,
    rooms: [
      {
        id: '老板卧室',
        floor: '2F',
        shortTitle: '老板卧室',
        description: '宽敞私人居所，配柔软大床与独立浴室。',
        icon: 'bedroom',
        imageUrl: PARK_ROOM_ART['老板卧室'],
      },
      {
        id: '异种娘宿舍',
        floor: '2F',
        shortTitle: '异种娘宿舍',
        description: '为已收服的异种娘准备的温馨独立小房间。',
        icon: 'dorm',
        imageUrl: PARK_ROOM_ART['异种娘宿舍'],
      },
    ],
  },
  {
    code: '1F',
    label: '日常公共',
    columns: 3,
    rooms: [
      {
        id: '办公区',
        floor: '1F',
        shortTitle: '办公区',
        description: '日常接待与乌托邦全息网购终端所在区，下单后极速物流当场秒达，常有异种娘围观拆箱。',
        icon: 'desk',
        imageUrl: PARK_ROOM_ART['办公区'],
      },
      {
        id: '餐厅',
        floor: '1F',
        shortTitle: '餐厅',
        description: '明亮用餐区，饭点时常飘着现代美食的香气。',
        icon: 'dining',
        imageUrl: PARK_ROOM_ART['餐厅'],
      },
      {
        id: '医疗室',
        floor: '1F',
        shortTitle: '医疗室',
        description: '尖端纳米修复与外科治疗室，略带消毒水味。',
        icon: 'medical',
        imageUrl: PARK_ROOM_ART['医疗室'],
      },
    ],
  },
  {
    code: 'B1',
    label: '地下防爆',
    columns: 'b1-split',
    rooms: [
      {
        id: '训练场/斗兽场',
        floor: 'B1',
        shortTitle: '训练场 / 斗兽场',
        description: '地下防爆对练场与专属观战台，用于新人训诫与切磋。',
        icon: 'arena',
        imageUrl: PARK_ROOM_ART['训练场/斗兽场'],
      },
      {
        id: '调教室',
        floor: 'B1',
        shortTitle: '调教室',
        description: '地下隔音私密房间，备有各类情色调教与束缚道具，战后新异种娘先送入此处调教。',
        icon: 'training',
        imageUrl: PARK_ROOM_ART['调教室'],
      },
    ],
  },
] as const;

export const COMPANY_ROOM_MAP: Record<CompanyLocation, CompanyRoomSpec> = COMPANY_FLOORS.flatMap(
  floor => floor.rooms,
).reduce(
  (acc, room) => {
    acc[room.id] = room;
    return acc;
  },
  {} as Record<CompanyLocation, CompanyRoomSpec>,
);
