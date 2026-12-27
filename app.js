/* واجهة الحاسبة — ربط العناصر بمنطق calc.js */
(function () {
  'use strict';

  var form = document.getElementById('calc-form');
  if (!form) return;

  var el = {
    weight: document.getElementById('weight'),
    height: document.getElementById('height'),
    wVal: document.getElementById('w-val'),
    hVal: document.getElementById('h-val'),
    ageVal: document.getElementById('age-val'),
    result: document.getElementById('result'),
    bmi: document.getElementById('r-bmi'),
    chip: document.getElementById('bmi-chip'),
    pin: document.getElementById('bmi-pin'),
    lose: document.getElementById('r-lose'),
    keep: document.getElementById('r-keep'),
    range: document.getElementById('r-range'),
    protein: document.getElementById('r-protein'),
    fat: document.getElementById('r-fat'),
    carbs: document.getElementById('r-carbs'),
    note: document.getElementById('r-note'),
    eyebrow: document.getElementById('r-eyebrow')
  };

  var age = 28;
  var touched = false;
  var nf = new Intl.NumberFormat('en-US');
  var nf1 = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 });

  function paint(elRange) {
    var min = Number(elRange.min), max = Number(elRange.max), v = Number(elRange.value);
    var pct = ((v - min) / (max - min)) * 100;
    elRange.style.setProperty('--p', pct.toFixed(2) + '%');
  }

  function syncLabels() {
    el.wVal.textContent = nf1.format(Number(el.weight.value));
    el.hVal.textContent = nf.format(Number(el.height.value));
    el.ageVal.textContent = nf.format(age);
    paint(el.weight);
    paint(el.height);
  }

  function currentInput() {
    var sex = form.querySelector('input[name="sex"]:checked').value;
    var activity = form.querySelector('input[name="activity"]:checked').value;
    return {
      sex: sex,
      age: age,
      heightCm: Number(el.height.value),
      weightKg: Number(el.weight.value),
      activity: activity,
      goal: 'maintain'
    };
  }

  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function setNum(node, target, fmt) {
    if (!node) return;
    var prev = parseFloat(String(node.textContent).replace(/[^0-9.]/g, ''));
    if (reduce || !isFinite(prev) || Math.abs(prev - target) < 0.05 || !window.requestAnimationFrame) {
      node.textContent = fmt.format(target); return;
    }
    if (node.__raf) cancelAnimationFrame(node.__raf);
    var t0 = performance.now(), dur = 300;
    function step(t) {
      var k = Math.min(1, (t - t0) / dur);
      var e = 1 - Math.pow(1 - k, 3);
      node.textContent = fmt.format(prev + (target - prev) * e);
      if (k < 1) node.__raf = requestAnimationFrame(step);
    }
    node.__raf = requestAnimationFrame(step);
  }

  function render() {
    if (el.eyebrow) el.eyebrow.textContent = touched ? 'نتيجتك دلوقتي' : 'مثال توضيحي';
    var input = currentInput();
    var keep = window.CalorieCalc.compute(input);
    var lose = window.CalorieCalc.compute(Object.assign({}, input, { goal: 'lose' }));

    setNum(el.bmi, keep.bmi, nf1);
    el.chip.textContent = keep.bmiCategory.label;
    el.chip.className = 'chip chip-' + keep.bmiCategory.key;

    var pct = ((keep.bmi - 15) / (40 - 15)) * 100;
    pct = Math.max(2, Math.min(98, pct));
    el.pin.style.setProperty('--x', pct.toFixed(1) + '%');

    setNum(el.lose, lose.targetKcal, nf);
    setNum(el.keep, keep.tdee, nf);
    el.range.textContent = 'من ' + nf1.format(keep.healthyLow) + ' لـ ' + nf1.format(keep.healthyHigh) + ' كجم';

    var base = keep.bmi >= 25 ? lose : keep;
    setNum(el.protein, base.proteinG, nf);
    setNum(el.fat, base.fatG, nf);
    setNum(el.carbs, base.carbsG, nf);

    var note = 'الأرقام تقديرية للبالغين الأصحاء.';
    if (lose.floored) {
      note = 'حطينا حد أدنى آمن للسعرات (' + nf.format(lose.floor) + ' سعر) عشان الجسم يشتغل صح.';
    }
    el.note.textContent = note;

    el.result.hidden = false;
  }

  el.weight.addEventListener('input', function () { touched = true; syncLabels(); render(); });
  el.height.addEventListener('input', function () { touched = true; syncLabels(); render(); });

  form.querySelectorAll('.step-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      touched = true;
      age = Math.min(90, Math.max(18, age + Number(btn.dataset.step)));
      syncLabels();
      render();
    });
  });

  form.addEventListener('change', function (e) {
    if (e.target && (e.target.name === 'sex' || e.target.name === 'activity')) { touched = true; render(); }
  });
  form.addEventListener('submit', function (e) { e.preventDefault(); });

  syncLabels();
  render();
})();
