/* حاسبة السعرات — منطق الحساب فقط (بدون DOM) */
(function (root) {
  'use strict';

  var ACTIVITY_FACTORS = {
    sedentary: 1.2,
    light: 1.375,
    moderate: 1.55,
    active: 1.725,
    veryActive: 1.9
  };

  // معاملات التوزيع: 25% بروتين، 30% دهون، 45% كربوهيدرات
  var SPLIT = { protein: 0.25, fat: 0.3, carbs: 0.45 };
  var KCAL_PER_GRAM = { protein: 4, fat: 9, carbs: 4 };

  var FLOOR = { male: 1500, female: 1200 };

  function roundTo(value, step) {
    return Math.round(value / step) * step;
  }

  function bmiCategory(bmi) {
    if (bmi < 18.5) return { key: 'under', label: 'نقص في الوزن' };
    if (bmi < 25) return { key: 'normal', label: 'وزن طبيعي' };
    if (bmi < 30) return { key: 'over', label: 'زيادة في الوزن' };
    return { key: 'obese', label: 'سمنة' };
  }

  function compute(input) {
    var sex = input.sex === 'female' ? 'female' : 'male';
    var age = Number(input.age);
    var heightCm = Number(input.heightCm);
    var weightKg = Number(input.weightKg);
    var activity = ACTIVITY_FACTORS[input.activity] ? input.activity : 'moderate';
    var goal = input.goal === 'lose' || input.goal === 'gain' ? input.goal : 'maintain';

    // Mifflin-St Jeor
    var bmrRaw = 10 * weightKg + 6.25 * heightCm - 5 * age + (sex === 'male' ? 5 : -161);
    var tdeeRaw = bmrRaw * ACTIVITY_FACTORS[activity];

    var floor = FLOOR[sex];
    var targetRaw = tdeeRaw;
    if (goal === 'lose') targetRaw = tdeeRaw - 500;
    if (goal === 'gain') targetRaw = tdeeRaw + 300;

    var floored = false;
    if (targetRaw < floor) {
      targetRaw = floor;
      floored = true;
    }

    var targetKcal = roundTo(targetRaw, 10);
    var proteinG = roundTo((targetKcal * SPLIT.protein) / KCAL_PER_GRAM.protein, 5);
    var fatG = roundTo((targetKcal * SPLIT.fat) / KCAL_PER_GRAM.fat, 5);
    var carbsG = roundTo((targetKcal * SPLIT.carbs) / KCAL_PER_GRAM.carbs, 5);

    var heightM = heightCm / 100;
    var bmiRaw = weightKg / (heightM * heightM);

    return {
      sex: sex,
      activity: activity,
      activityFactor: ACTIVITY_FACTORS[activity],
      goal: goal,
      bmr: roundTo(bmrRaw, 10),
      tdee: roundTo(tdeeRaw, 10),
      targetKcal: targetKcal,
      floored: floored,
      floor: floor,
      floorAboveMaintenance: floored && floor >= roundTo(tdeeRaw, 10),
      proteinG: proteinG,
      fatG: fatG,
      carbsG: carbsG,
      bmi: Math.round(bmiRaw * 10) / 10,
      bmiCategory: bmiCategory(bmiRaw),
      healthyLow: Math.round(18.5 * heightM * heightM * 10) / 10,
      healthyHigh: Math.round(24.9 * heightM * heightM * 10) / 10
    };
  }

  var api = { compute: compute, ACTIVITY_FACTORS: ACTIVITY_FACTORS, SPLIT: SPLIT, bmiCategory: bmiCategory };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.CalorieCalc = api;
  }
})(typeof window !== 'undefined' ? window : this);
