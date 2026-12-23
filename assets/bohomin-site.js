/* Bohomin Clean Static Site Runtime + Optional Studio Preview Bridge */
(function () {
  'use strict';

  var IS_STUDIO_PREVIEW = (function () {
    try {
      return window.parent !== window && (
        window.__BOHOMIN_STUDIO_PREVIEW === true ||
        location.search.indexOf('studio-preview=1') !== -1
      );
    } catch (e) {
      return false;
    }
  })();

  /* ---------- 1. Sticky Header ---------- */
  function initHeader() {
    var headerSection = document.querySelector('.section-header');
    if (!headerSection) return;
    var lastY = window.scrollY || 0;
    var threshold = headerSection.offsetHeight || 120;

    window.addEventListener('scroll', function () {
      var y = window.scrollY || 0;
      if (y > threshold) {
        headerSection.classList.add('scrolled-past-header');
      } else {
        headerSection.classList.remove('scrolled-past-header');
      }
      lastY = y;
    }, { passive: true });

    // Mobile drawer
    var drawerDetails = document.getElementById('Details-menu-drawer-container');
    if (drawerDetails) {
      var summary = drawerDetails.querySelector('summary');
      drawerDetails.addEventListener('toggle', function () {
        document.body.classList.toggle('overflow-hidden-tablet', drawerDetails.open);
        if (summary) summary.setAttribute('aria-expanded', drawerDetails.open ? 'true' : 'false');
      });
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && drawerDetails.open) {
          drawerDetails.open = false;
        }
      });
    }

    // Search modals
    document.querySelectorAll('details-modal').forEach(function (modal) {
      var details = modal.querySelector('details');
      var closeBtn = modal.querySelector('.modal__close-button');
      var overlay = modal.querySelector('.modal-overlay');
      var input = modal.querySelector('input[type="search"]');
      var resetBtn = modal.querySelector('.reset__button');
      if (!details) return;

      function close() {
        details.removeAttribute('open');
        document.body.classList.remove('overflow-hidden');
      }

      details.addEventListener('toggle', function () {
        document.body.classList.toggle('overflow-hidden', details.open);
        if (details.open && input) {
          setTimeout(function () { input.focus(); }, 40);
        }
      });

      if (closeBtn) closeBtn.addEventListener('click', close);
      if (overlay) overlay.addEventListener('click', close);
      if (input && resetBtn) {
        input.addEventListener('input', function () {
          resetBtn.classList.toggle('hidden', !input.value.length);
        });
        resetBtn.addEventListener('click', function () {
          input.value = '';
          resetBtn.classList.add('hidden');
          input.focus();
        });
      }
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && details.open) close();
      });
    });
  }

  /* ---------- 2. Slideshows (Hero & Testimonials) ---------- */
  function initSlideshows() {
    document.querySelectorAll('slideshow-component').forEach(function (comp) {
      var slider = comp.querySelector('.slideshow');
      if (!slider) return;
      var slides = Array.prototype.slice.call(slider.querySelectorAll('.slideshow__slide'));
      if (slides.length <= 1) return;

      var dots = Array.prototype.slice.call(comp.querySelectorAll('.slider-counter__link--dots'));
      var prevBtn = comp.querySelector('.slider-button--prev');
      var nextBtn = comp.querySelector('.slider-button--next');
      var autoplayBtn = comp.querySelector('.slideshow__autoplay');
      var shouldAutoplay = slider.getAttribute('data-autoplay') === 'true' && !IS_STUDIO_PREVIEW;
      var speedSec = parseFloat(slider.getAttribute('data-speed') || '4') || 4;

      var current = 0;
      var paused = !shouldAutoplay;
      var timer = null;

      function goTo(index, smooth) {
        current = (index + slides.length) % slides.length;
        var target = slides[current];
        if (target) {
          slider.scrollTo({
            left: target.offsetLeft,
            behavior: smooth === false ? 'auto' : 'smooth'
          });
        }
        dots.forEach(function (d, i) {
          d.classList.toggle('slider-counter__link--active', i === current);
          d.setAttribute('aria-current', i === current ? 'true' : 'false');
        });
      }

      function stopTimer() {
        if (timer) { clearInterval(timer); timer = null; }
      }

      function startTimer() {
        stopTimer();
        if (paused || slides.length <= 1) return;
        timer = setInterval(function () {
          goTo(current + 1, true);
        }, Math.max(1500, speedSec * 1000));
      }

      if (prevBtn) prevBtn.addEventListener('click', function () { goTo(current - 1, true); startTimer(); });
      if (nextBtn) nextBtn.addEventListener('click', function () { goTo(current + 1, true); startTimer(); });
      dots.forEach(function (dot, i) {
        dot.addEventListener('click', function () { goTo(i, true); startTimer(); });
      });

      if (autoplayBtn) {
        autoplayBtn.classList.toggle('slideshow__autoplay--paused', paused);
        autoplayBtn.addEventListener('click', function () {
          paused = !paused;
          autoplayBtn.classList.toggle('slideshow__autoplay--paused', paused);
          autoplayBtn.setAttribute('aria-label', paused ? 'Play slideshow' : 'Pause slideshow');
          if (paused) stopTimer(); else startTimer();
        });
      }

      comp.addEventListener('mouseenter', stopTimer);
      comp.addEventListener('mouseleave', startTimer);

      // Sync dot on manual scroll/swipe
      var scrollTick = null;
      slider.addEventListener('scroll', function () {
        if (scrollTick) clearTimeout(scrollTick);
        scrollTick = setTimeout(function () {
          var w = slider.clientWidth || 1;
          var idx = Math.round(slider.scrollLeft / w);
          if (idx >= 0 && idx < slides.length && idx !== current) {
            current = idx;
            dots.forEach(function (d, i) {
              d.classList.toggle('slider-counter__link--active', i === current);
              d.setAttribute('aria-current', i === current ? 'true' : 'false');
            });
          }
        }, 120);
      }, { passive: true });

      goTo(0, false);
      startTimer();
      slider.__bohominGoTo = goTo;
    });
  }

  /* ---------- 3. Scroll Reveal ---------- */
  function initScrollReveal() {
    var els = document.querySelectorAll('.scroll-trigger');
    if (!els.length) return;
    if (IS_STUDIO_PREVIEW || !('IntersectionObserver' in window)) {
      els.forEach(function (el) { el.classList.remove('scroll-trigger--offscreen'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.remove('scroll-trigger--offscreen');
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -30px 0px', threshold: 0.01 });
    els.forEach(function (el) { io.observe(el); });
  }

  /* ---------- 4. Gallery & Product Lightbox ---------- */
  function initLightbox() {
    if (document.body.getAttribute('data-lightbox') !== 'true') return;
    var galleryImgs = Array.prototype.slice.call(
      document.querySelectorAll('.collection-hero__description img, .bohomin-gallery img, .product__media img')
    );
    if (!galleryImgs.length) return;

    var lb = document.createElement('div');
    lb.className = 'bohomin-lightbox';
    lb.setAttribute('role', 'dialog');
    lb.setAttribute('aria-modal', 'true');
    lb.setAttribute('aria-label', 'Image viewer');
    lb.innerHTML =
      '<button type="button" class="bohomin-lightbox__close" aria-label="Close">&times;</button>' +
      '<button type="button" class="bohomin-lightbox__nav bohomin-lightbox__prev" aria-label="Previous">&#8249;</button>' +
      '<figure class="bohomin-lightbox__figure"><img class="bohomin-lightbox__img" alt=""><figcaption class="bohomin-lightbox__caption"></figcaption></figure>' +
      '<button type="button" class="bohomin-lightbox__nav bohomin-lightbox__next" aria-label="Next">&#8250;</button>';
    document.body.appendChild(lb);

    var lbImg = lb.querySelector('.bohomin-lightbox__img');
    var lbCap = lb.querySelector('.bohomin-lightbox__caption');
    var lbPrev = lb.querySelector('.bohomin-lightbox__prev');
    var lbNext = lb.querySelector('.bohomin-lightbox__next');
    var lbClose = lb.querySelector('.bohomin-lightbox__close');
    var idx = 0;

    function show(i) {
      idx = (i + galleryImgs.length) % galleryImgs.length;
      var el = galleryImgs[idx];
      lbImg.src = el.currentSrc || el.src;
      lbImg.alt = el.alt || '';
      var cap = el.getAttribute('data-caption') || el.alt || '';
      lbCap.textContent = cap;
      lbCap.style.display = cap ? 'block' : 'none';
      lbPrev.style.display = galleryImgs.length > 1 ? '' : 'none';
      lbNext.style.display = galleryImgs.length > 1 ? '' : 'none';
      lb.classList.add('is-open');
      document.body.classList.add('overflow-hidden');
    }

    function hide() {
      lb.classList.remove('is-open');
      document.body.classList.remove('overflow-hidden');
    }

    galleryImgs.forEach(function (img, i) {
      img.style.cursor = 'zoom-in';
      img.addEventListener('click', function (e) {
        if (window.__BOHOMIN_EDIT_MODE) return;
        e.preventDefault();
        show(i);
      });
    });

    lbClose.addEventListener('click', hide);
    lbPrev.addEventListener('click', function (e) { e.stopPropagation(); show(idx - 1); });
    lbNext.addEventListener('click', function (e) { e.stopPropagation(); show(idx + 1); });
    lb.addEventListener('click', function (e) { if (e.target === lb) hide(); });
    document.addEventListener('keydown', function (e) {
      if (!lb.classList.contains('is-open')) return;
      if (e.key === 'Escape') hide();
      if (e.key === 'ArrowLeft') show(idx - 1);
      if (e.key === 'ArrowRight') show(idx + 1);
    });
  }

  /* ---------- 5. Contact Form & Product Inquiry ---------- */
  function initForms() {
    var email = document.body.getAttribute('data-site-email') || 'bohomin.designs@gmail.com';
    var endpoint = document.body.getAttribute('data-contact-endpoint') || '';

    var contactForm = document.getElementById('ContactForm');
    if (contactForm) {
      contactForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var name = (contactForm.querySelector('[name="contact[Name]"]') || {}).value || '';
        var from = (contactForm.querySelector('[name="contact[email]"]') || {}).value || '';
        var msg = (contactForm.querySelector('[name="contact[Message]"]') || {}).value || '';
        var budgetEl = contactForm.querySelector('[name="contact[Budget]"]');
        var budget = budgetEl ? budgetEl.value : '';

        var statusBox = document.getElementById('ContactFormStatus');
        if (!statusBox) {
          statusBox = document.createElement('div');
          statusBox.id = 'ContactFormStatus';
          statusBox.className = 'bohomin-form-status';
          contactForm.appendChild(statusBox);
        }

        if (endpoint) {
          statusBox.textContent = 'Sending your message...';
          statusBox.style.display = 'block';
          fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
            body: JSON.stringify({ name: name, email: from, message: msg, budget: budget })
          }).then(function (r) {
            if (r.ok) {
              statusBox.innerHTML = '<strong>Thank you!</strong> Your message has been sent.';
              contactForm.reset();
            } else {
              throw new Error('Request failed');
            }
          }).catch(function () {
            openMailto(name, from, msg, budget, statusBox);
          });
        } else {
          openMailto(name, from, msg, budget, statusBox);
        }
      });

      function openMailto(name, from, msg, budget, statusBox) {
        var subject = 'Project Inquiry from ' + (name || from || 'Bohomin Website');
        var bodyLines = [
          'Name: ' + (name || '-'),
          'Email: ' + (from || '-'),
          budget ? ('Budget: ' + budget) : '',
          '',
          'Message:',
          msg
        ].filter(Boolean).join('\n');
        var mailto = 'mailto:' + encodeURIComponent(email) +
          '?subject=' + encodeURIComponent(subject) +
          '&body=' + encodeURIComponent(bodyLines);
        window.location.href = mailto;
        statusBox.style.display = 'block';
        statusBox.innerHTML =
          '<p style="margin:0 0 .8rem"><strong>Opening your email app to send to ' + email + '.</strong></p>' +
          '<p style="margin:0">If your email app didn\u2019t open, copy your details and email <a href="mailto:' + email + '">' + email + '</a> directly.</p>';
      }
    }

    // Product quantity buttons & inquiry submit
    document.querySelectorAll('quantity-input').forEach(function (qi) {
      var input = qi.querySelector('.quantity__input');
      var minus = qi.querySelector('[name="minus"]');
      var plus = qi.querySelector('[name="plus"]');
      if (!input) return;
      if (minus) minus.addEventListener('click', function () {
        input.value = Math.max(1, (parseInt(input.value, 10) || 1) - 1);
      });
      if (plus) plus.addEventListener('click', function () {
        input.value = (parseInt(input.value, 10) || 1) + 1;
      });
    });

    var prodForm = document.querySelector('form[data-static-order="1"]');
    if (prodForm) {
      prodForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var title = prodForm.getAttribute('data-product-title') || document.title;
        var price = prodForm.getAttribute('data-product-price') || '';
        var qtyInput = document.querySelector('.quantity__input');
        var qty = qtyInput ? qtyInput.value : '1';
        var sizeInput = document.querySelector('input[name="Size"]:checked');
        var size = sizeInput ? sizeInput.value : '';
        var subject = 'Order Inquiry: ' + title;
        var body = [
          'Hi Jasmine,',
          '',
          'I would like to inquire about ordering:',
          '- Artwork: ' + title,
          size ? ('- Size: ' + size) : '',
          '- Quantity: ' + qty,
          price ? ('- Listed Price: ' + price) : '',
          '- Page: ' + location.href,
          '',
          'Please let me know availability and payment details.'
        ].filter(Boolean).join('\n');
        window.location.href = 'mailto:' + encodeURIComponent(email) +
          '?subject=' + encodeURIComponent(subject) +
          '&body=' + encodeURIComponent(body);
        var notice = document.getElementById('ProductOrderNotice');
        if (notice) {
          notice.style.display = 'block';
          notice.innerHTML = 'Opening your email app to send an inquiry to <a href="mailto:' + email + '">' + email + '</a>.';
        }
      });
    }

    // Share button
    document.querySelectorAll('.bohomin-share-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var url = location.href;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(url).then(function () {
            var orig = btn.textContent;
            btn.textContent = 'Link copied!';
            setTimeout(function () { btn.textContent = orig; }, 1800);
          });
        }
      });
    });
  }

  /* ---------- 6. Client-Side Search ---------- */
  function initSearchPage() {
    var out = document.getElementById('static-search-results');
    if (!out) return;
    var params = new URLSearchParams(location.search);
    var q = (params.get('q') || '').trim();
    var input = document.getElementById('Search-In-Template');
    if (input) input.value = q;
    var rootPrefix = out.getAttribute('data-root') || '../';

    function money(p, cur) {
      if (!p) return '';
      return (cur || 'Rs.') + ' ' + Number(p).toLocaleString('en-IN');
    }

    function escapeHtml(s) {
      return String(s || '').replace(/[&<>"']/g, function (c) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
      });
    }

    function render(items) {
      var h1 = document.querySelector('.template-search__header h1');
      if (!q) {
        out.innerHTML = '<p class="center" style="font-size:1.6rem">Type a collection or artwork name and press Search.</p>';
        return;
      }
      var terms = q.toLowerCase().split(/\s+/).filter(Boolean);
      var matched = items.filter(function (item) {
        var hay = ((item.title || '') + ' ' + (item.type || '') + ' ' + (item.category || '') + ' ' + (item.desc || '')).toLowerCase();
        return terms.every(function (t) { return hay.indexOf(t) !== -1; });
      });

      if (h1) {
        h1.textContent = matched.length + ' result' + (matched.length === 1 ? '' : 's') + ' for \u201C' + q + '\u201D';
      }
      if (!matched.length) {
        out.innerHTML = '<p class="center" style="font-size:1.6rem">No results found. Try browsing the <a href="' + rootPrefix + 'collections/index.html">collections</a>.</p>';
        return;
      }
      out.innerHTML = '<ul class="bohomin-search-grid">' + matched.map(function (item) {
        var img = item.image ? (rootPrefix + encodeURI(item.image.replace(/^\//, ''))) : '';
        var href = rootPrefix + item.url.replace(/^\//, '');
        var badge = item.type === 'collection' ? '<span class="bohomin-search-badge">Collection</span>'
          : item.type === 'showcase' ? '<span class="bohomin-search-badge">Showcase</span>' : '';
        var price = item.price ? '<span class="bohomin-search-price">' + escapeHtml(money(item.price, item.currency)) + '</span>' : '';
        return '<li class="bohomin-search-card">' +
          '<a href="' + escapeHtml(href) + '" class="full-unstyled-link">' +
          (img ? '<div class="bohomin-search-thumb"><img loading="lazy" src="' + escapeHtml(img) + '" alt="' + escapeHtml(item.title) + '"></div>' : '') +
          '<div class="bohomin-search-meta">' + badge + '<h3>' + escapeHtml(item.title) + '</h3>' + price + '</div>' +
          '</a></li>';
      }).join('') + '</ul>';
    }

    fetch(rootPrefix + 'search-index.json')
      .then(function (r) { return r.json(); })
      .then(render)
      .catch(function () {
        out.innerHTML = '<p class="center" style="font-size:1.6rem">Search index could not be loaded.</p>';
      });
  }

  /* ---------- 6b. Wall Art Showcase Page ---------- */
  function initWallArtPage() {
    var root = document.getElementById('WallArtShowcase');
    if (!root) return;
    var dataScript = document.getElementById('WallArtData');
    if (!dataScript) return;

    var cfg = {};
    try { cfg = JSON.parse(dataScript.textContent || '{}'); } catch (e) { return; }
    var items = cfg.items || [];
    var categories = cfg.categories || [];
    var email = document.body.getAttribute('data-site-email') || 'bohomin.designs@gmail.com';
    var contactHref = cfg.contactHref || '../copy-of-about-the-collection/index.html';
    var prefix = cfg.prefix || '../../';
    var viewMode = cfg.defaultView || 'carousels';
    var cropCls = cfg.frameCrop === 'square' ? 'wall-art-thumb ratio-square' : 'wall-art-thumb';

    var selectedSection = 'all';
    var searchTerm = '';

    var navEl = document.getElementById('WallArtSidebarNav');
    var contentEl = document.getElementById('WallArtContent');
    var sideSearch = document.getElementById('WallArtSideSearch');
    var topSearch = document.getElementById('WallArtTopSearch');
    var qvBackdrop = document.getElementById('WallArtQvBackdrop');

    function escH(s) {
      return String(s || '').replace(/[&<>"']/g, function (c) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
      });
    }

    function cardMarkup(item, idx) {
      var src = prefix + String(item.image || '').replace(/^\/+/, '');
      return '<div class="wall-art-card" data-wa-idx="' + idx + '" tabindex="0" role="button">' +
        '<div class="' + cropCls + '">' +
        '<img src="' + escH(src) + '" alt="' + escH(item.title) + '" loading="lazy"' +
        ' data-edit="wallArt.items.' + idx + '.image" data-edit-type="image" data-edit-label="Wall Art: ' + escH(item.title) + '">' +
        '<div class="wall-art-qv-bar">Quick View</div>' +
        '</div>' +
        '<h3 class="wall-art-card-title" data-edit="wallArt.items.' + idx + '.title" data-edit-type="text" data-edit-label="Artwork Title">' + escH(item.title) + '</h3>' +
        '</div>';
    }

    function openQv(item) {
      if (!qvBackdrop) return;
      var src = prefix + String(item.image || '').replace(/^\/+/, '');
      document.getElementById('WallArtQvImg').src = src;
      document.getElementById('WallArtQvImg').alt = item.title || '';
      document.getElementById('WallArtQvCat').textContent = item.category || '';
      document.getElementById('WallArtQvTitle').textContent = item.title || '';
      document.getElementById('WallArtQvDesc').textContent = item.note || cfg.quickViewDesc || '';
      document.getElementById('WallArtQvNote').textContent = cfg.quickViewNote || '';
      var contactBtn = document.getElementById('WallArtQvContact');
      if (contactBtn) {
        contactBtn.href = contactHref;
        contactBtn.textContent = cfg.quickViewContactBtn || 'Contact to Buy / Custom Request';
      }
      var emailBtn = document.getElementById('WallArtQvEmail');
      if (emailBtn) {
        emailBtn.href = 'mailto:' + encodeURIComponent(email) +
          '?subject=' + encodeURIComponent('Wall Art Inquiry: ' + (item.title || '')) +
          '&body=' + encodeURIComponent('Hi Jasmine,\n\nI saw "' + (item.title || '') + '" on bohomin.com and would love to inquire about purchasing it (or discussing a custom request).\n\nThank you!');
        emailBtn.textContent = cfg.quickViewEmailBtn || 'Email Directly';
      }
      qvBackdrop.classList.add('is-open');
      document.body.classList.add('overflow-hidden');
    }

    function closeQv() {
      if (!qvBackdrop) return;
      qvBackdrop.classList.remove('is-open');
      document.body.classList.remove('overflow-hidden');
    }

    if (qvBackdrop) {
      var closeBtn = document.getElementById('WallArtQvClose');
      if (closeBtn) closeBtn.addEventListener('click', closeQv);
      qvBackdrop.addEventListener('click', function (e) { if (e.target === qvBackdrop) closeQv(); });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && qvBackdrop.classList.contains('is-open')) closeQv(); });
    }

    function bindInteractive(container) {
      container.querySelectorAll('.wall-art-card').forEach(function (card) {
        function activate() {
          if (window.__BOHOMIN_EDIT_MODE) return;
          var idx = Number(card.getAttribute('data-wa-idx'));
          if (items[idx]) openQv(items[idx]);
        }
        card.addEventListener('click', activate);
        card.addEventListener('keydown', function (e) {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            activate();
          }
        });
      });
      container.querySelectorAll('[data-wa-scroll]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var p = btn.getAttribute('data-wa-scroll').split(':');
          var track = document.getElementById(p[0]);
          if (track) track.scrollBy({ left: Number(p[1]) * (track.clientWidth * 0.8), behavior: 'smooth' });
        });
      });
      container.querySelectorAll('[data-wa-open]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          selectedSection = btn.getAttribute('data-wa-open');
          render();
          root.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
      });
      var backBtn = container.querySelector('[data-wa-back]');
      if (backBtn) {
        backBtn.addEventListener('click', function () {
          selectedSection = 'all';
          searchTerm = '';
          if (sideSearch) sideSearch.value = '';
          if (topSearch) topSearch.value = '';
          render();
        });
      }
    }

    function updateNavState() {
      if (!navEl) return;
      navEl.querySelectorAll('.wall-art-nav-btn').forEach(function (b) {
        b.classList.toggle('is-active', b.getAttribute('data-wa-sec') === selectedSection);
      });
    }

    function render() {
      updateNavState();
      if (!contentEl) return;
      var q = searchTerm.trim().toLowerCase();

      if (q) {
        var hits = items.map(function (it, i) { return { it: it, i: i }; }).filter(function (row) {
          return (row.it.title || '').toLowerCase().indexOf(q) !== -1 || (row.it.category || '').toLowerCase().indexOf(q) !== -1;
        });
        contentEl.innerHTML =
          '<div class="wall-art-back-bar"><span>' + hits.length + ' result' + (hits.length === 1 ? '' : 's') + ' for &ldquo;' + escH(q) + '&rdquo;</span>' +
          '<button type="button" class="wall-art-back-btn" data-wa-back="1">Clear search &times;</button></div>' +
          (hits.length
            ? '<div class="wall-art-grid' + (viewMode === 'grid3' ? ' cols-3' : '') + '">' + hits.map(function (r) { return cardMarkup(r.it, r.i); }).join('') + '</div>'
            : '<p class="center" style="padding:3rem 0">No matching wall art pieces found.</p>');
        bindInteractive(contentEl);
        return;
      }

      if (selectedSection !== 'all' || viewMode !== 'carousels') {
        var filtered = items.map(function (it, i) { return { it: it, i: i }; }).filter(function (row) {
          if (selectedSection === 'all' || selectedSection === 'all-grid') return true;
          if (selectedSection === 'featured') return !!row.it.featured;
          return row.it.category === selectedSection;
        });
        var heading = selectedSection === 'featured' ? (cfg.featuredHeading || 'Featured Pieces')
          : (selectedSection === 'all' || selectedSection === 'all-grid') ? (cfg.title || 'All Wall Art') : selectedSection;

        contentEl.innerHTML =
          (selectedSection !== 'all'
            ? '<div class="wall-art-back-bar"><button type="button" class="wall-art-back-btn" data-wa-back="1">&larr; Back to Overview</button>' +
              '<span>' + filtered.length + ' pieces</span></div>'
            : '') +
          '<div class="wall-art-section-head"><h2>' + escH(heading) + '</h2></div>' +
          '<div class="wall-art-grid' + (viewMode === 'grid3' ? ' cols-3' : '') + '">' +
          filtered.map(function (r) { return cardMarkup(r.it, r.i); }).join('') +
          '</div>';
        bindInteractive(contentEl);
        return;
      }

      // Overview stacked carousels
      var sections = [];
      var featRows = items.map(function (it, i) { return { it: it, i: i }; }).filter(function (r) { return r.it.featured; });
      if (featRows.length) {
        sections.push({ key: 'featured', label: cfg.featuredHeading || 'Featured Pieces', editPath: 'wallArt.featuredHeading', rows: featRows });
      }
      categories.forEach(function (cat, cIdx) {
        var catRows = items.map(function (it, i) { return { it: it, i: i }; }).filter(function (r) { return r.it.category === cat; });
        if (catRows.length) {
          sections.push({ key: cat, label: cat, editPath: 'wallArt.categories.' + cIdx, rows: catRows });
        }
      });

      contentEl.innerHTML = sections.map(function (sec, sIdx) {
        var trackId = 'wa-track-' + sIdx;
        return '<section class="wall-art-section">' +
          '<div class="wall-art-section-head">' +
          '<h2 data-edit="' + escH(sec.editPath) + '" data-edit-type="text" data-edit-label="Series Heading">' + escH(sec.label) + '</h2>' +
          '<button type="button" class="wall-art-view-all" data-wa-open="' + escH(sec.key) + '">View all ' + escH(sec.label) + ' <span>&rarr;</span></button>' +
          '</div>' +
          '<div class="wall-art-carousel">' +
          '<button type="button" class="wall-art-arrow prev" data-wa-scroll="' + trackId + ':-1" aria-label="Previous">&#8249;</button>' +
          '<div class="wall-art-track" id="' + trackId + '">' + sec.rows.map(function (r) { return cardMarkup(r.it, r.i); }).join('') + '</div>' +
          '<button type="button" class="wall-art-arrow next" data-wa-scroll="' + trackId + ':1" aria-label="Next">&#8250;</button>' +
          '</div></section>';
      }).join('');

      bindInteractive(contentEl);
    }

    if (navEl) {
      navEl.querySelectorAll('.wall-art-nav-btn').forEach(function (b) {
        b.addEventListener('click', function () {
          selectedSection = b.getAttribute('data-wa-sec');
          searchTerm = '';
          if (sideSearch) sideSearch.value = '';
          if (topSearch) topSearch.value = '';
          render();
        });
      });
    }

    [sideSearch, topSearch].forEach(function (inp) {
      if (!inp) return;
      inp.addEventListener('input', function () {
        searchTerm = inp.value;
        if (sideSearch && inp !== sideSearch) sideSearch.value = searchTerm;
        if (topSearch && inp !== topSearch) topSearch.value = searchTerm;
        render();
      });
    });

    bindInteractive(contentEl);
  }

  /* ---------- 7. Bohomin Studio Click-to-Edit Bridge ---------- */
  function initStudioBridge() {
    if (!IS_STUDIO_PREVIEW) return;

    window.__BOHOMIN_EDIT_MODE = true;
    document.documentElement.classList.add('studio-preview-active', 'studio-edit-mode');

    var hoverBox = document.createElement('div');
    hoverBox.className = 'studio-hover-box';
    hoverBox.innerHTML = '<span class="studio-hover-badge"></span>';
    document.body.appendChild(hoverBox);
    var hoverBadge = hoverBox.querySelector('.studio-hover-badge');

    var activeBar = document.createElement('div');
    activeBar.className = 'studio-quick-bar';
    document.body.appendChild(activeBar);

    var currentEditable = null;
    var activeInlineEl = null;

    function positionBox(el) {
      if (!el || !window.__BOHOMIN_EDIT_MODE) {
        hoverBox.style.display = 'none';
        return;
      }
      var r = el.getBoundingClientRect();
      if (r.width === 0 && r.height === 0) {
        hoverBox.style.display = 'none';
        return;
      }
      hoverBox.style.display = 'block';
      hoverBox.style.top = (r.top + window.scrollY) + 'px';
      hoverBox.style.left = (r.left + window.scrollX) + 'px';
      hoverBox.style.width = r.width + 'px';
      hoverBox.style.height = r.height + 'px';
      hoverBadge.textContent = el.getAttribute('data-edit-label') || el.getAttribute('data-edit') || 'Edit';
    }

    function hideQuickBar() {
      activeBar.style.display = 'none';
      if (activeInlineEl) {
        activeInlineEl.removeAttribute('contenteditable');
        activeInlineEl.classList.remove('studio-inline-editing');
        activeInlineEl = null;
      }
    }

    function showQuickBar(el) {
      hideQuickBar();
      var path = el.getAttribute('data-edit');
      var label = el.getAttribute('data-edit-label') || path;
      var type = el.getAttribute('data-edit-type') || 'section';
      var r = el.getBoundingClientRect();

      var buttons = '<span class="studio-qb-title">' + label + '</span>';
      if (type === 'text' || type === 'richtext') {
        buttons += '<button type="button" data-act="inline">Edit Text Here</button>';
      } else if (type === 'image') {
        buttons += '<button type="button" data-act="replace-img">Replace Image</button>';
      }
      buttons += '<button type="button" data-act="panel">Open in Panel</button>';
      buttons += '<button type="button" data-act="close" title="Dismiss">&times;</button>';
      activeBar.innerHTML = buttons;
      activeBar.style.display = 'flex';
      var vw = document.documentElement.clientWidth || window.innerWidth;
      var barW = activeBar.offsetWidth || 260;
      var barH = activeBar.offsetHeight || 38;
      var top = (r.bottom + window.scrollY + 8);
      if (r.top > barH + 34) {
        top = r.top + window.scrollY - barH - 28;
      }
      var left = Math.max(8, Math.min(vw - barW - 8, r.left + window.scrollX));
      activeBar.style.top = Math.max(8, top) + 'px';
      activeBar.style.left = left + 'px';

      activeBar.querySelectorAll('button').forEach(function (b) {
        b.addEventListener('click', function (ev) {
          ev.stopPropagation();
          var act = b.getAttribute('data-act');
          if (act === 'close') {
            hideQuickBar();
          } else if (act === 'panel') {
            window.parent.postMessage({ type: 'studio:select', editPath: path, label: label, editType: type }, '*');
            hideQuickBar();
          } else if (act === 'replace-img') {
            window.parent.postMessage({ type: 'studio:pick-image', editPath: path, label: label }, '*');
            hideQuickBar();
          } else if (act === 'inline') {
            startInlineEdit(el, path, type);
          }
        });
      });
    }

    function startInlineEdit(el, path, type) {
      activeInlineEl = el;
      el.setAttribute('contenteditable', 'true');
      el.classList.add('studio-inline-editing');
      el.focus();

      var emit = function () {
        var val = type === 'richtext' ? el.innerHTML : el.textContent.trim();
        window.parent.postMessage({
          type: 'studio:inline-edit',
          editPath: path,
          editType: type,
          value: val
        }, '*');
      };
      el.oninput = emit;
      el.onblur = function () {
        emit();
        el.removeAttribute('contenteditable');
        el.classList.remove('studio-inline-editing');
        activeInlineEl = null;
      };
    }

    document.addEventListener('mousemove', function (e) {
      if (!window.__BOHOMIN_EDIT_MODE) return;
      if (e.target.closest('.studio-quick-bar')) return;
      var el = e.target.closest('[data-edit]');
      if (el !== currentEditable) {
        currentEditable = el;
        positionBox(el);
      }
    }, true);

    document.addEventListener('click', function (e) {
      if (e.target.closest('.studio-quick-bar')) return;
      if (activeInlineEl && activeInlineEl.contains(e.target)) return;

      // In Edit Mode, clicking any [data-edit] selects it in Studio!
      if (window.__BOHOMIN_EDIT_MODE) {
        var el = e.target.closest('[data-edit]');
        if (el) {
          e.preventDefault();
          e.stopPropagation();
          var path = el.getAttribute('data-edit');
          var label = el.getAttribute('data-edit-label') || path;
          var type = el.getAttribute('data-edit-type') || 'section';
          window.parent.postMessage({ type: 'studio:select', editPath: path, label: label, editType: type }, '*');
          showQuickBar(el);
          return;
        }
      }

      // Keep preview navigation synced with Studio (works for both srcdoc & URL mode)
      var link = e.target.closest('a[href]');
      if (link) {
        var href = link.getAttribute('href');
        if (href && !/^(https?:|mailto:|tel:|#)/i.test(href)) {
          e.preventDefault();
          var u = new URL(href, document.baseURI || location.href);
          window.parent.postMessage({ type: 'studio:navigate-to', pathname: u.pathname }, '*');
        }
      }
    }, true);

    window.addEventListener('message', function (e) {
      var data = e.data || {};
      if (data.type === 'studio:set-edit-mode') {
        window.__BOHOMIN_EDIT_MODE = !!data.enabled;
        document.documentElement.classList.toggle('studio-edit-mode', window.__BOHOMIN_EDIT_MODE);
        if (!window.__BOHOMIN_EDIT_MODE) {
          hoverBox.style.display = 'none';
          hideQuickBar();
        }
      } else if (data.type === 'studio:scroll-to' && data.editPath) {
        var target = document.querySelector('[data-edit="' + CSS.escape(data.editPath) + '"]');
        if (target) {
          target.scrollIntoView({ behavior: 'smooth', block: 'center' });
          positionBox(target);
        }
      } else if (data.type === 'studio:goto-slide' && data.sliderId) {
        var sl = document.getElementById(data.sliderId);
        if (sl && typeof sl.__bohominGoTo === 'function') {
          sl.__bohominGoTo(Number(data.index) || 0, true);
          sl.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }
    });

    // Tell parent which page loaded
    window.parent.postMessage({
      type: 'studio:ready',
      title: document.title
    }, '*');
  }

  document.addEventListener('DOMContentLoaded', function () {
    initHeader();
    initSlideshows();
    initScrollReveal();
    initLightbox();
    initForms();
    initSearchPage();
    initWallArtPage();
    initStudioBridge();
  });
})();
