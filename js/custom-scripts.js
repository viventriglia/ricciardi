jQuery(function($) {
    'use strict';

    function isSiteNoticeActive(config) {
        var today = new Intl.DateTimeFormat('sv-SE', {
            timeZone: 'Europe/Rome',
            year: 'numeric',
            month: '2-digit',
            day: '2-digit'
        }).format(new Date());

        return today >= config.noticeStart && today <= config.noticeEnd;
    }

    function formatClosureMessage(config) {
        var monthName = new Intl.DateTimeFormat('it-IT', { month: 'long', timeZone: 'UTC' });
        var dayList = new Intl.ListFormat('it-IT');
        var datesByMonth = new Map();

        config.dates.slice().sort().forEach(function(date) {
            var month = date.slice(0, 7);
            if (!datesByMonth.has(month)) {
                datesByMonth.set(month, []);
            }
            datesByMonth.get(month).push(Number(date.slice(-2)));
        });

        var periods = [];
        datesByMonth.forEach(function(days, month) {
            var labels = days.map(function(day) { return day === 1 ? '1°' : String(day); });
            var last = days.length - 1;
            var monthLabel = monthName.format(new Date(month + '-01T00:00:00Z'));
            if (last > 0 && days[last] - days[0] === last) {
                var rangeStart = days[0] === 1 ? "dall'1" : 'dal ' + labels[0];
                periods.push(rangeStart + ' al ' + labels[last] + ' ' + monthLabel);
            } else {
                periods.push('il ' + dayList.format(labels) + ' ' + monthLabel);
            }
        });
        return [config.messageIntro + ' ' + dayList.format(periods) + '.', config.greeting];
    }

    function applyClosureHours(config) {
        var structuredData = document.getElementById('business-structured-data');
        if (!structuredData || !config) {
            return;
        }

        var schema = JSON.parse(structuredData.textContent);
        var business = schema['@graph'].find(function(item) {
            return item['@type'] === 'LocalBusiness';
        });

        if (business) {
            business.specialOpeningHoursSpecification = config.dates.map(function(date) {
                return {
                    '@type': 'OpeningHoursSpecification',
                    opens: '00:00',
                    closes: '00:00',
                    validFrom: date,
                    validThrough: date
                };
            });
            structuredData.textContent = JSON.stringify(schema);
        }
    }

    function getSiteNoticeStorageKey(config) {
        return 'siteNoticeDismissed:' + config.id;
    }

    function wasPageReloaded() {
        var entries;

        if (window.performance && typeof window.performance.getEntriesByType === 'function') {
            entries = window.performance.getEntriesByType('navigation');

            if (entries && entries.length) {
                return entries[0].type === 'reload';
            }
        }

        return !!(window.performance && window.performance.navigation && window.performance.navigation.type === 1);
    }

    function resetSiteNoticeOnReload(config) {
        if (!wasPageReloaded()) {
            return;
        }

        try {
            window.sessionStorage.removeItem(getSiteNoticeStorageKey(config));
        } catch (error) {}
    }

    function isSiteNoticeDismissed(config) {
        try {
            return window.sessionStorage.getItem(getSiteNoticeStorageKey(config)) === '1';
        } catch (error) {
            return false;
        }
    }

    function dismissSiteNotice(config) {
        try {
            window.sessionStorage.setItem(getSiteNoticeStorageKey(config), '1');
        } catch (error) {}
    }

    function updateSiteNoticeHeight(notice) {
        if (!notice || !notice.classList.contains('is-visible')) {
            document.documentElement.style.removeProperty('--site-notice-height');
            return;
        }

        document.documentElement.style.setProperty('--site-notice-height', notice.offsetHeight + 'px');
    }

    function initSiteNotice(config) {
        var notice;
        var inner;
        var indicator;
        var content;
        var message;
        var closeButton;
        var icon;
        var lines;
        var scheduleFrame;

        if (!config || !config.id || !isSiteNoticeActive(config)) {
            return;
        }

        resetSiteNoticeOnReload(config);

        if (isSiteNoticeDismissed(config)) {
            return;
        }

        lines = formatClosureMessage(config);
        scheduleFrame = window.requestAnimationFrame || function(callback) {
            window.setTimeout(callback, 0);
        };

        notice = document.createElement('aside');
        inner = document.createElement('div');
        indicator = document.createElement('span');
        content = document.createElement('div');
        message = document.createElement('p');
        closeButton = document.createElement('button');

        notice.className = 'site-notice';
        notice.setAttribute('aria-labelledby', 'site-notice-message');
        inner.className = 'site-notice__inner';
        indicator.className = 'site-notice__indicator';
        indicator.setAttribute('aria-hidden', 'true');
        icon = document.createElement('i');
        icon.className = config.iconClass || '';
        icon.setAttribute('aria-hidden', 'true');
        indicator.appendChild(icon);
        content.className = 'site-notice__content';
        message.className = 'site-notice__message';
        message.id = 'site-notice-message';
        closeButton.className = 'site-notice__close';
        closeButton.type = 'button';
        closeButton.setAttribute('aria-label', 'Chiudi avviso');
        closeButton.textContent = '\u00d7';

        lines.forEach(function(line) {
            var lineElement;

            if (!line) {
                return;
            }

            lineElement = document.createElement('span');
            lineElement.className = 'site-notice__line';
            lineElement.textContent = line;
            message.appendChild(lineElement);
        });

        content.appendChild(message);
        inner.appendChild(indicator);
        inner.appendChild(content);
        inner.appendChild(closeButton);
        notice.appendChild(inner);
        document.body.appendChild(notice);

        function hideNotice() {
            dismissSiteNotice(config);
            notice.classList.remove('is-visible');
            document.body.classList.remove('has-site-notice');
            updateSiteNoticeHeight(null);

            window.setTimeout(function() {
                if (notice.parentNode) {
                    notice.parentNode.removeChild(notice);
                }
            }, 240);
        }

        closeButton.addEventListener('click', hideNotice);
        window.addEventListener('resize', function() {
            updateSiteNoticeHeight(notice);
        });

        scheduleFrame(function() {
            notice.classList.add('is-visible');
            document.body.classList.add('has-site-notice');
            updateSiteNoticeHeight(notice);
        });
    }

    applyClosureHours(window.holidayClosures);
    initSiteNotice(window.holidayClosures);

    var heroSlider = (function() {
        var $slider = $('.hero-mobile-slider');
        if (!$slider.length) {
            return null;
        }

        var $allSlides = $slider.find('.hero-mobile-slide');
        var $slides = $();
        var currentIndex = 0;
        var transitionTimer = null;
        var slideDelay = 7000;
        var resizeTimer = null;

        function getVisibleSlides() {
            return $allSlides.filter(function() {
                return window.getComputedStyle(this).display !== 'none';
            });
        }

        function playVideo(video) {
            if (!video) {
                return;
            }

            var playAttempt = video.play();
            if (playAttempt && typeof playAttempt.catch === 'function') {
                playAttempt.catch(function() {});
            }
        }

        function clearTransitionTimer() {
            if (transitionTimer) {
                window.clearTimeout(transitionTimer);
                transitionTimer = null;
            }
        }

        function goToNextSlide() {
            if ($slides.length < 2) {
                return;
            }

            setActiveSlide((currentIndex + 1) % $slides.length);
        }

        function scheduleNext() {
            var activeSlide;
            var activeVideo;
            var delay = slideDelay;
            var remainingDuration;

            clearTransitionTimer();

            if ($slides.length < 2) {
                return;
            }

            activeSlide = $slides.eq(currentIndex);
            activeVideo = activeSlide.find('video').get(0);

            if (activeVideo && Number.isFinite(activeVideo.duration) && activeVideo.duration > 0) {
                remainingDuration = activeVideo.duration - (activeVideo.currentTime || 0);
                delay = Math.max(400, Math.round(remainingDuration * 1000));
            }

            transitionTimer = window.setTimeout(goToNextSlide, delay);
        }

        function syncVideos(options) {
            $allSlides.find('video').each(function() {
                var video = this;
                if (!video) {
                    return;
                }

                video.pause();
            });

            var activeVideo = $slides.eq(currentIndex).find('video').get(0);
            var preserveProgress = options && options.preserveProgress;

            if (!activeVideo) {
                scheduleNext();
                return;
            }

            if (!preserveProgress) {
                activeVideo.currentTime = 0;
            }

            playVideo(activeVideo);
            scheduleNext();
        }

        function setActiveSlide(index, options) {
            if (!$slides.length) {
                return;
            }

            currentIndex = index;
            $allSlides.removeClass('is-active');
            $slides.eq(index).addClass('is-active');
            syncVideos(options);
        }

        function stop() {
            clearTransitionTimer();

            $allSlides.find('video').each(function() {
                var video = this;
                if (!video) {
                    return;
                }

                video.pause();
            });
        }

        function start() {
            if ($slides.length < 2) {
                return;
            }

            scheduleNext();
        }

        function sync(options) {
            $slides = getVisibleSlides();
            var preserveProgress = options && options.preserveProgress;

            if (!$slides.length) {
                stop();
                return;
            }

            stop();
            currentIndex = Math.min(currentIndex, $slides.length - 1);
            setActiveSlide(currentIndex, { preserveProgress: preserveProgress });
        }

        $slides = getVisibleSlides();
        setActiveSlide(0);

        $allSlides.find('video').each(function() {
            var video = this;
            video.addEventListener('loadeddata', function() {
                if ($slides.eq(currentIndex).find('video').get(0) === video) {
                    playVideo(video);
                    scheduleNext();
                }
            });

            video.addEventListener('canplay', function() {
                if ($slides.eq(currentIndex).find('video').get(0) === video) {
                    playVideo(video);
                    scheduleNext();
                }
            });

            video.addEventListener('ended', function() {
                if ($slides.eq(currentIndex).find('video').get(0) === video) {
                    goToNextSlide();
                }
            });
        });

        window.addEventListener('resize', function() {
            window.clearTimeout(resizeTimer);
            resizeTimer = window.setTimeout(sync, 120);
        });

        if ($slider.hasClass('is-booting')) {
            window.setTimeout(function() {
                $slider.removeClass('is-booting');
                sync();
            }, 140);
        } else {
            sync();
        }

        document.addEventListener('visibilitychange', function() {
            if (document.hidden) {
                stop();
                return;
            }
            sync({ preserveProgress: true });
        });

        return {
            sync: sync
        };
    })();

    var aboutStack = (function() {
        var root = document.querySelector('.about-stack');
        if (!root) {
            return null;
        }

        var cards = Array.prototype.slice.call(root.querySelectorAll('.about-stack__card'));
        var isAnimating = false;
        var touchStartX = 0;
        var touchEndX = 0;
        var autoplayId = null;
        var autoplayDelay = 4300;

        if (cards.length < 2) {
            return null;
        }

        function applyOrder() {
            cards.forEach(function(card, index) {
                card.classList.remove('is-front', 'is-middle', 'is-back');

                if (index === 0) {
                    card.classList.add('is-front');
                } else if (index === 1) {
                    card.classList.add('is-middle');
                } else {
                    card.classList.add('is-back');
                }
            });
        }

        function advance(direction) {
            var frontCard;

            if (isAnimating) {
                return;
            }

            isAnimating = true;
            frontCard = cards[0];
            frontCard.classList.add(direction > 0 ? 'is-leaving-next' : 'is-leaving-prev');

            window.setTimeout(function() {
                frontCard.classList.remove('is-leaving-next', 'is-leaving-prev');

                if (direction > 0) {
                    cards.push(cards.shift());
                } else {
                    cards.unshift(cards.pop());
                }

                applyOrder();
                isAnimating = false;
            }, 520);
        }

        function stopAutoplay() {
            if (autoplayId) {
                window.clearInterval(autoplayId);
                autoplayId = null;
            }
        }

        function startAutoplay() {
            if (autoplayId || cards.length < 2) {
                return;
            }

            autoplayId = window.setInterval(function() {
                advance(1);
            }, autoplayDelay);
        }

        root.addEventListener('click', function() {
            stopAutoplay();
            advance(1);
            startAutoplay();
        });

        root.addEventListener('touchstart', function(event) {
            stopAutoplay();
            touchStartX = event.changedTouches[0].clientX;
        }, { passive: true });

        root.addEventListener('touchend', function(event) {
            touchEndX = event.changedTouches[0].clientX;

            if (Math.abs(touchEndX - touchStartX) < 28) {
                startAutoplay();
                return;
            }

            advance(touchEndX < touchStartX ? 1 : -1);
            startAutoplay();
        }, { passive: true });

        root.addEventListener('mouseenter', stopAutoplay);
        root.addEventListener('mouseleave', startAutoplay);

        document.addEventListener('visibilitychange', function() {
            if (document.hidden) {
                stopAutoplay();
                return;
            }

            startAutoplay();
        });

        applyOrder();
        startAutoplay();

        return {
            advance: advance,
            startAutoplay: startAutoplay
        };
    })();

    var $navToggle = $('.navbar-toggle');
    var $navCollapse = $('.navbar-collapse');
    var $mainNav = $('#main-nav');
    var backToTopProgress = document.querySelector('.back-to-top__progress-circle');
    var backToTopProgressLength = backToTopProgress ? backToTopProgress.getTotalLength() : 0;
    var aboutRevealObserver = null;

    if (backToTopProgress) {
        backToTopProgress.style.strokeDasharray = backToTopProgressLength;
        backToTopProgress.style.strokeDashoffset = backToTopProgressLength;
    }

    function updateMobileNavHeight() {
        var navHeight = $mainNav.find('.navbar-header').outerHeight() || $mainNav.outerHeight() || 82;

        document.documentElement.style.setProperty('--mobile-nav-height', navHeight + 'px');
    }

    updateMobileNavHeight();
    window.setTimeout(function() {
        updateMobileNavHeight();
        updateBackToTop();
    }, 180);

    $navCollapse.on('shown.bs.collapse', function() {
        $navToggle.attr('aria-label', 'Chiudi menu');
        updateMobileNavHeight();
    });

    $navCollapse.on('hidden.bs.collapse', function() {
        $navToggle.attr('aria-label', 'Apri menu');
        updateMobileNavHeight();
    });

    $(window).scroll(function(event) {
        Scroll();
        updateBackToTop();
    });

    $(window).on('resize orientationchange', function() {
        disableAboutWowOnMobile();
        initAboutMobileReveal();
        updateMobileNavHeight();
        updateBackToTop();
    });

    $(window).on('load', function() {
        disableAboutWowOnMobile();
        initAboutMobileReveal();
        updateMobileNavHeight();
        updateBackToTop();
    });

    if (window.visualViewport) {
        window.visualViewport.addEventListener('resize', function() {
            disableAboutWowOnMobile();
            initAboutMobileReveal();
            updateMobileNavHeight();
            updateBackToTop();
        });
    }

    function disableAboutWowOnMobile() {
        if (window.innerWidth >= 768) {
            return;
        }

        $('#about .wow').each(function() {
            var $element = $(this);

            $element.removeClass('wow fadeInDown fadeInLeft fadeInRight fadeInUp animated');
            $element.addClass('wow-mobile-static');
            $element.css({
                visibility: 'visible',
                animationName: 'none'
            });
        });
    }

    disableAboutWowOnMobile();

    function initAboutMobileReveal() {
        var isMobile = window.innerWidth < 768;
        var prefersReducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        var items = Array.prototype.slice.call(document.querySelectorAll('#about .section-header, #about .about-visual, #about .about-card'));

        if (aboutRevealObserver) {
            aboutRevealObserver.disconnect();
            aboutRevealObserver = null;
        }

        if (!items.length) {
            return;
        }

        items.forEach(function(item) {
            item.classList.remove('about-mobile-reveal', 'about-mobile-reveal--delay-1', 'about-mobile-reveal--delay-2', 'is-visible');
        });

        if (!isMobile) {
            return;
        }

        items.forEach(function(item, index) {
            item.classList.add('about-mobile-reveal');

            if (index === 1) {
                item.classList.add('about-mobile-reveal--delay-1');
            } else if (index === 2) {
                item.classList.add('about-mobile-reveal--delay-2');
            }
        });

        if (!('IntersectionObserver' in window) || prefersReducedMotion) {
            items.forEach(function(item) {
                item.classList.add('is-visible');
            });
            return;
        }

        aboutRevealObserver = new IntersectionObserver(function(entries) {
            entries.forEach(function(entry) {
                if (entry.isIntersecting) {
                    entry.target.classList.add('is-visible');
                    aboutRevealObserver.unobserve(entry.target);
                }
            });
        }, {
            rootMargin: '0px 0px -12% 0px',
            threshold: 0.18
        });

        items.forEach(function(item) {
            var rect = item.getBoundingClientRect();
            var isAlreadyNearViewport = rect.top < window.innerHeight * 0.92 && rect.bottom > 0;

            if (isAlreadyNearViewport) {
                item.classList.add('is-visible');
                return;
            }

            aboutRevealObserver.observe(item);
        });
    }

    initAboutMobileReveal();

    $('a[href^="#"]').not('[href="#"]').on('click', function(event) {
        var $target = $(this.hash);

        if (!$target.length) {
            return;
        }

        event.preventDefault();

        var headerHeight = $mainNav.find('.navbar-header').outerHeight() || 82;
        var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        $('html, body').stop(true).animate({
            scrollTop: Math.max(0, $target.offset().top - headerHeight - 14)
        }, reduceMotion ? 0 : 400).promise().done(function() {
            var target = $target[0];
            if (!target.hasAttribute('tabindex')) {
                target.setAttribute('tabindex', '-1');
                target.addEventListener('blur', function() {
                    target.removeAttribute('tabindex');
                }, { once: true });
            }
            target.focus({ preventScroll: true });
        });

        if (window.innerWidth < 768 && $navCollapse.hasClass('in')) {
            $navCollapse.collapse('hide');
        }

    });
 
    function Scroll() {
        var sections = [];
        var winTop = $(window).scrollTop();
        var rangeTop = 200;

        $('.navbar-collapse').find('.scroll a').each(function() {
            var $target = $($(this).attr('href'));

            if ($target.length) {
                sections.push({
                    top: $target.offset().top,
                    index: sections.length
                });
            }
        });

        if (!sections.length) {
            return;
        }

        var activeIndex = 0;
        var docBottom = winTop + $(window).height();
        var pageBottom = $(document).height() - 20;

        $.each(sections, function(i, section) {
            if (winTop >= section.top - rangeTop) {
                activeIndex = section.index;
            }
        });

        if (docBottom >= pageBottom) {
            activeIndex = sections[sections.length - 1].index;
        }

        $('.navbar-collapse li.scroll')
            .removeClass('active')
            .eq(activeIndex).addClass('active');
    };

    function updateBackToTop() {
        var $backToTop = $('#tohash');
        var scrollTop = $(window).scrollTop();
        var scrollRange = $(document).height() - $(window).height();
        var progress = scrollRange > 0 ? Math.min(100, Math.max(0, (scrollTop / scrollRange) * 100)) : 0;

        $backToTop.toggleClass('is-visible', scrollTop > 500);
        if (backToTopProgress) {
            backToTopProgress.style.strokeDashoffset = backToTopProgressLength * (1 - progress / 100);
        }
    }

    updateBackToTop();
    Scroll();

  
    if (typeof WOW !== 'undefined') {
        new WOW().init();
    }
 

});
