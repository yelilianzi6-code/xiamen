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
