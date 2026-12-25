// 1) 筛选逻辑：按 data-tags 过滤卡片
(function () {
  const chips = document.querySelectorAll('.chip');
  const spots = document.querySelectorAll('.spot');
  const empty = document.getElementById('empty');

  function applyFilter(filter) {
    let visible = 0;

    spots.forEach(function (spot) {
      const tags = (spot.dataset.tags || '').split(/\s+/);
      const show = filter === 'all' || tags.includes(filter);

      spot.classList.toggle('is-hidden', !show);

      if (show) {
        visible++;
        // 重新触发入场动画
        spot.style.animation = 'none';
        void spot.offsetWidth;
        spot.style.animation = '';
      }
    });

    if (empty) empty.hidden = visible !== 0;
  }

  chips.forEach(function (chip) {
    chip.addEventListener('click', function () {
      chips.forEach(function (c) {
        c.classList.remove('is-active');
        c.setAttribute('aria-selected', 'false');
      });
      chip.classList.add('is-active');
      chip.setAttribute('aria-selected', 'true');

      applyFilter(chip.dataset.filter);
    });
  });
})();

// 2) 小程序按钮：网页无法直接拉起小程序，改为复制名称 + 引导微信搜索
(function () {
  const toast = document.getElementById('toast');
  let timer = null;

  function showToast(text) {
    if (!toast) return;
    toast.textContent = text;
    toast.classList.add('is-show');
    clearTimeout(timer);
    timer = setTimeout(function () {
      toast.classList.remove('is-show');
    }, 2400);
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).catch(function () {
        return legacyCopy(text);
      });
    }
    return Promise.resolve(legacyCopy(text));
  }

  function legacyCopy(text) {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    } catch (e) {
      /* 忽略 */
    }
  }

  document.querySelectorAll('.mini-btn').forEach(function (btn) {
    const labelSpan = btn.querySelector('span');
    const originalLabel = labelSpan ? labelSpan.textContent : btn.textContent;
    const name = btn.dataset.mini;

    btn.addEventListener('click', function () {
      copyText(name).then(function () {
        if (labelSpan) labelSpan.textContent = '已复制「' + name + '」';
        btn.classList.add('is-copied');
        showToast('已复制小程序名，打开微信搜索即可');

        setTimeout(function () {
          if (labelSpan) labelSpan.textContent = originalLabel;
          btn.classList.remove('is-copied');
        }, 2600);
      });
    });
  });
})();

//3)图片轮播：左右按钮 +指示点 +手指滑动（原生 scroll-snap）
(function () {
 document.querySelectorAll('.carousel').forEach(function (root) {
 var track = root.querySelector('.carousel__track');
 var slides = track ? track.querySelectorAll('.carousel__slide') : [];
 var dotsWrap = root.querySelector('[data-carousel-dots]');
 var prev = root.querySelector('.carousel__btn--prev');
 var next = root.querySelector('.carousel__btn--next');
 if (!track || slides.length ===0) return;
 var index =0;
 var scrollTimer = null;
 slides.forEach(function (_, i) {
 var dot = document.createElement('button');
 dot.type = 'button';
 dot.className = 'carousel__dot' + (i ===0 ? ' is-active' : '');
 dot.setAttribute('aria-label', '第 ' + (i +1) + '张');
 dot.addEventListener('click', function () { go(i); });
 if (dotsWrap) dotsWrap.appendChild(dot);
 });
 function update() {
 if (!dotsWrap) return;
 dotsWrap.querySelectorAll('.carousel__dot').forEach(function (d, i) {
 d.classList.toggle('is-active', i === index);
 });
 }
 function syncHeight() {
 var s = slides[index];
 if (!s) return;
 var h = s.offsetHeight;
 if (h > 0) track.style.height = h + 'px';
 }
 function go(i) {
 index = (i + slides.length) % slides.length;
 track.scrollTo({ left: track.clientWidth * index, behavior: 'smooth' });
 update();
 syncHeight();
 }
 track.addEventListener('scroll', function () {
 clearTimeout(scrollTimer);
 scrollTimer = setTimeout(function () {
 var i = Math.round(track.scrollLeft / track.clientWidth);
 if (i !== index) { index = i; update(); syncHeight(); }
 },80);
 }, { passive: true });
 if (prev) prev.addEventListener('click', function () { go(index -1); });
 if (next) next.addEventListener('click', function () { go(index +1); });
 root.setAttribute('tabindex', '0');
 root.addEventListener('keydown', function (e) {
 if (e.key === 'ArrowLeft') go(index -1);
 if (e.key === 'ArrowRight') go(index +1);
 });
 slides.forEach(function (s) {
 var img = s.querySelector('img');
 if (img) {
 if (img.complete && img.naturalWidth) syncHeight();
 else img.addEventListener('load', syncHeight);
 }
 });
 window.addEventListener('resize', syncHeight);
 syncHeight();
 });
})();
