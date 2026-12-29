import {
  BACK_SQUAT,
  BARBELL_ROW,
  BENCH_PRESS,
  BULGARIAN_SPLIT_SQUAT,
  CABLE_CRUNCH,
  CALF_RAISE,
  CHIN_UP,
  DEADLIFT,
  DIPS,
  DUMBBELL_BENCH_PRESS,
  DUMBBELL_CURL,
  DUMBBELL_SHOULDER_PRESS,
  EZ_BAR_CURL,
  FACE_PULL,
  FRONT_SQUAT,
  HIP_THRUST,
  INCLINE_BENCH_PRESS,
  LAT_PULLDOWN,
  LATERAL_RAISE,
  LEG_CURL,
  LEG_EXTENSION,
  LEG_PRESS,
  OVERHEAD_PRESS,
  PEC_DECK,
  PULL_UP,
  ROMANIAN_DEADLIFT,
  SEATED_CABLE_ROW,
  SKULL_CRUSHER,
  TRICEPS_PUSHDOWN,
} from '@/db/seed-data';
import type { NewExercise } from '@/db/schema';

// Premade splits. They are copied into the user's own tables when picked (see
// src/repo/splits.ts), so editing the copy never changes these.

export type TemplateExercise = { exerciseId: string; name: string; targetSets: number };
export type TemplateDay = { name: string; exercises: TemplateExercise[] };
export type SplitTemplate = { key: string; name: string; description: string; days: TemplateDay[] };

const day = (name: string, ...exercises: [NewExercise, number][]): TemplateDay => ({
  name,
  exercises: exercises.map(([e, targetSets]) => ({ exerciseId: e.id, name: e.name, targetSets })),
});

export const SPLIT_TEMPLATES: readonly SplitTemplate[] = [
  {
    key: 'ppl',
    name: 'Push / Pull / Legs',
    description: '6 days: two versions of each, A and B.',
    days: [
      day('Push A', [BENCH_PRESS, 4], [DUMBBELL_SHOULDER_PRESS, 3], [PEC_DECK, 3], [LATERAL_RAISE, 3], [TRICEPS_PUSHDOWN, 3]),
      day('Pull A', [DEADLIFT, 3], [LAT_PULLDOWN, 3], [SEATED_CABLE_ROW, 3], [FACE_PULL, 3], [EZ_BAR_CURL, 3]),
      day('Legs A', [BACK_SQUAT, 4], [ROMANIAN_DEADLIFT, 3], [LEG_EXTENSION, 3], [LEG_CURL, 3], [CALF_RAISE, 4]),
      day('Push B', [OVERHEAD_PRESS, 4], [INCLINE_BENCH_PRESS, 3], [DIPS, 3], [LATERAL_RAISE, 3], [SKULL_CRUSHER, 3]),
      day('Pull B', [BARBELL_ROW, 4], [PULL_UP, 3], [SEATED_CABLE_ROW, 3], [FACE_PULL, 3], [DUMBBELL_CURL, 3]),
      day('Legs B', [FRONT_SQUAT, 3], [LEG_PRESS, 3], [HIP_THRUST, 3], [LEG_CURL, 3], [CALF_RAISE, 4], [CABLE_CRUNCH, 3]),
    ],
  },
  {
    key: 'upper-lower',
    name: 'Upper / Lower',
    description: '4 days: two upper-body and two lower-body.',
    days: [
      day('Upper A', [BENCH_PRESS, 4], [BARBELL_ROW, 4], [DUMBBELL_SHOULDER_PRESS, 3], [LAT_PULLDOWN, 3], [EZ_BAR_CURL, 3], [TRICEPS_PUSHDOWN, 3]),
      day('Lower A', [BACK_SQUAT, 4], [ROMANIAN_DEADLIFT, 3], [LEG_EXTENSION, 3], [LEG_CURL, 3], [CALF_RAISE, 4]),
      day('Upper B', [OVERHEAD_PRESS, 4], [PULL_UP, 3], [INCLINE_BENCH_PRESS, 3], [SEATED_CABLE_ROW, 3], [LATERAL_RAISE, 3], [DUMBBELL_CURL, 3]),
      day('Lower B', [DEADLIFT, 3], [LEG_PRESS, 3], [BULGARIAN_SPLIT_SQUAT, 3], [LEG_CURL, 3], [CABLE_CRUNCH, 3]),
    ],
  },
  {
    key: 'full-body',
    name: 'Full Body',
    description: '3 days: A, B and C.',
    days: [
      day('Full Body A', [BACK_SQUAT, 3], [BENCH_PRESS, 3], [BARBELL_ROW, 3], [LATERAL_RAISE, 3], [CABLE_CRUNCH, 3]),
      day('Full Body B', [DEADLIFT, 3], [OVERHEAD_PRESS, 3], [LAT_PULLDOWN, 3], [LEG_EXTENSION, 3], [DUMBBELL_CURL, 3]),
      day('Full Body C', [LEG_PRESS, 3], [DUMBBELL_BENCH_PRESS, 3], [CHIN_UP, 3], [HIP_THRUST, 3], [TRICEPS_PUSHDOWN, 3]),
    ],
  },
];
