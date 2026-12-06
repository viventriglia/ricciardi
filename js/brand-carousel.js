(function () {
    'use strict';

    var manifest = Array.isArray(window.__BRAND_LOGOS__) ? window.__BRAND_LOGOS__ : [];
    var tablet = window.matchMedia('(min-width: 768px)');
    var desktop = window.matchMedia('(min-width: 992px)');
    var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    function createBrandItem(brand, base) {
        var item = document.createElement('div');
        var slot = document.createElement('figure');
        var image = document.createElement('img');
        var label = document.createElement('figcaption');
        var name = brand.name || brand.alt || '';

        item.className = 'brand-item';
        slot.className = 'brand-logo-slot';
        image.alt = name;
        image.loading = 'lazy';
        image.decoding = 'async';
        image.src = /^(?:[a-z]+:)?\//i.test(brand.src) ? brand.src : base + brand.src;
        label.className = 'brand-logo-slot__label';
        label.textContent = name;
        label.setAttribute('aria-hidden', 'true');

        slot.appendChild(image);
        if (name) slot.appendChild(label);
        item.appendChild(slot);
        return item;
    }

    function initCarousel(root) {
        var track = root.querySelector('.brand-carousel__track');
        var previous = root.querySelector('.brand-carousel__arrow--prev');
        var next = root.querySelector('.brand-carousel__arrow--next');
        if (!track || !previous || !next) return;

        var base = root.getAttribute('data-brand-base') || '';
        var selection = root.getAttribute('data-brand-selection');
        var balanced = root.classList.contains('brand-carousel--balanced');
        var brands = manifest;
        if (selection !== null) {
            var files = new Set(selection.trim().split(/\s+/));
            brands = manifest.filter(function (brand) {
                return files.has(brand.src.split('/').pop());
            });
        }
        var items = brands.length ? brands.map(function (brand) {
            return createBrandItem(brand, base);
        }) : Array.from(track.querySelectorAll('.brand-item'));
        var pages = [];
        var currentPage = 0;
        var columns = 0;
        var autoplay;
        var hovered = false;

        function showPage(index) {
            if (!pages.length) return;
            currentPage = (index + pages.length) % pages.length;
            pages.forEach(function (page, position) {
                page.setAttribute('aria-hidden', String(position !== currentPage));
            });
            track.style.transform = 'translateX(' + (-currentPage * 100) + '%)';
        }

        function updateAutoplay() {
            window.clearInterval(autoplay);
            if (pages.length < 2 || reducedMotion.matches || document.hidden || hovered || root.contains(document.activeElement)) return;
            autoplay = window.setInterval(function () { showPage(currentPage + 1); }, 10000);
        }

        function rebuild() {
            var nextColumns = desktop.matches ? 5 : tablet.matches ? 3 : 2;
            if (nextColumns === columns) return;
            columns = nextColumns;

            var capacity = columns * 2;
            var count = Math.ceil(items.length / capacity);
            var largestPage = balanced && count ? Math.ceil(items.length / count) : capacity;
            var balancedColumns = Math.min(columns, Math.ceil(largestPage / 2));
            var slides = document.createDocumentFragment();
            var offset = 0;
            pages = [];

            for (var index = 0; index < count; index++) {
                // Distribute remaining brands evenly across the remaining slides.
                var size = balanced ? Math.ceil((items.length - offset) / (count - index)) : capacity;
                var pageItems = items.slice(offset, offset + size);
                var slide = document.createElement('div');
                slide.className = 'brand-page';
                slide.style.setProperty('--brand-columns', balanced ? balancedColumns : Math.min(columns, pageItems.length));
                pageItems.forEach(function (item) { slide.appendChild(item); });
                slides.appendChild(slide);
                pages.push(slide);
                offset += size;
            }

            track.replaceChildren(slides);
            var singlePage = count < 2;
            root.classList.toggle('is-single-page', singlePage);
            previous.disabled = singlePage;
            next.disabled = singlePage;
            showPage(Math.max(0, Math.min(currentPage, count - 1)));
            updateAutoplay();
        }

        previous.addEventListener('click', function () { showPage(currentPage - 1); updateAutoplay(); });
        next.addEventListener('click', function () { showPage(currentPage + 1); updateAutoplay(); });
        root.addEventListener('mouseenter', function () { hovered = true; updateAutoplay(); });
        root.addEventListener('mouseleave', function () { hovered = false; updateAutoplay(); });
        root.addEventListener('focusin', updateAutoplay);
        root.addEventListener('focusout', function () { window.requestAnimationFrame(updateAutoplay); });
        document.addEventListener('visibilitychange', updateAutoplay);
        reducedMotion.addEventListener('change', updateAutoplay);
        tablet.addEventListener('change', rebuild);
        desktop.addEventListener('change', rebuild);
        rebuild();
    }

    document.querySelectorAll('.brand-carousel').forEach(initCarousel);
})();
