/* حاسبة السعرات — ربط الصفحة بالحساب */
(function () {
  'use strict';

  var form = document.getElementById('calc-form');
  if (!form) return;

  var results = document.getElementById('results');
  var out = {
    target: document.getElementById('r-target'),
    targetNote: document.getElementById('r-target-note'),
    goalChip: document.getElementById('r-goal-chip'),
    floorNote: document.getElementById('r-floor-note'),
    bmr: document.getElementById('r-bmr'),
    bmrNote: document.getElementById('r-bmr-note'),
    tdee: document.getElementById('r-tdee'),
    tdeeNote: document.getElementById('r-tdee-note'),
    healthy: document.getElementById('r-healthy'),
    healthyNote: document.getElementById('r-healthy-note'),
    bmi: document.getElementById('r-bmi'),
    bmiCat: document.getElementById('r-bmi-cat'),
    bmiNote: document.getElementById('r-bmi-note'),
    marker: document.getElementById('r-bmi-marker'),
    protein: document.getElementById('r-protein'),
    fat: document.getElementById('r-fat'),
    carbs: document.getElementById('r-carbs'),
    adultNotice: document.getElementById('adult-notice'),
    numbers: document.getElementById('result-numbers')
  };

  var GOAL_LABEL = { maintain: 'أحافظ على وزني', lose: 'عايز أخس', gain: 'عايز أزود وزني' };
  var ACTIVITY_LABEL = {
    sedentary: 'ساكن (شغل مكتبي ومفيش رياضة)',
    light: 'حركة خفيفة (رياضة 1–3 أيام في الأسبوع)',
    moderate: 'حركة متوسطة (رياضة 3–5 أيام في الأسبوع)',
    active: 'نشيط (رياضة 6–7 أيام في الأسبوع)',
    veryActive: 'نشيط جدًا (شغل بدني أو تدريب يومي)'
  };

  var fmt = new Intl.NumberFormat('en-US');
  function n(value) { return fmt.format(value); }
  function one(value) { return value.toFixed(1); }

  function fieldError(id, message) {
    var input = document.getElementById(id);
    var box = document.getElementById(id + '-error');
    if (input) input.setAttribute('aria-invalid', message ? 'true' : 'false');
    if (box) {
      box.textContent = message || '';
      box.hidden = !message;
    }
  }

  function readNumber(id) {
    var el = document.getElementById(id);
    return el ? parseFloat(String(el.value).replace(/[^\d.]/g, '')) : NaN;
  }

  function validate() {
    var ok = true;
    var age = readNumber('age');
    var height = readNumber('height');
    var weight = readNumber('weight');

    if (!isFinite(age) || age < 10 || age > 100) {
      fieldError('age', 'اكتب سن بين 10 و100 سنة.');
      ok = false;
    } else {
      fieldError('age', '');
    }

    if (!isFinite(height) || height < 120 || height > 220) {
      fieldError('height', 'اكتب طول بين 120 و220 سم.');
      ok = false;
    } else {
      fieldError('height', '');
    }

    if (!isFinite(weight) || weight < 30 || weight > 250) {
      fieldError('weight', 'اكتب وزن بين 30 و250 كجم.');
      ok = false;
    } else {
      fieldError('weight', '');
    }

    return ok;
  }

  function readForm() {
    var data = new FormData(form);
    return {
      sex: data.get('sex') === 'female' ? 'female' : 'male',
      age: readNumber('age'),
      heightCm: readNumber('height'),
      weightKg: readNumber('weight'),
      activity: data.get('activity') || 'moderate',
      goal: data.get('goal') || 'maintain'
    };
  }

  function targetNote(result) {
    if (result.goal === 'lose') {
      if (result.floored) {
        return 'احتياجك ناقص 500 سعرة كان هيوصل لأقل من الحد الآمن، فثبّتنا الرقم على ' + n(result.floor) + ' سعرة في اليوم.';
      }
      return 'قللنا 500 سعرة من احتياجك مع الحركة (' + n(result.tdee) + ' سعرة)، عشان تخس ببطء وأمان بدل الحرمان.';
    }
    if (result.goal === 'gain') {
      return 'زودنا 300 سعرة على احتياجك مع الحركة (' + n(result.tdee) + ' سعرة)، زيادة تدريجية بدون دهون زايدة.';
    }
    if (result.floored) {
      return 'احتياجك المحسوب أقل من الحد الآمن، فثبّتنا الرقم على ' + n(result.floor) + ' سعرة.';
    }
    return 'ده نفس احتياجك مع الحركة (' + n(result.tdee) + ' سعرة)، مفيش زيادة ولا نقص.';
  }

  function floorNote(result) {
    if (!result.floored) {
      out.floorNote.hidden = true;
      out.floorNote.textContent = '';
      return;
    }
    out.floorNote.hidden = false;
    out.floorNote.textContent = 'مش بننزل تحت ' + n(result.floor) + ' سعرة في اليوم (' +
      (result.sex === 'male' ? 'للرجال' : 'للستات') +
      ')، لأن الأقل من كده صعب يغطي احتياجك من الفيتامينات والمعادن وبيفقدك عضل.';
  }

  function render(result) {
    out.target.textContent = n(result.targetKcal);
    out.targetNote.textContent = targetNote(result);
    out.goalChip.textContent = GOAL_LABEL[result.goal];
    floorNote(result);

    out.bmr.textContent = n(result.bmr);
    out.bmrNote.textContent = 'اللي جسمك بيحرقه وهو ساكن: النفس والدورة الدموية ووظايف الأعضاء.';

    out.tdee.textContent = n(result.tdee);
    out.tdeeNote.textContent = 'احتياجك في الراحة مضروب في ' + result.activityFactor + '، والمستوى اللي اخترته: ' +
      ACTIVITY_LABEL[result.activity] + '.';

    out.healthy.textContent = 'من ' + one(result.healthyLow) + ' لـ ' + one(result.healthyHigh) + ' كجم';
    out.healthyNote.textContent = 'المدى اللي بيخلي مؤشر كتلتك بين 18.5 و24.9 على طولك. المدى ده تقدير مبني على BMI، ' +
      'ومش بيحسب العضل أو شكل الجسم، وقياس الوسط بيفرق كمان.';

    out.bmi.textContent = one(result.bmi);
    out.bmiCat.textContent = result.bmiCategory.label;
    out.bmiNote.textContent = 'الوزن ÷ مربع الطول بالمتر. مؤشر تقديري، ومش دقيق مع العضل الكبير.';

    var pct = ((result.bmi - 15) / (40 - 15)) * 100;
    pct = Math.max(0, Math.min(100, pct));
    out.marker.style.insetInlineStart = pct + '%';
    out.marker.setAttribute('data-cat', result.bmiCategory.key);

    out.protein.textContent = n(result.proteinG) + ' جم';
    out.fat.textContent = n(result.fatG) + ' جم';
    out.carbs.textContent = n(result.carbsG) + ' جم';
  }

  var hasResult = false;

  function showAdultNotice() {
    out.adultNotice.hidden = false;
    out.numbers.hidden = true;
  }

  function showNumbers() {
    out.adultNotice.hidden = true;
    out.numbers.hidden = false;
  }

  function update(options) {
    if (!validate()) return;
    var input = readForm();
    results.hidden = false;

    if (input.age < 18) {
      showAdultNotice();
    } else {
      showNumbers();
      render(window.CalorieCalc.compute(input));
    }

    if (!hasResult) {
      hasResult = true;
      var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      results.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    }
    if (options && options.focusResults) {
      results.focus({ preventScroll: true });
    }
  }

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    update({ focusResults: true });
  });

  form.addEventListener('input', function () {
    if (hasResult) update();
  });

  form.addEventListener('change', function () {
    if (hasResult) update();
  });
})();
