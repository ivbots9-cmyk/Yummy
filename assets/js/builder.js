/* =========================================================
   Yummyland — the gift box builder
   One page, four sections you scroll through, the way you would
   walk down a counter:
     1 Size          → 4, 8 or 12 cups (medium is pre-picked)
     2 Candy         → a ready box in one tap, or cup by cup
     3 Lid & photos  → who it's for, then their own photos (+$5.99,
                       the one we push), our photos, or none
     4 Extras & cart → ribbon, card, the summary and Add to cart
   A step bar at the top follows the scroll. On a wide screen the live
   box sits beside the steps; on a phone it folds into a sticky strip
   (mini tray + price) that opens into the full box on a tap.
   ========================================================= */
window.YL = window.YL || {};

(function (YL) {
  'use strict';
  var $ = YL.$, $$ = YL.$$, esc = YL.esc;

  var STEPS = [
    { id: 'size', name: 'Size' },
    { id: 'cups', name: 'Candy' },
    { id: 'lid', name: 'Lid & photos' },
    { id: 'finish', name: 'Extras' }
  ];

  var box, selected = null;
  var view = 'inside';      /* preview: the open box, or the closed box as it arrives */
  var peekOpen = false;     /* phone: the sticky strip expanded into the full box */
  var active = 'size';      /* the section the reader is in, for the step bar */
  var filter = { type: 'all', color: null, diets: [] };
  var root, spy;

  function save() {
    if (!YL.saveDraft(box)) YL.toast('Photos are too large to keep in this browser — they stay until you leave the page.');
  }
  function size() { return YL.boxSize(box); }

  /* ---------------------------------------------------------------
     what is still missing before the box can go in the cart
     --------------------------------------------------------------- */
  function stepDone(id) {
    switch (id) {
      case 'size': return true;
      case 'cups': return YL.boxComplete(box);
      case 'lid': return !!box.lid && (box.lid !== 'own' || YL.hasOwnPhotos(box));
      default: return false;
    }
  }

  function blocker() {
    if (!YL.boxComplete(box)) {
      var left = size().cups - YL.boxFilled(box);
      return { step: 'cups', text: 'Fill ' + left + ' more cup' + (left > 1 ? 's' : '') + '.' };
    }
    if (!box.lid) return { step: 'lid', text: 'Choose how the lid looks — your photos, ours, or none.' };
    if (box.lid === 'own' && !YL.hasOwnPhotos(box)) {
      return { step: 'lid', text: 'Upload both photos, or pick one of the other lid options.' };
    }
    if (box.extras.indexOf('card') > -1 && !box.card.message.trim()) {
      return { step: 'finish', text: 'Write the message for your greeting card.' };
    }
    return null;
  }

  /* ---------------------------------------------------------------
     STEP BAR — follows the scroll, taps jump to a section
     --------------------------------------------------------------- */
  function renderSteps() {
    $('#b-steps').innerHTML = '<ol class="bsteps">' + STEPS.map(function (s, i) {
      var done = stepDone(s.id) && s.id !== active;
      var cls = (s.id === active ? ' is-on' : '') + (done ? ' is-done' : '');
      return '<li><button type="button" class="bsteps__btn' + cls + '" data-go="' + s.id + '"' +
        (s.id === active ? ' aria-current="step"' : '') + '>' +
        '<span class="bsteps__n">' + (done ? YL.icon('check') : (i + 1)) + '</span>' +
        '<span class="bsteps__t">' + s.name + '</span></button></li>';
    }).join('') + '</ol>';
  }

  /* ---------------------------------------------------------------
     PREVIEW
     --------------------------------------------------------------- */
  function outside() {
    var wrap = box.extras.indexOf('wrap') > -1, card = box.extras.indexOf('card') > -1;
    return '<div class="closed">' +
      '<img src="' + YL.img(wrap ? 'assets/img/box-wrapped.webp' : 'assets/img/box-closed.webp') + '" alt="' +
      (wrap ? 'The closed box tied with a satin ribbon and gift tag' : 'The closed box') + '">' +
      (card ? '<span class="closed__card"><img src="' + YL.img('assets/img/card.webp') + '" alt="Greeting card">' +
        (box.card.message ? '<i>' + esc(box.card.message.slice(0, 60)) + (box.card.message.length > 60 ? '…' : '') + '</i>' : '') + '</span>' : '') +
      '<span class="closed__tags">' + (wrap ? '<b>' + YL.icon('ribbon') + ' Ribbon</b>' : '') +
      (card ? '<b>' + YL.icon('note') + ' Card</b>' : '') + '</span></div>';
  }

  /* the phone strip: the cups in miniature, the total, a tap to open */
  function miniTray() {
    return '<div class="mini" style="grid-template-columns:repeat(' + size().cols + ',1fr)">' +
      box.cups.map(function (id, i) {
        var c = id && YL.getCandy(id);
        return '<span class="mini__cup' + (c ? '' : ' is-empty') + (selected === i ? ' is-selected' : '') + '" data-cup="' + i + '" role="button" tabindex="0"' +
          (c ? ' style="background:' + c.swatch + '"' : '') + ' title="Cup ' + (i + 1) + (c ? ': ' + esc(c.name) : ' — empty') + '">' +
          (c ? YL.candyTile(c, { px: 120, density: 3 }) : (i + 1)) + '</span>';
      }).join('') + '</div>';
  }

  function renderPreview() {
    var p = YL.boxPrice(box);
    var filled = YL.boxFilled(box), sz = size();
    $('#b-preview').innerHTML =
      /* a plain block, not a button: the mini tray inside must not be a
         button's child, and the whole strip toggles the box anyway */
      '<div class="strip" data-peek>' +
      miniTray() +
      '<button type="button" class="strip__btn" data-peek aria-expanded="' + peekOpen + '" aria-controls="b-peek">' +
      '<span class="strip__txt"><b>' + filled + ' / ' + sz.cups + ' cups</b><small>' + esc(sz.name) + '</small></span>' +
      '<span class="strip__price">' + YL.money(p.total) + '</span>' +
      '<span class="strip__chev">' + YL.icon('chevron') + '</span></button></div>' +
      '<div class="bprev__body' + (peekOpen ? ' is-open' : '') + '" id="b-peek">' +
      '<div class="views" role="tablist" aria-label="Preview">' +
      '<button type="button" role="tab" class="views__btn' + (view === 'inside' ? ' is-on' : '') + '" data-view="inside" aria-selected="' + (view === 'inside') + '">Inside</button>' +
      '<button type="button" role="tab" class="views__btn' + (view === 'outside' ? ' is-on' : '') + '" data-view="outside" aria-selected="' + (view === 'outside') + '">How it arrives</button></div>' +
      (view === 'inside' ? YL.giftBox(box, { interactive: true, selected: selected }) : outside()) +
      '<div class="bprev__bar">' +
      '<div><span class="bprev__label">' + esc(sz.name) + '</span>' +
      '<span class="bprev__meta">' + filled + ' of ' + sz.cups + ' cups filled · ' + sz.dims + '</span></div>' +
      '<b class="bprev__price">' + YL.money(p.total) + '</b></div>' +
      (selected != null && box.cups[selected] && view === 'inside'
        ? '<div class="bprev__sel">Cup ' + (selected + 1) + ' selected — pick a candy to swap it, or ' +
          '<button type="button" class="link-btn" data-empty-cup="' + selected + '">empty this cup</button></div>'
        : '') +
      '</div>';
  }

  /* ---------------------------------------------------------------
     SECTION 1 — SIZE
     --------------------------------------------------------------- */
  function trayIcon(s) {
    var cells = '';
    for (var i = 0; i < s.cups; i++) cells += '<i></i>';
    return '<span class="sizecard__tray" style="grid-template-columns:repeat(' + s.cols + ',1fr)">' + cells + '</span>';
  }

  function stepSize() {
    return head('Pick a size', 'Same burgundy box, same printed lid — just more cups. Every cup is sealed and holds about ' + YL.CUP_OZ + ' oz.') +
      '<div class="sizes">' + YL.SIZES.map(function (s) {
        var on = box.size === s.id;
        return '<button type="button" class="sizecard' + (on ? ' is-on' : '') + (s.popular ? ' sizecard--pop' : '') +
          '" data-size="' + s.id + '" aria-pressed="' + on + '">' +
          (s.popular ? '<span class="sizecard__badge">Most popular</span>' : '') +
          trayIcon(s) +
          '<b>' + esc(s.name) + '</b>' +
          '<span class="sizecard__cups">' + s.cups + ' cups</span>' +
          '<span class="sizecard__serves">' + esc(s.serves) + '</span>' +
          '<span class="sizecard__price">' + YL.money(s.price) + '</span>' +
          '<small>' + esc(s.blurb) + '</small>' +
          '<span class="sizecard__radio" aria-hidden="true"></span>' +
          '</button>';
      }).join('') + '</div>' +
      '<p class="muted small">' + esc(size().name) + ': about ' + YL.weightLabel(size().cups * YL.CUP_OZ) + ' of candy. Free shipping on every size.</p>';
  }

  /* ---------------------------------------------------------------
     SECTION 2 — CANDY
     --------------------------------------------------------------- */
  function dots(col) {
    return YL.collectionCups(col, box.size).map(function (id) {
      var c = YL.getCandy(id);
      return '<i style="background:' + (c ? c.swatch : 'transparent') + '"></i>';
    }).join('');
  }

  function stepCups() {
    var n = size().cups;
    return head('Pick your candy', 'Take one of our ready boxes, or fill the ' + n + ' cups yourself. Tap a cup in the box to choose which one you are filling.') +
      '<h3 class="sub sub--row">Ready boxes — one tap fills all ' + n + ' cups' +
      (YL.boxFilled(box) ? '<button type="button" class="link-btn" data-clear-cups>' + YL.icon('refresh') + ' Clear &amp; start over</button>' : '') + '</h3>' +
      '<div class="colpick">' + YL.COLLECTIONS.map(function (c) {
        var on = box.collection === c.id && YL.collectionCups(c, box.size).join() === box.cups.join();
        return '<button type="button" class="colpick__btn' + (on ? ' is-on' : '') + '" data-use-col="' + c.id + '" aria-pressed="' + on + '">' +
          (on ? '<span class="colpick__tick">' + YL.icon('check') + '</span>' : '') +
          '<span class="colpick__dots" style="grid-template-columns:repeat(' + size().cols + ',12px)">' + dots(c) + '</span>' +
          '<b>' + esc(c.name) + '</b><small>' + (on ? 'In your box' : esc(c.tag)) + '</small></button>';
      }).join('') + '</div>' +
      '<h3 class="sub">Or choose cup by cup</h3>' +
      cupsStatus() +
      '<div class="filters" role="group" aria-label="Candy type">' + YL.TYPES.map(function (t) {
        return '<button type="button" class="chip' + (filter.type === t.id ? ' is-on' : '') + '" data-type="' + t.id + '">' + t.name + '</button>';
      }).join('') + '</div>' +
      '<div class="swatches" role="group" aria-label="Colour">' +
      '<span class="swatches__label">Colour</span>' +
      YL.COLORS.map(function (c) {
        var on = filter.color === c.id;
        return '<button type="button" class="swatch' + (on ? ' is-on' : '') + '" data-color="' + c.id + '" title="' + c.name + '" ' +
          'aria-label="' + c.name + '" aria-pressed="' + on + '" style="background:' + c.hex + '"></button>';
      }).join('') +
      (filter.color ? '<button type="button" class="link-btn" data-color="">Any colour</button>' : '') +
      '</div>' +
      '<div class="diets" role="group" aria-label="Dietary">' +
      '<span class="swatches__label">Dietary</span>' +
      YL.DIETS.map(function (d) {
        var on = filter.diets.indexOf(d.id) > -1;
        return '<button type="button" class="chip chip--diet' + (on ? ' is-on' : '') + '" data-diet="' + d.id + '" aria-pressed="' + on + '">' +
          (on ? YL.icon('check') + ' ' : '') + d.name + '</button>';
      }).join('') +
      '<small class="muted">Packed in a room that also handles nuts — check the label for serious allergies.</small>' +
      '</div>' +
      '<div class="candies">' + candyCards() + '</div>';
  }

  /* what happens when they tap a candy next — said out loud, because
     after a ready box every cup is full and "nothing happens" reads as broken */
  function cupsStatus() {
    var n = size().cups;
    if (selected != null) {
      return '<p class="cupnote cupnote--on">' + YL.icon('arrow') + '<span>Swapping <b>cup ' + (selected + 1) + '</b>' +
        (box.cups[selected] ? ' (' + esc(YL.getCandy(box.cups[selected]).label) + ')' : '') +
        ' — tap any candy below. <button type="button" class="link-btn" data-unselect>Cancel</button></span></p>';
    }
    if (YL.boxComplete(box)) {
      return '<p class="cupnote">' + YL.icon('check') + '<span>All ' + n + ' cups are full. Tap a candy below to <b>swap it in</b>, ' +
        'tap a cup in the box to pick which one, or <button type="button" class="link-btn" data-clear-cups>empty all cups</button>.</span></p>';
    }
    return '<p class="cupnote">' + YL.icon('plus') + '<span>Next candy goes into <b>cup ' + (box.cups.indexOf(null) + 1) + '</b>. Tap a cup in the box to choose another.</span></p>';
  }

  /* the box is full and no cup is picked: ask which one gives way */
  function openReplace(id) {
    var c = YL.getCandy(id);
    var el = document.createElement('div');
    el.className = 'modal is-on';
    el.innerHTML = '<div class="modal__box" role="dialog" aria-modal="true" aria-label="Which cup should ' + esc(c.label) + ' replace?">' +
      '<button type="button" class="modal__close" data-close aria-label="Close">' + YL.icon('x') + '</button>' +
      '<span class="eyebrow">Your box is full</span><h3 class="modal__title">Which cup should ' + esc(c.label) + ' replace?</h3>' +
      '<div class="rpick" style="grid-template-columns:repeat(' + size().cols + ',1fr)">' + box.cups.map(function (cid, i) {
        var k = YL.getCandy(cid);
        return '<button type="button" class="rpick__btn" data-repl="' + i + '">' +
          '<span class="rpick__art">' + (k ? YL.candyTile(k, { px: 240, density: 3 }) : '') + '</span>' +
          '<b>Cup ' + (i + 1) + '</b><small>' + (k ? esc(k.label) : 'empty') + '</small></button>';
      }).join('') + '</div>' +
      '<p class="muted small" style="margin-top:12px">Or <button type="button" class="link-btn" data-close data-clear-cups>empty all cups</button> and start over.</p></div>';
    root.appendChild(el);
    document.body.classList.add('modal-open');
    function close() { document.removeEventListener('keydown', onKey); el.remove(); document.body.classList.remove('modal-open'); }
    function onKey(e) { if (e.key === 'Escape') close(); }
    document.addEventListener('keydown', onKey);
    el.addEventListener('click', function (e) {
      var r = e.target.closest('[data-repl]');
      if (r) {
        e.stopPropagation();
        close();
        selected = parseInt(r.getAttribute('data-repl'), 10);
        putCandy(id);
        return;
      }
      if (e.target === el || e.target.closest('[data-close]')) { close(); }
    });
  }

  function target() {
    if (selected != null) return selected;
    var i = box.cups.indexOf(null);
    return i < 0 ? null : i;
  }

  function candyCards() {
    var tiles = YL.candyTiles(filter.type, filter.color, filter.diets);
    if (!tiles.length) return '<p class="muted">Nothing matches those filters yet — try clearing a colour or a dietary chip.</p>';
    var t = target();
    var addLabel = t == null ? 'Swap into a cup' : 'Add to cup ' + (t + 1);
    return tiles.map(function (tile) {
      if (tile.type === 'group') {
        var g = tile.group;
        return '<article class="candy candy--group">' +
          '<button type="button" class="candy__art" data-group="' + g.id + '" aria-label="' + esc(g.name) + ' — choose a colour">' +
          YL.groupTile(g, tile.members) + '</button>' +
          '<div class="candy__body"><span class="candy__brand">' + esc(g.brand) + ' · ' + tile.members.length + ' colours</span>' +
          '<b>' + esc(g.name) + '</b><p>' + esc(g.about) + '</p>' +
          '<button type="button" class="btn btn--line btn--sm" data-group="' + g.id + '">' + esc(g.pick) + '</button></div></article>';
      }
      var c = tile.candy;
      var inBox = box.cups.filter(function (id) { return id === c.id; }).length;
      return '<article class="candy' + (inBox ? ' is-in' : '') + '">' +
        (c.tag ? '<span class="candy__tag">' + esc(c.tag) + '</span>' : '') +
        (inBox ? '<span class="candy__count">' + inBox + '× in box</span>' : '') +
        '<button type="button" class="candy__art" data-add="' + c.id + '" aria-label="' + esc(addLabel + ': ' + c.name) + '">' +
        YL.candyTile(c) + '</button>' +
        '<div class="candy__body"><span class="candy__brand">' + esc(c.brand) + (c.nuts ? ' · contains nuts' : '') + '</span>' +
        '<b>' + esc(c.name) + '</b><p>' + esc(c.about) + '</p>' +
        '<button type="button" class="btn btn--line btn--sm" data-add="' + c.id + '">' +
        YL.icon('plus') + ' ' + addLabel + '</button></div></article>';
    }).join('');
  }

  function putCandy(id) {
    var t = target();
    if (t == null) { openReplace(id); return; }
    box.cups[t] = id;
    selected = null;
    save();
    YL.trackStep && YL.trackStep('cup', { candy: id, cup: t + 1 });
    var c = YL.getCandy(id);
    if (YL.boxComplete(box)) YL.toast('All ' + size().cups + ' cups are full. Next: the lid.');
    else YL.toast(c.label + ' in cup ' + (t + 1));
    render();
  }

  function openGroup(id) {
    var g = YL.getGroup(id);
    var members = YL.groupMembers(id);
    var el = document.createElement('div');
    el.className = 'modal is-on';
    el.innerHTML = '<div class="modal__box" role="dialog" aria-modal="true" aria-label="' + esc(g.name) + '">' +
      '<button type="button" class="modal__close" data-close aria-label="Close">' + YL.icon('x') + '</button>' +
      '<span class="eyebrow">' + esc(g.brand) + '</span><h3 class="modal__title">' + esc(g.name) + '</h3>' +
      '<p class="muted">' + esc(g.about) + '</p>' +
      '<div class="gpick">' + members.map(function (c) {
        return '<button type="button" class="gpick__btn" data-pick="' + c.id + '">' +
          '<span class="gpick__art">' + YL.candyTile(c, { px: 280, density: 4 }) + '</span>' +
          '<i style="background:' + c.swatch + '"></i><b>' + esc(c.label) + '</b></button>';
      }).join('') + '</div></div>';
    /* inside the builder, not <body>, so a theme's scoped styles still reach it */
    root.appendChild(el);
    document.body.classList.add('modal-open');
    var first = el.querySelector('[data-pick]');
    if (first) first.focus();

    function close() {
      document.removeEventListener('keydown', onKey);
      el.remove();
      document.body.classList.remove('modal-open');
    }
    function onKey(e) { if (e.key === 'Escape') close(); }
    document.addEventListener('keydown', onKey);
    el.addEventListener('click', function (e) {
      if (e.target === el || e.target.closest('[data-close]')) { close(); return; }
      var b = e.target.closest('[data-pick]');
      if (b) { close(); putCandy(b.getAttribute('data-pick')); }
    });
  }

  function useCollection(id) {
    var col = YL.getCollection(id);
    if (!col) return;
    var keep = { photos: box.photos, captions: box.captions, extras: box.extras, card: box.card };
    box = YL.boxFromCollection(col, box.occasion, box.lid, box.size);
    box.photos = keep.photos; box.captions = keep.captions; box.extras = keep.extras; box.card = keep.card;
    selected = null;
    save();
    YL.trackViewBox && YL.trackViewBox(col);
    YL.toast(col.name + ' is in your box — swap any cup you like.');
    render();
  }

  /* ---------------------------------------------------------------
     SECTION 3 — LID & PHOTOS
     The showpiece. Each option carries a picture of that exact lid,
     so the choice is between three looks, not three lines of text.
     Their own photos lead, carry the badge and get the biggest card;
     the other two are there so nobody feels cornered.
     --------------------------------------------------------------- */
  function occasionPicker() {
    var cur = box.occasion || 'just-because';
    return '<h3 class="sub">Who’s it for?</h3>' +
      '<div class="occ-grid">' + YL.OCCASIONS.map(function (o) {
        var on = cur === o.id;
        return '<button type="button" class="occ' + (on ? ' is-on' : '') + '" data-occ="' + o.id + '" aria-pressed="' + on + '">' +
          '<span class="occ__ico">' + YL.icon(o.icon) + '</span><b>' + o.name + '</b></button>';
      }).join('') + '</div>' +
      '<p class="muted small occ-note">Sets the words on the lid — <b>“' + esc(YL.getOccasion(cur).headline) + '”</b> — and the photos we pick if you use ours.</p>';
  }

  function lidPreview(mode) {
    var b = JSON.parse(JSON.stringify(box));
    b.lid = mode;
    if (mode === 'own' && b.extras.indexOf('photos') < 0) b.extras.push('photos');
    return YL.giftBox(b, { lidOnly: true, compact: true });
  }

  function stepLid() {
    var occ = YL.getOccasion(box.occasion) || YL.OCCASIONS[0];
    var photoExtra = YL.getExtra('photos');
    var lid = YL.boxLid(box);
    var mode = box.lid;
    function opt(id, cls, title, text, price, badge) {
      var on = mode === id;
      return '<button type="button" class="lidopt ' + cls + (on ? ' is-on' : '') + '" data-lid="' + id + '" aria-pressed="' + on + '">' +
        '<span class="lidopt__art">' + lidPreview(id) + '</span>' +
        '<span class="lidopt__body"><span class="lidopt__radio" aria-hidden="true"></span>' +
        (badge ? '<span class="lidopt__badge">' + badge + '</span>' : '') +
        '<b>' + title + '</b><small>' + text + '</small><span class="lidopt__price">' + price + '</span></span></button>';
    }
    return head('The lid — the best part', 'When they open the box, the first thing they see is two photos inside the lid. Choose how yours looks.') +
      /* the real thing, so nobody has to imagine what "photos in the lid" means */
      '<figure class="real"><img src="' + YL.img('assets/img/lid-real.webp') + '" width="700" height="450" alt="A real Yummyland lid: two polaroid photos taped inside, above the cups" loading="lazy">' +
      '<figcaption><b>This is how it arrives.</b> Two polaroids, printed and taped inside the lid — yours, or ours for the occasion.</figcaption></figure>' +
      occasionPicker() +
      '<h3 class="sub">Photos inside the lid</h3>' +
      '<div class="lidopts">' +
      opt('own', 'lidopt--main', 'Your own photos', 'Upload two photos — we print them as polaroids and set them in the lid. This is what makes it their gift.',
        '+' + YL.money(photoExtra.price), '♥ Most loved') +
      opt('ours', '', 'Our photos for ' + esc(occ.name), 'We pick two photos that match the occasion.', 'Included') +
      opt('none', '', 'No photos', 'Just the printed lid and message.', 'Included') +
      '</div>' +
      (mode === 'own' ? '<h3 class="sub">Upload your two photos</h3>' + uploads() : '') +
      (mode && mode !== 'none'
        ? '<h3 class="sub">Words under the photos <span class="muted">(optional)</span></h3>' +
          '<div class="fields fields--2">' +
          field('cap0', 'First photo', lid.captions[0], 22) +
          field('cap1', 'Second photo', lid.captions[1], 22) + '</div>'
        : '');
  }

  function uploads() {
    return '<div class="uploads">' + [0, 1].map(function (i) {
      var p = box.photos[i];
      return '<label class="upload' + (p ? ' has-photo' : '') + '">' +
        '<input type="file" accept="image/*" data-upload="' + i + '" class="sr-only">' +
        (p ? '<img src="' + p.src + '" alt="Your photo ' + (i + 1) + '">' +
          '<span class="upload__change">' + YL.icon('edit') + ' Replace</span>'
          : '<span class="upload__empty">' + YL.icon('upload') + '<b>Photo ' + (i + 1) + '</b><small>JPG or PNG from your phone</small></span>') +
        '</label>';
    }).join('') + '</div>' +
      '<p class="muted small">Faces near the middle work best — we crop to the polaroid window. Photos are only used to print your box.</p>';
  }

  /* Phone photos are 3–12 MB; the lid window is a few inches wide. Scale
     to 900 px and re-encode, which keeps the print sharp and the file
     small enough to live in the cart. */
  function readPhoto(file, done) {
    if (!file || !/^image\//.test(file.type)) { YL.toast('That file is not an image.'); return; }
    var reader = new FileReader();
    reader.onload = function () {
      var img = new Image();
      img.onload = function () {
        var max = 900, w = img.naturalWidth, h = img.naturalHeight;
        var k = Math.min(1, max / Math.max(w, h));
        var cv = document.createElement('canvas');
        cv.width = Math.round(w * k); cv.height = Math.round(h * k);
        cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
        done(cv.toDataURL('image/jpeg', 0.84));
      };
      img.onerror = function () { YL.toast('We could not read that photo — try a JPG or PNG.'); };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  }

  /* ---------------------------------------------------------------
     SECTION 4 — EXTRAS, SUMMARY, ADD TO CART
     --------------------------------------------------------------- */
  function stepFinish() {
    var wrap = YL.getExtra('wrap'), card = YL.getExtra('card');
    var hasWrap = box.extras.indexOf('wrap') > -1, hasCard = box.extras.indexOf('card') > -1;
    var p = YL.boxPrice(box);
    var block = blocker();
    return head('Extras & checkout', 'Add a finishing touch if you like, check your box and add it to the cart.') +
      (box.lid !== 'own'
        ? '<div class="upsell"><span class="upsell__art">' + lidPreview('own') + '</span>' +
          '<div class="upsell__body"><strong class="upsell__title">Put your own photos in the lid?</strong>' +
          '<span class="upsell__text">It is the part people remember. Two photos, printed and set inside — ' +
          YL.money(YL.getExtra('photos').price) + '.</span>' +
          '<button type="button" class="btn btn--sm btn--gold" data-lid="own" data-go-lid>' + YL.icon('camera') + ' Add my photos</button></div></div>'
        : '') +
      '<div class="touches">' + touch(wrap, hasWrap) + touch(card, hasCard) + '</div>' +
      (hasCard
        ? '<div class="cardform"><div class="fields fields--2">' +
          field('card-to', 'To', box.card.to, 40) + field('card-from', 'From', box.card.from, 40) + '</div>' +
          '<label class="field"><span>Message</span><textarea id="card-msg" maxlength="240" rows="3" ' +
          'placeholder="Happy birthday, you sweet thing…">' + esc(box.card.message) + '</textarea>' +
          '<small class="field__count" id="card-count">' + box.card.message.length + ' / 240</small></label></div>'
        : '') +
      '<h3 class="sub">Your box</h3>' +
      '<ol class="review__cups">' + box.cups.map(function (id, i) {
        var c = id && YL.getCandy(id);
        return '<li>' + (c ? YL.candyDot(c) + '<span>' + esc(c.name) + '</span>'
          : '<span class="muted">Cup ' + (i + 1) + ' is empty</span>') + '</li>';
      }).join('') + '</ol>' +
      '<div class="lines">' +
      line(size().name + ' · ' + size().cups + ' cups', YL.money(p.base)) +
      box.extras.map(function (id) { var e = YL.getExtra(id); return line(e.name, YL.money(e.price)); }).join('') +
      line('Shipping', 'Free') +
      '<div class="line line--total"><span>Total</span><b>' + YL.money(p.total) + '</b></div></div>' +
      (block ? '<div class="alert">' + esc(block.text) + ' <button type="button" class="link-btn" data-go="' + block.step + '">Fix it</button></div>' : '') +
      '<div class="review__cta"><button type="button" class="btn btn--lg" data-add-cart' + (block ? ' disabled' : '') + '>' +
      YL.icon('cart') + ' Add to cart · ' + YL.money(p.total) + '</button></div>' +
      '<ul class="included">' + YL.INCLUDED.map(function (t) { return '<li>' + YL.icon('check') + t + '</li>'; }).join('') + '</ul>';
  }

  function touch(e, on) {
    return '<button type="button" class="touch' + (on ? ' is-on' : '') + '" data-extra="' + e.id + '" aria-pressed="' + on + '">' +
      (e.img ? '<span class="touch__img"><img src="' + YL.img(e.img) + '" alt="" loading="lazy"></span>' : '') +
      '<span class="touch__body"><span class="touch__ico">' + YL.icon(e.icon) + '</span>' +
      '<b>' + esc(e.name) + '</b><small>' + esc(e.desc) + '</small>' +
      '<span class="touch__price">' + (on ? YL.icon('check') + ' Added · ' : '+ ') + YL.money(e.price) + '</span></span></button>';
  }

  function line(l, v) { return '<div class="line"><span>' + esc(l) + '</span><b>' + v + '</b></div>'; }
  function head(title, text) {
    return '<h2 class="bstep__title">' + title + '</h2><p class="bstep__lede">' + text + '</p>';
  }
  function field(id, label, value, max) {
    return '<label class="field"><span>' + label + '</span><input type="text" id="' + id + '" maxlength="' + max + '" value="' + esc(value) + '"></label>';
  }

  /* ---------------------------------------------------------------
     RENDER — every section at once, in reading order
     --------------------------------------------------------------- */
  var BODY = { size: stepSize, cups: stepCups, lid: stepLid, finish: stepFinish };

  function renderFlow() {
    $('#b-step').innerHTML = STEPS.map(function (s, i) {
      var next = STEPS[i + 1];
      return '<section class="bsec" id="bs-' + s.id + '" data-sec="' + s.id + '">' +
        '<span class="bsec__n">Step ' + (i + 1) + ' of ' + STEPS.length + '</span>' +
        BODY[s.id]() +
        (next ? '<div class="bnav"><button type="button" class="btn" data-go="' + next.id + '">Next: ' + next.name + ' ' + YL.icon('arrow') + '</button></div>' : '') +
        '</section>';
    }).join('');
    watchSections();
  }

  function render() {
    renderSteps();
    renderPreview();
    renderFlow();
  }

  /* the step bar lights the section that fills the top of the screen */
  function watchSections() {
    if (spy) spy.disconnect();
    if (!('IntersectionObserver' in window)) return;
    spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { active = en.target.getAttribute('data-sec'); renderSteps(); }
      });
    }, { rootMargin: '-40% 0px -55% 0px', threshold: 0 });
    $$('.bsec', root).forEach(function (el) { spy.observe(el); });
  }

  function go(id) {
    var el = $('#bs-' + id);
    if (!el) return;
    active = id;
    renderSteps();
    /* clear whatever is stuck to the top: the step bar, and on a phone
       the preview strip under it */
    var bar = $('#b-steps'), prev = $('#b-preview');
    var offset = Math.max(bar ? bar.getBoundingClientRect().bottom : 0,
      prev && getComputedStyle(prev).position === 'sticky' ? prev.getBoundingClientRect().bottom : 0) + 16;
    window.scrollTo({ top: el.getBoundingClientRect().top + window.pageYOffset - offset, behavior: 'smooth' });
    YL.trackStep && YL.trackStep(id);
  }

  /* ---------------------------------------------------------------
     EVENTS — one delegated listener for the whole builder
     --------------------------------------------------------------- */
  function bind() {
    root.addEventListener('click', function (e) {
      var t = e.target.closest('button, [data-go], [data-peek], [data-cup]');
      if (!t || !root.contains(t)) return;
      var d = t.dataset;

      if (t.hasAttribute('data-peek')) { peekOpen = !peekOpen; renderPreview(); return; }
      /* any choice below closes the phone peek so the page does not jump */
      if (peekOpen && !t.closest('.bprev')) { peekOpen = false; }
      if (d.go) { go(d.go); return; }

      if (d.size) {
        if (box.size !== d.size) {
          YL.resizeBox(box, d.size);
          selected = null;
          save();
          YL.trackStep && YL.trackStep('size', { size: d.size });
          render();
        }
        return;
      }
      if (d.occ) {
        box.occasion = d.occ;
        box.captions = null;
        save();
        YL.trackStep && YL.trackStep('occasion', { occasion: d.occ });
        render();
        return;
      }
      if (d.useCol) {
        var cur = YL.getCollection(d.useCol);
        if (box.collection === d.useCol && cur && YL.collectionCups(cur, box.size).join() === box.cups.join()) {
          box.cups = box.cups.map(function () { return null; }); box.collection = null; selected = null;
          save(); render(); YL.toast(cur.name + ' removed — cups are empty again.');
          return;
        }
        useCollection(d.useCol); return;
      }

      if (d.cup != null) {
        var i = parseInt(d.cup, 10);
        selected = selected === i ? null : i;
        if (!box.cups[i]) selected = i;
        view = 'inside';
        render();
        /* the candy is where the swap happens, so take them there */
        if (active !== 'cups') go('cups');
        return;
      }
      if (d.emptyCup != null) {
        box.cups[parseInt(d.emptyCup, 10)] = null;
        selected = parseInt(d.emptyCup, 10);
        save(); render();
        return;
      }
      if (t.hasAttribute('data-clear-cups')) {
        box.cups = box.cups.map(function () { return null; });
        box.collection = null; selected = null;
        save(); render();
        YL.toast('Cups emptied — pick a ready box or fill them one by one.');
        return;
      }
      if (t.hasAttribute('data-unselect')) { selected = null; render(); return; }
      if (d.type) { filter.type = d.type; render(); return; }
      if (d.color != null) { filter.color = d.color && filter.color !== d.color ? d.color : null; render(); return; }
      if (d.diet) {
        var di = filter.diets.indexOf(d.diet);
        if (di > -1) filter.diets.splice(di, 1); else filter.diets.push(d.diet);
        render(); return;
      }
      if (d.add) { putCandy(d.add); return; }
      if (d.group) { openGroup(d.group); return; }

      if (d.view) { view = d.view; renderPreview(); return; }
      if (d.lid) {
        box.lid = d.lid;
        var i2 = box.extras.indexOf('photos');
        if (d.lid === 'own' && i2 < 0) box.extras.push('photos');
        if (d.lid !== 'own' && i2 > -1) box.extras.splice(i2, 1);
        view = 'inside';
        save();
        YL.trackStep && YL.trackStep('lid', { lid: d.lid });
        render();
        if (t.hasAttribute('data-go-lid')) go('lid');
        return;
      }
      if (d.extra) {
        var k = box.extras.indexOf(d.extra);
        if (k > -1) box.extras.splice(k, 1); else box.extras.push(d.extra);
        /* show them the box as it will arrive, ribbon and card on */
        view = 'outside';
        save(); render();
        return;
      }
      if (t.hasAttribute('data-add-cart')) {
        if (blocker()) return;
        YL.addToCart(box, 1);
        YL.trackAdd && YL.trackAdd(box);
        YL.toast('Your gift box is in the cart.');
        if (!YL.cartAdapter) setTimeout(function () { window.location.href = YL.PATHS.cart; }, 700);
      }
    });

    root.addEventListener('change', function (e) {
      var up = e.target.getAttribute('data-upload');
      if (up == null || !e.target.files[0]) return;
      readPhoto(e.target.files[0], function (src) {
        box.photos[parseInt(up, 10)] = { src: src };
        box.lid = 'own';
        if (box.extras.indexOf('photos') < 0) box.extras.push('photos');
        view = 'inside';
        save(); render();
      });
    });

    root.addEventListener('input', function (e) {
      var id = e.target.id;
      if (id === 'cap0' || id === 'cap1') {
        var lid = YL.boxLid(box);
        box.captions = [lid.captions[0], lid.captions[1]];
        box.captions[id === 'cap0' ? 0 : 1] = e.target.value;
      } else if (id === 'card-to') box.card.to = e.target.value;
      else if (id === 'card-from') box.card.from = e.target.value;
      else if (id === 'card-msg') {
        box.card.message = e.target.value;
        var cnt = $('#card-count'); if (cnt) cnt.textContent = e.target.value.length + ' / 240';
      } else return;
      save();
      /* redraw the preview and step bar, never the form being typed in */
      renderPreview();
      renderSteps();
    });
  }

  /* ---------------------------------------------------------------
     INIT
     --------------------------------------------------------------- */
  YL.initBuilder = function () {
    root = $('#builder');
    if (!root) return;
    box = YL.getDraft();

    /* deep links: ?collection=rainbow-row  ?occasion=wedding  ?size=large */
    var q = new URLSearchParams(window.location.search);
    var occ = q.get('occasion'), col = q.get('collection'), sz = q.get('size');
    if (sz && YL.SIZES.some(function (s) { return s.id === sz; })) YL.resizeBox(box, sz);
    if (occ && YL.getOccasion(occ)) box.occasion = occ;
    if (col && YL.getCollection(col)) {
      box = YL.boxFromCollection(YL.getCollection(col), occ || box.occasion, box.lid, box.size);
    }
    save();

    bind();
    render();
    if (col) setTimeout(function () { go('cups'); }, 60);
  };
})(window.YL);
