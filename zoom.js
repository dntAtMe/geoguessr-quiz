/* ============================================================
   Scroll-to-zoom magnifier.
   Hover an image, scroll up to zoom in (a popup appears),
   scroll down to 1x to close. Cursor pans the zoomed view.
   Works for the main bollard image and multiple-choice images,
   including ones created dynamically by quiz.js.
   ============================================================ */
(function () {
    'use strict';

    const SELECTOR = 'img.bollard-image, img.choice-image';
    const ZOOM_MIN = 1;
    const ZOOM_MAX = 6;
    const STEP = 0.5;

    let popup = null, frame = null, label = null;
    let activeImg = null;
    let zoom = ZOOM_MIN;

    function build() {
        popup = document.createElement('div');
        popup.id = 'zoomPopup';
        popup.className = 'zoom-popup hidden';
        popup.innerHTML =
            '<div class="zoom-frame" id="zoomFrame"></div>' +
            '<div class="zoom-label" id="zoomLabel">1.0×</div>' +
            '<div class="zoom-hint">scroll to 1× to close</div>';
        document.body.appendChild(popup);
        frame = popup.querySelector('#zoomFrame');
        label = popup.querySelector('#zoomLabel');
    }

    function show(img) {
        if (!popup) build();
        activeImg = img;
        frame.style.backgroundImage = 'url("' + (img.currentSrc || img.src) + '")';
        popup.classList.remove('hidden');
    }

    function hide() {
        if (popup) popup.classList.add('hidden');
        activeImg = null;
        zoom = ZOOM_MIN;
    }

    function update(mx, my) {
        if (!activeImg) return;
        const r = activeImg.getBoundingClientRect();
        const px = Math.min(1, Math.max(0, (mx - r.left) / r.width));
        const py = Math.min(1, Math.max(0, (my - r.top) / r.height));
        frame.style.backgroundSize = (zoom * 100) + '%';
        frame.style.backgroundPosition = (px * 100) + '% ' + (py * 100) + '%';
        label.textContent = zoom.toFixed(1) + '×';
    }

    document.addEventListener('wheel', function (e) {
        const img = e.target.closest ? e.target.closest(SELECTOR) : null;
        if (!img) return;
        e.preventDefault();                 // suppress page scroll while zooming
        if (activeImg !== img) zoom = ZOOM_MIN;
        zoom += (e.deltaY < 0 ? 1 : -1) * STEP;
        zoom = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, zoom));
        if (zoom <= ZOOM_MIN) { hide(); return; }
        if (activeImg !== img) show(img);
        update(e.clientX, e.clientY);
    }, { passive: false });

    document.addEventListener('mousemove', function (e) {
        if (activeImg) update(e.clientX, e.clientY);
    });

    // close when the cursor leaves the source image (popup ignores the mouse)
    document.addEventListener('mouseout', function (e) {
        if (activeImg && e.target === activeImg && e.relatedTarget !== activeImg) hide();
    });
})();
