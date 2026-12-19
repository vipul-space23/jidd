import assert from 'node:assert/strict';
import test from 'node:test';

import {
  calculateBmr,
  calculateLeanMassKg,
  calculateTargets,
} from './calculator';

test('calculateLeanMassKg computes lean mass from body fat %', () => {
  assert.equal(calculateLeanMassKg(80, 20, 'male'), 64);
  assert.equal(calculateLeanMassKg(60, 25, 'female'), 45);
});

test('calculateBmr uses Katch-McArdle when body fat % is provided', () => {
  const res = calculateBmr({
    gender: 'male',
    age: 26,
    heightCm: 175,
    weightKg: 80,
    bodyFatPercent: 20,
  });
  // 370 + 21.6 * 64 = 1752.4 -> 1752
  assert.equal(res.formulaUsed, 'katch_mcardle');
  assert.equal(res.bmr, 1752);
});

test('calculateBmr falls back to Mifflin-St Jeor when body fat is skipped', () => {
  const male = calculateBmr({
    gender: 'male',
    age: 25,
    heightCm: 175,
    weightKg: 75,
    bodyFatPercent: null,
  });
  // 10*75 + 6.25*175 - 5*25 + 5 = 750 + 1093.75 - 125 + 5 = 1723.75 -> 1724
  assert.equal(male.formulaUsed, 'mifflin_st_jeor');
  assert.equal(male.bmr, 1724);

  const female = calculateBmr({
    gender: 'female',
    age: 25,
    heightCm: 162,
    weightKg: 58,
    bodyFatPercent: null,
  });
  // 10*58 + 6.25*162 - 5*25 - 161 = 580 + 1012.5 - 125 - 161 = 1306.5 -> 1307
  assert.equal(female.formulaUsed, 'mifflin_st_jeor');
  assert.equal(female.bmr, 1307);
});

test('calculateTargets applies goal multipliers and macros', () => {
  const targets = calculateTargets({
    gender: 'male',
    age: 26,
    heightCm: 175,
    weightKg: 80,
    goal: 'muscle_gain',
    activityLevel: 'moderate', // 1.55
    bodyFatPercent: 20,
  });

  // BMR 1752 * 1.55 = 2715.6 -> 2716
  assert.equal(targets.tdee, 2716);
  // 2716 * 1.10 = 2987.6 -> 2988
  assert.equal(targets.targetCalories, 2988);
  assert.equal(targets.safetyFloorApplied, false);
  // Protein: 64 * 2 = 128g
  assert.equal(targets.proteinG, 128);
  // Fat: 2988 * 0.25 / 9 = 83g
  assert.equal(targets.fatG, 83);
  // Carbs: (2988 - 128*4 - 83*9) / 4 = (2988 - 512 - 747) / 4 = 432.25 -> 432g
  assert.equal(targets.carbsG, 432);
});

test('calculateTargets enforces 1500 kcal floor for men and 1200 kcal for women', () => {
  const man = calculateTargets({
    gender: 'male',
    age: 35,
    heightCm: 165,
    weightKg: 55,
    goal: 'fat_loss',
    activityLevel: 'sedentary', // 1.2
    bodyFatPercent: 25,
  });
  assert.equal(man.safetyFloorApplied, true);
  assert.equal(man.targetCalories, 1500);

  const woman = calculateTargets({
    gender: 'female',
    age: 35,
    heightCm: 155,
    weightKg: 46,
    goal: 'fat_loss',
    activityLevel: 'sedentary', // 1.2
    bodyFatPercent: 30,
  });
  assert.equal(woman.safetyFloorApplied, true);
  assert.equal(woman.targetCalories, 1200);
});
