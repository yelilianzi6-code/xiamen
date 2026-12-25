// 厦门游玩 · 交互脚本
(function () {
  // 1) 筛选逻辑：按 data-tags 过滤卡片
  (function () {
    var chips = document.querySelectorAll('.chip');
    var cards = document.querySelectorAll('.spots > .spot');
    var empty = document.getElementById('empty');

    function applyFilter(filter) {
      var visible = 0;

      cards.forEach(function (card) {
        var tags = (card.dataset.tags || '').split(/\s+/);
        var show = filter === 'all' || tags.indexOf(filter) !== -1;

        card.classList.toggle('is-hidden', !show);

        if (show) {
          visible++;
          card.style.animation = 'none';
          void card.offsetWidth;
          card.style.animation = '';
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

  // 2) Toast + 小程序按钮（事件委托，弹层里的克隆按钮也能用）
  (function () {
    var toast = document.getElementById('toast');
    var timer = null;

    function showToast(text) {
      if (!toast) return;
      toast.textContent = text;
      toast.classList.add('is-show');
      clearTimeout(timer);
      timer = setTimeout(function () {
        toast.classList.remove('is-show');
      }, 2400);
    }

    function legacyCopy(text) {
      try {
        var ta = document.createElement('textarea');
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

    function copyText(text) {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        return navigator.clipboard.writeText(text).catch(function () {
          return legacyCopy(text);
        });
      }
      return Promise.resolve(legacyCopy(text));
    }

    document.addEventListener('click', function (e) {
      var btn = e.target.closest ? e.target.closest('.mini-btn') : null;
      if (!btn) return;

      var labelSpan = btn.querySelector('span');
      var originalLabel = labelSpan ? labelSpan.textContent : btn.textContent;
      var name = btn.dataset.mini;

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
  })();

  // 3) 图片轮播：左右按钮 + 指示点 + 手指滑动（原生 scroll-snap）
  function initCarousel(root) {
    if (!root || root.dataset.carouselReady) return;
    root.dataset.carouselReady = '1';

    var track = root.querySelector('.carousel__track');
    var slides = track ? track.querySelectorAll('.carousel__slide') : [];
    var dotsWrap = root.querySelector('[data-carousel-dots]');
    var prev = root.querySelector('.carousel__btn--prev');
    var next = root.querySelector('.carousel__btn--next');
    if (!track || slides.length === 0) return;

    if (slides.length < 2) root.classList.add('carousel--single');

    var index = 0;
    var scrollTimer = null;
    var userInteracted = false;

    ['pointerdown', 'touchstart', 'wheel'].forEach(function (ev) {
      track.addEventListener(ev, function () { userInteracted = true; }, { passive: true });
    });

    slides.forEach(function (_, i) {
      var dot = document.createElement('button');
      dot.type = 'button';
      dot.className = 'carousel__dot' + (i === 0 ? ' is-active' : '');
      dot.setAttribute('aria-label', '第 ' + (i + 1) + '张');
      dot.addEventListener('click', function () { go(i); });
      if (dotsWrap) dotsWrap.appendChild(dot);
    });

    function update() {
      if (!dotsWrap) return;
      dotsWrap.querySelectorAll('.carousel__dot').forEach(function (d, i) {
        d.classList.toggle('is-active', i === index);
      });
    }

    // 高度固定为整组图片里最高的一张；较矮的图片在框内垂直居中，上下留白
    function syncHeight() {
      var max = 0;
      slides.forEach(function (s) {
        var h = s.offsetHeight;
        if (h > max) max = h;
      });
      if (max > 0) track.style.height = max + 'px';
      // 图片陆续加载/高度变化时，防止浏览器把初始位置吸附到后面的幻灯片
      if (!userInteracted && index === 0) track.scrollLeft = 0;
    }

    function resetToFirst() {
      if (userInteracted || index !== 0) return;
      track.scrollLeft = 0;
    }

    function go(i) {
      index = (i + slides.length) % slides.length;
      track.scrollTo({ left: track.clientWidth * index, behavior: 'smooth' });
      update();
    }

    track.addEventListener('scroll', function () {
      clearTimeout(scrollTimer);
      scrollTimer = setTimeout(function () {
        var i = Math.round(track.scrollLeft / track.clientWidth);
        if (i !== index) {
          index = i;
          update();
        }
      }, 80);
    }, { passive: true });

    if (prev) prev.addEventListener('click', function () { go(index - 1); });
    if (next) next.addEventListener('click', function () { go(index + 1); });

    root.setAttribute('tabindex', '0');
    root.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') go(index - 1);
      if (e.key === 'ArrowRight') go(index + 1);
    });

    slides.forEach(function (s) {
      var img = s.querySelector('img');
      if (!img) return;
      var onLoad = function () {
        s.classList.add('is-loaded');
        syncHeight();
      };
      if (img.complete && img.naturalWidth) onLoad();
      else {
        img.addEventListener('load', onLoad);
        img.addEventListener('error', onLoad);
      }
    });

    window.addEventListener('resize', syncHeight);
    track.scrollLeft = 0;
    syncHeight();
    requestAnimationFrame(resetToFirst);
    setTimeout(resetToFirst, 60);
    setTimeout(resetToFirst, 250);
  }

  // 卡片流里的轮播不初始化（只显示第一张图）；其它位置的轮播直接初始化
  document.querySelectorAll('.carousel').forEach(function (root) {
    if (!root.closest('.spots')) initCarousel(root);
  });

  // 3.5) 页面打开后在后台预加载全部图片（低优先级、限并发）；打开详情时把该组图片提到最优先
  (function () {
    document.querySelectorAll('.carousel__slide img').forEach(function (img) {
      var slide = img.closest('.carousel__slide');
      if (!slide) return;
      var mark = function () { slide.classList.add('is-loaded'); };
      if (img.complete && img.naturalWidth) mark();
      else img.addEventListener('load', mark);
    });
  })();

  var imagePreloader = (function () {
    var queue = [];
    var seen = {};
    document.querySelectorAll('.spots .carousel__slide img').forEach(function (img) {
      var src = img.getAttribute('src');
      if (src && !seen[src]) {
        seen[src] = true;
        queue.push(src);
      }
    });

    var loading = {};
    var loaded = {};
    var active = 0;
    var MAX = 4;

    function start(url, high) {
      if (!url || loaded[url] || loading[url]) return;
      var i = queue.indexOf(url);
      if (i > -1) queue.splice(i, 1);
      loading[url] = true;
      active++;
      var im = new Image();
      if ('fetchPriority' in im) im.fetchPriority = high ? 'high' : 'low';
      var done = function () {
        active--;
        loading[url] = false;
        loaded[url] = true;
        pump();
      };
      im.onload = done;
      im.onerror = done;
      im.src = url;
    }

    function pump() {
      while (active < MAX && queue.length > 0) start(queue[0], false);
    }

    function prioritize(urls) {
      urls.forEach(function (u) {
        if (!loaded[u] && !loading[u]) start(u, true);
      });
    }

    function begin() {
      setTimeout(pump, 300);
    }

    if (document.readyState === 'complete') begin();
    else window.addEventListener('load', begin);

    return { prioritize: prioritize };
  })();

  // 4) 两列卡片：加“多图”角标 + 点击打开详情弹层
  var modal = document.getElementById('modal');
  var modalBody = document.getElementById('modal-body');
  var modalScroll = document.getElementById('modal-scroll');

  // 用真实可视高度（visualViewport）约束弹层高度，避免 iOS Safari 切回后工具栏变化把弹层顶部顶出屏幕
  function syncModalHeight() {
    var h = (window.visualViewport && window.visualViewport.height) || window.innerHeight;
    if (h > 0) document.documentElement.style.setProperty('--modal-vh', h + 'px');
  }

  window.addEventListener('resize', syncModalHeight);
  window.addEventListener('orientationchange', syncModalHeight);
  window.addEventListener('pageshow', syncModalHeight);
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', syncModalHeight);
  }
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) syncModalHeight();
  });

  function openModal(card) {
    if (!modal || !modalBody) return;

    syncModalHeight();

    modalBody.innerHTML = '';
    var clone = card.cloneNode(true);
    clone.classList.add('spot--detail');
    clone.classList.remove('is-hidden');
    clone.removeAttribute('role');
    clone.removeAttribute('tabindex');
    // 弹层打开时立即加载整组图片（并把这组图片提到预加载队列的最前面）
    var modalUrls = [];
    clone.querySelectorAll('img').forEach(function (img) {
      img.setAttribute('loading', 'eager');
      var src = img.getAttribute('src');
      if (src) modalUrls.push(src);
    });
    modalBody.appendChild(clone);

    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('modal-open');
    if (modalScroll) modalScroll.scrollTop = 0;

    clone.querySelectorAll('.carousel').forEach(initCarousel);
    // 每次都从第一张开始，且不做任何滑动动画
    var firstTrack = clone.querySelector('.carousel__track');
    if (firstTrack) firstTrack.scrollLeft = 0;

    imagePreloader.prioritize(modalUrls);
  }

  function closeModal() {
    if (!modal) return;
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('modal-open');
    setTimeout(function () {
      if (!modal.classList.contains('is-open') && modalBody) modalBody.innerHTML = '';
    }, 200);
  }

  document.querySelectorAll('.spots > .spot').forEach(function (card) {
    var slides = card.querySelectorAll('.carousel__slide');
    if (slides.length > 1) {
      var fig = card.querySelector('.spot__cover');
      if (fig) {
        var badge = document.createElement('span');
        badge.className = 'card-count';
        badge.textContent = slides.length + ' 图';
        fig.appendChild(badge);
      }
    }

    card.setAttribute('role', 'button');
    card.setAttribute('tabindex', '0');

    card.addEventListener('click', function (e) {
      if (e.target.closest && e.target.closest('a')) return;
      openModal(card);
    });
    card.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openModal(card);
      }
    });
  });

  if (modal) {
    modal.addEventListener('click', function (e) {
      if (e.target.closest && e.target.closest('[data-modal-close]')) closeModal();
    });
  }

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && modal && modal.classList.contains('is-open')) closeModal();
  });
})();
