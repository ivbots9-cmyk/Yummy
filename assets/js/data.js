/* =========================================================
   Yummyland — catalogue data
   Prices in USD.

   One product in three sizes: the Ruby Gift Box. A rigid burgundy box
   with a tray of 4, 8 or 12 sealed clear cups and a printed lid that
   carries two photos. The customer picks a size, fills the cups, chooses
   whose photos go on the lid and adds finishing touches. That is the
   whole product.

   Everything a customer can change lives in this file: the box, the
   candy range, the occasions and their lid designs, the ready-made
   collections and the paid add-ons. The pages never hard-code any of it.
   ========================================================= */
window.YL = window.YL || {};

(function (YL) {
  'use strict';

  /* ---------------------------------------------------------------
     THE BOXES
     ---------------------------------------------------------------
     Three sizes of the same burgundy gift box, all with the printed lid
     and the two polaroids. The cup tray is what changes: 4, 8 or 12
     sealed cups. Medium is the one we lead with.

     Economics (conservative, candy at bulk shelf price ~$11/lb, cups
     ~6 oz): candy ≈ $4/cup, box + tray + lid print + card ≈ $6–10.
        small   4 cups  ≈ $16 candy + $6   →  $32.99
        medium  8 cups  ≈ $33 candy + $8   →  $54.99
        large  12 cups  ≈ $50 candy + $10  →  $79.99
     Paid add-ons are almost pure margin.

     `dims` are working sizes for the listing — confirm against the
     boxes you order. `cupOz` is the fill weight of one cup.
     --------------------------------------------------------------- */
  YL.SIZES = [
    { id: 'small', name: 'The Little Box', short: 'Little', cups: 4, cols: 2, price: 32.99, serves: 'Serves 1–2',
      dims: '7 × 7 × 3.75 in', sku: 'YL-BOX-SMALL', blurb: 'Four favourites. A sweet hello.' },
    { id: 'medium', name: 'The Signature Box', short: 'Signature', cups: 8, cols: 4, price: 54.99, serves: 'Serves 3–5',
      dims: '12.75 × 6.5 × 3.75 in', sku: 'YL-BOX-MEDIUM', blurb: 'Eight cups — the box in all our photos.', popular: true },
    { id: 'large', name: 'The Grand Box', short: 'Grand', cups: 12, cols: 4, price: 79.99, serves: 'Serves 6–10',
      dims: '12.75 × 9.5 × 3.75 in', sku: 'YL-BOX-LARGE', blurb: 'Twelve cups for a table, a team or a big thank-you.' }
  ];
  YL.CUP_OZ = 6;
  YL.DEFAULT_SIZE = 'medium';
  YL.getSize = function (id) {
    return YL.SIZES.filter(function (s) { return s.id === id; })[0] || YL.SIZES[1];
  };

  /* the family name, shared by every size */
  YL.BOX = {
    name: 'Ruby Gift Box',
    photo: 'assets/img/box-open.webp',
    closed: 'assets/img/box-closed.webp'
  };

  /* oz -> "2 lb 4 oz" / "12 oz" */
  YL.weightLabel = function (oz) {
    if (oz < 16) return oz + ' oz';
    var lb = Math.floor(oz / 16), rest = oz % 16;
    return lb + ' lb' + (rest ? ' ' + rest + ' oz' : '');
  };

  /* Two filter rows in the builder. Type is what people ask for first;
     colour is how they build a box that looks designed — a red half and
     a blue half, a rainbow row, all pink for a baby girl. */
  YL.TYPES = [
    { id: 'all', name: 'All' },
    { id: 'gummies', name: 'Gummies' },
    { id: 'sour', name: 'Sour' },
    { id: 'chocolate', name: 'Chocolate' },
    { id: 'hard', name: 'Hard candy' }
  ];

  /* Dietary chips. Only facts we can state about the recipe; the site
     always adds "check the label" beside them. */
  YL.DIETS = [
    { id: 'nut-free', name: 'Nut-free' },
    { id: 'gluten-free', name: 'Gluten-free' },
    { id: 'dairy-free', name: 'Dairy-free' }
  ];

  YL.COLORS = [
    { id: 'red', name: 'Red', hex: '#c8102e' },
    { id: 'pink', name: 'Pink', hex: '#f28bb0' },
    { id: 'orange', name: 'Orange', hex: '#f08a24' },
    { id: 'yellow', name: 'Yellow', hex: '#f4c430' },
    { id: 'green', name: 'Green', hex: '#4caf50' },
    { id: 'blue', name: 'Blue', hex: '#2f7fd6' },
    { id: 'purple', name: 'Purple', hex: '#7b4bb3' },
    { id: 'white', name: 'White', hex: '#f6efe4' },
    { id: 'brown', name: 'Chocolate', hex: '#5a3521' },
    { id: 'rainbow', name: 'Rainbow', hex: 'conic-gradient(#e53935,#fb8c00,#fdd835,#43a047,#1e88e5,#8e24aa,#e53935)' }
  ];

  /* recipe shorthand for the drawn fallback art */
  function rc(shape) {
    var cols = Array.prototype.slice.call(arguments, 1);
    return cols.map(function (c) {
      var col = typeof c === 'string' ? { a: c } : c;
      return { shape: shape, colors: col };
    });
  }
  function sour(list) { list.forEach(function (r) { r.sour = true; }); return list; }

  var CDN = 'https://cdn.shopify.com/s/files/1/0665/5747/7161/files/';

  /* ---------------------------------------------------------------
     THE CANDY RANGE
     ---------------------------------------------------------------
     Order is the order on the wall: our gummies first — that is the
     line a premium box is built on — then our chocolate, then
     a short list of other favourites and old-fashioned hard candy.

     Fields
       brand    shown on the card. Our gummies and chocolate are sold as
                Yummyland; `maker` keeps the supplier for ordering only and
                is never printed anywhere on the site.
       diet     what we can say plainly about the pack, for the dietary
                filter: 'nut-free' (no peanuts or tree nuts in the recipe),
                'gluten-free', 'dairy-free'. Anything with nuts gets `nuts`.
                Always paired on the site with "check the label".
       type     one of YL.TYPES (sour candy is also a gummy: `types`)
       colors   what the cup looks like, for the colour filter
       label    the short name printed on the cup sticker
       swatch   sticker / fallback colour
       img      product photo (Shopify CDN, or a local file for the
                studio renders we made for chocolate and hard candy).
                Empty = the card draws the candy instead.
       group    'bears' | 'jolly' — single-colour variants that share
                one tile and open a colour picker
       nuts     contains peanuts / tree nuts (shown on the card)
     --------------------------------------------------------------- */
  YL.CANDIES = [
    /* ================= gummies (house line) ================= */
    {
      id: 'gummy-bears-12', name: '12 Flavor Gummi Bears', label: 'Gummi Bears', brand: 'Yummyland', maker: 'Albanese',
      types: ['gummies'], diet: ['nut-free', 'gluten-free', 'dairy-free'], colors: ['rainbow'], swatch: '#e8a33d', tag: 'Bestseller',
      handle: '12-flavors-assorted-gummy-bears-bulk-candy-bag-soft-chewy-fruity-gummies-colorful-party-snack-bulk-candy-for-sharing',
      img: CDN + '12_Flavor_Bears.webp',
      about: 'The bear that made us — twelve real-fruit flavours and a soft, clean chew.',
      recipe: rc('bear', '#e53935', '#fdd835', '#43a047', '#1e88e5', '#fb8c00', '#8e24aa')
    },
    {
      id: 'peach-rings', name: 'Gummi Peach Rings', label: 'Peach Rings', brand: 'Yummyland', maker: 'Albanese',
      types: ['gummies'], diet: ['nut-free', 'gluten-free', 'dairy-free'], colors: ['orange', 'yellow'], swatch: '#f6a15b', tag: 'Fan favourite',
      handle: 'gummi-peach-rings', img: CDN + '1_e66c821c-ebb6-4b66-87b8-d49dfab58255_1.jpg',
      about: 'Soft peach rings in a fine sugar coat. Sunset-coloured, so they light up any cup.',
      recipe: rc('ring', '#ffb26b', '#ff8f6b', '#ffd08a')
    },
    {
      id: 'gummy-worms', name: 'Large Gummi Worms', label: 'Gummi Worms', brand: 'Yummyland', maker: 'Albanese',
      types: ['gummies'], diet: ['nut-free', 'gluten-free', 'dairy-free'], colors: ['rainbow'], swatch: '#f1c232',
      handle: 'large-assorted-fruit-gummi-worms-4', img: CDN + '50102_1.jpg',
      about: 'Four-inch two-tone worms in assorted fruit flavours.',
      recipe: rc('worm', { a: '#e53935', b: '#fdd835' }, { a: '#43a047', b: '#fb8c00' }, { a: '#1e88e5', b: '#f06292' })
    },
    {
      id: 'worm-mini', name: 'Mini Gummi Worms', label: 'Mini Worms', brand: 'Yummyland', maker: 'Albanese',
      types: ['gummies'], diet: ['nut-free', 'gluten-free', 'dairy-free'], colors: ['rainbow'], swatch: '#f7b733',
      handle: 'mini-assorted-fruit-gummi-worms-2', img: CDN + '50137_1.png',
      about: 'Two-inch worms — more pieces per cup, easier to share.',
      recipe: rc('worm', { a: '#e53935', b: '#fdd835' }, { a: '#43a047', b: '#fb8c00' })
    },
    {
      id: 'gummy-sharks', name: 'Blue Raspberry Sharks', label: 'Blue Sharks', brand: 'Yummyland', maker: 'Albanese',
      types: ['gummies'], diet: ['nut-free', 'gluten-free', 'dairy-free'], colors: ['blue', 'white'], swatch: '#3d8fe0',
      handle: 'blue-gummi-sharks', img: CDN + 'medium_1024x1024_28f675f8-8df7-4338-b357-e9bcf72ce661.webp',
      about: 'Blue-raspberry sharks with a white belly. The easiest way to make a cup blue.',
      recipe: rc('shark', { a: '#3d8fe0', b: '#ffffff' }, { a: '#5aa9f0', b: '#f1f6ff' })
    },
    {
      id: 'blue-raspberry-rings', name: 'Blue Raspberry Rings', label: 'Blue Rings', brand: 'Yummyland', maker: 'Albanese',
      types: ['gummies'], diet: ['nut-free', 'gluten-free', 'dairy-free'], colors: ['blue'], swatch: '#2f7fd6',
      handle: 'gummi-blue-raspberry-rings', img: CDN + '2594844-ezgif.com-webp-to-jpg-converter.jpg',
      about: 'Sugar-sanded rings in a deep, glossy blue.',
      recipe: sour(rc('ring', '#2f7fd6', '#4b9be8', '#1f65b8'))
    },
    {
      id: 'watermelon-slices', name: 'Gummi Watermelon Slices', label: 'Watermelon', brand: 'Yummyland', maker: 'Albanese',
      types: ['gummies'], diet: ['nut-free', 'gluten-free', 'dairy-free'], colors: ['red', 'green'], swatch: '#e2475b',
      handle: 'gummi-watermelon-slices', img: CDN + '50456_1.jpg',
      about: 'Little watermelon wedges — red, green rind, sugar sparkle.',
      recipe: rc('slice', { a: '#ff5a6e', b: '#3fbf6a' }, { a: '#ff7384', b: '#2fa85a' })
    },
    {
      id: 'gummy-butterflies', name: 'Mini Gummi Butterflies', label: 'Butterflies', brand: 'Yummyland', maker: 'Albanese',
      types: ['gummies'], diet: ['nut-free', 'gluten-free', 'dairy-free'], colors: ['rainbow', 'pink'], swatch: '#f08cc0',
      handle: 'mini-gummi-butterflies', img: CDN + '50234_1.png',
      about: 'Tiny two-tone butterflies. Pretty enough for a wedding or baby shower cup.',
      recipe: rc('heart', '#f06292', '#ffd54f', '#81c784', '#64b5f6')
    },
    {
      id: 'gummy-frogs', name: 'Gummi Rainforest Frogs', label: 'Frogs', brand: 'Yummyland', maker: 'Albanese',
      types: ['gummies'], diet: ['nut-free', 'gluten-free', 'dairy-free'], colors: ['rainbow', 'green'], swatch: '#6cc06a',
      handle: 'gummi-rainforest-frogs', img: CDN + '50172_1.png',
      about: 'Bright two-tone frogs in assorted fruit flavours.',
      recipe: rc('bean', '#43a047', '#fdd835', '#e53935', '#1e88e5')
    },
    {
      id: 'gummy-berries', name: 'Mixed Gummi Berries', label: 'Sweet Berries', brand: 'Yummyland', maker: 'Albanese',
      types: ['gummies'], diet: ['nut-free', 'gluten-free', 'dairy-free'], colors: ['red', 'purple'], swatch: '#c2185b',
      handle: 'mixed-gummi-berries', img: CDN + '61nqKx8C8jL.jpg',
      about: 'Raspberries and blackberries with a sugared, seedy finish.',
      recipe: rc('ball', '#c2185b', '#6a1b9a', '#e53935')
    },
    {
      id: 'bear-cubs', name: 'Gummi Bear Cubs', label: 'Bear Cubs', brand: 'Yummyland', maker: 'Albanese',
      types: ['gummies'], diet: ['nut-free', 'gluten-free', 'dairy-free'], colors: ['rainbow'], swatch: '#f3a64a',
      handle: '12-flavor-gummi-bear-cubs™', img: CDN + '50235_1.jpg',
      about: 'Mini bears, all twelve flavours. Twice the pieces in the same cup.',
      recipe: rc('bear', '#e53935', '#fdd835', '#43a047', '#1e88e5')
    },
    {
      id: 'bear-natural', name: '5 Natural Flavor Bears', label: 'Natural Bears', brand: 'Yummyland', maker: 'Albanese',
      types: ['gummies'], diet: ['nut-free', 'gluten-free', 'dairy-free'], colors: ['rainbow'], swatch: '#e9a95b',
      handle: '5-natural-flavor-gummi-bears™', img: CDN + '50270_1.jpg',
      about: 'Coloured with fruit and vegetable juice — softer, pastel tones.',
      recipe: rc('bear', '#f28b82', '#fbbc6b', '#fff176', '#aed581', '#ce93d8')
    },
    {
      id: 'worm-natural-mini', name: '5 Natural Flavor Mini Worms', label: 'Natural Worms', brand: 'Yummyland', maker: 'Albanese',
      types: ['gummies'], diet: ['nut-free', 'gluten-free', 'dairy-free'], colors: ['rainbow'], swatch: '#ecb06a',
      handle: '5-natural-flavor-mini-gummi-worms-2', img: CDN + '50271_2.png',
      about: 'Mini worms in soft, naturally coloured pastels.',
      recipe: rc('worm', { a: '#f28b82', b: '#fff176' }, { a: '#aed581', b: '#ce93d8' })
    },

    /* ---- single-colour bears: one tile, a colour picker ---- */
    { id: 'bear-cherry', name: 'Wild Cherry Bears', label: 'Cherry Bears', brand: 'Yummyland', maker: 'Albanese', group: 'bears',
      types: ['gummies'], diet: ['nut-free', 'gluten-free', 'dairy-free'], colors: ['red'], swatch: '#c8102e', handle: 'wild-cherry-gummi-bears', img: CDN + '50107_1.png',
      about: 'All red, all wild cherry.', recipe: rc('bear', '#c8102e', '#e0243f') },
    { id: 'bear-strawberry', name: 'Strawberry Bears', label: 'Strawberry', brand: 'Yummyland', maker: 'Albanese', group: 'bears',
      types: ['gummies'], diet: ['nut-free', 'gluten-free', 'dairy-free'], colors: ['red'], swatch: '#e23a4b', handle: 'strawberry-gummi-bears', img: CDN + '50114_1.png',
      about: 'Ruby-red strawberry bears.', recipe: rc('bear', '#e23a4b', '#f0515f') },
    { id: 'bear-watermelon', name: 'Watermelon Bears', label: 'Watermelon', brand: 'Yummyland', maker: 'Albanese', group: 'bears',
      types: ['gummies'], diet: ['nut-free', 'gluten-free', 'dairy-free'], colors: ['pink'], swatch: '#f06d8a', handle: 'watermelon-gummi-bears', img: CDN + '50188_1.png',
      about: 'Rosy-pink watermelon bears.', recipe: rc('bear', '#f06d8a', '#f58aa2') },
    { id: 'bear-grapefruit', name: 'Pink Grapefruit Bears', label: 'Grapefruit', brand: 'Yummyland', maker: 'Albanese', group: 'bears',
      types: ['gummies'], diet: ['nut-free', 'gluten-free', 'dairy-free'], colors: ['pink'], swatch: '#f5a3b5', handle: 'pink-grapefruit-gummi-bears', img: CDN + '50176_1.png',
      about: 'Soft blush-pink, gently tart.', recipe: rc('bear', '#f5a3b5', '#f8b8c6') },
    { id: 'bear-orange', name: 'Orange Bears', label: 'Orange Bears', brand: 'Yummyland', maker: 'Albanese', group: 'bears',
      types: ['gummies'], diet: ['nut-free', 'gluten-free', 'dairy-free'], colors: ['orange'], swatch: '#f08a24', handle: 'orange-gummi-bears', img: CDN + '50106_1.png',
      about: 'Bright orange, sweet orange.', recipe: rc('bear', '#f08a24', '#f59c3c') },
    { id: 'bear-mango', name: 'Mango Bears', label: 'Mango Bears', brand: 'Yummyland', maker: 'Albanese', group: 'bears',
      types: ['gummies'], diet: ['nut-free', 'gluten-free', 'dairy-free'], colors: ['orange', 'yellow'], swatch: '#f4a62a', handle: 'mango-gummi-bears', img: CDN + '50112_1.png',
      about: 'Golden-orange mango.', recipe: rc('bear', '#f4a62a', '#f7b84a') },
    { id: 'bear-pineapple', name: 'Pineapple Bears', label: 'Pineapple', brand: 'Yummyland', maker: 'Albanese', group: 'bears',
      types: ['gummies'], diet: ['nut-free', 'gluten-free', 'dairy-free'], colors: ['yellow'], swatch: '#f4d03f', handle: 'pineapple-gummi-bears', img: CDN + '50108_1.png',
      about: 'Sunny yellow pineapple.', recipe: rc('bear', '#f4d03f', '#f7dc6f') },
    { id: 'bear-green-apple', name: 'Green Apple Bears', label: 'Green Apple', brand: 'Yummyland', maker: 'Albanese', group: 'bears',
      types: ['gummies'], diet: ['nut-free', 'gluten-free', 'dairy-free'], colors: ['green'], swatch: '#5cb85c', handle: 'green-apple-gummi-bears', img: CDN + '50105_1.png',
      about: 'Crisp green apple.', recipe: rc('bear', '#5cb85c', '#72c472') },
    { id: 'bear-blue-raspberry', name: 'Blue Raspberry Bears', label: 'Blue Bears', brand: 'Yummyland', maker: 'Albanese', group: 'bears',
      types: ['gummies'], diet: ['nut-free', 'gluten-free', 'dairy-free'], colors: ['blue'], swatch: '#2f7fd6', handle: 'blue-raspberry-gummi-bears', img: CDN + '50123_1.png',
      about: 'Deep blue raspberry.', recipe: rc('bear', '#2f7fd6', '#4b93e0') },
    { id: 'bear-grape', name: 'Grape Bears', label: 'Grape Bears', brand: 'Yummyland', maker: 'Albanese', group: 'bears',
      types: ['gummies'], diet: ['nut-free', 'gluten-free', 'dairy-free'], colors: ['purple'], swatch: '#7b4bb3', handle: 'grape-gummi-bears', img: CDN + '50109_1.png',
      about: 'Royal purple grape.', recipe: rc('bear', '#7b4bb3', '#9063c4') },
    { id: 'bear-banana', name: 'Strawberry-Banana Bears', label: 'Pearl Bears', brand: 'Yummyland', maker: 'Albanese', group: 'bears',
      types: ['gummies'], diet: ['nut-free', 'gluten-free', 'dairy-free'], colors: ['white'], swatch: '#f3ead8', handle: 'white-strawberry-banana-gummi-bears', img: CDN + '50180_1.png',
      about: 'Pearly white — the wedding and baby-shower bear.', recipe: rc('bear', '#f3ead8', '#fbf4e6') },

    /* ================= sour ================= */
    {
      id: 'sour-gummy-bears', name: 'Sour Gummi Bears', label: 'Sour Bears', brand: 'Yummyland', maker: 'Albanese',
      types: ['gummies', 'sour'], diet: ['nut-free', 'gluten-free', 'dairy-free'], colors: ['rainbow'], swatch: '#9ccc65',
      handle: 'sour-gummi-bears', img: CDN + '50117_1.jpg',
      about: 'The same soft bear, rolled in sour sugar.',
      recipe: sour(rc('bear', '#e53935', '#fdd835', '#43a047', '#fb8c00'))
    },
    {
      id: 'sour-neon-worms', name: 'Sour Neon Worms', label: 'Sour Worms', brand: 'Yummyland', maker: 'Albanese',
      types: ['gummies', 'sour'], diet: ['nut-free', 'gluten-free', 'dairy-free'], colors: ['rainbow'], swatch: '#b5d334', tag: 'Fan favourite',
      handle: 'sour-large-neon-gummi-worms-4', img: CDN + '50104_1.png',
      about: 'Neon two-tone worms in a sparkling sour coat.',
      recipe: sour(rc('worm', { a: '#ff4fa3', b: '#fff04f' }, { a: '#4fd1ff', b: '#9cff4f' }))
    },
    {
      id: 'worm-sour-mini-neon', name: 'Sour Mini Neon Worms', label: 'Mini Sour Worms', brand: 'Yummyland', maker: 'Albanese',
      types: ['gummies', 'sour'], diet: ['nut-free', 'gluten-free', 'dairy-free'], colors: ['rainbow'], swatch: '#c6e04a',
      handle: 'sour-mini-neon-gummi-worms-2', img: CDN + '50124_1.jpg',
      about: 'Mini neon worms, sour-sanded.',
      recipe: sour(rc('worm', { a: '#ff4fa3', b: '#fff04f' }, { a: '#4fd1ff', b: '#9cff4f' }))
    },
    {
      id: 'worm-large-sour', name: 'Large Sour Fruit Worms', label: 'Sour Fruit Worms', brand: 'Yummyland', maker: 'Albanese',
      types: ['gummies', 'sour'], diet: ['nut-free', 'gluten-free', 'dairy-free'], colors: ['rainbow'], swatch: '#f0b429',
      handle: 'large-sour-assorted-fruit-gummi-worms-4', img: CDN + '50118_1.png',
      about: 'Four-inch fruit worms with a sharp sour finish.',
      recipe: sour(rc('worm', { a: '#e53935', b: '#fdd835' }, { a: '#43a047', b: '#fb8c00' }))
    },

    /* ================= chocolate (house line) =================
       Studio renders until real shots are taken — see assets/js/photos.js. */
    {
      id: 'choc-nonpareils', name: 'Milk Chocolate Nonpareils', label: 'Nonpareils', brand: 'Yummyland', maker: 'Albanese',
      types: ['chocolate'], diet: ['gluten-free'], colors: ['brown', 'white'], swatch: '#5a3521',
      handle: '', img: 'assets/img/candy/choc-nonpareils.webp',
      about: 'Milk chocolate discs under a crunch of white sprinkles.',
      recipe: rc('lentil', '#5a3521', '#6b4028')
    },
    {
      id: 'choc-malt-balls', name: 'Milk Chocolate Malt Balls', label: 'Choco Delights', brand: 'Yummyland', maker: 'Albanese',
      types: ['chocolate'], diet: ['gluten-free'], colors: ['brown'], swatch: '#4e2c18', tag: 'Fan favourite',
      handle: '', img: 'assets/img/candy/choc-malt-balls.webp',
      about: 'Light, crisp malt centres in smooth milk chocolate.',
      recipe: rc('ball', '#4e2c18', '#6b4028', '#5a3521')
    },
    {
      id: 'choc-pretzels', name: 'Milk Chocolate Pretzels', label: 'Choco Pretzels', brand: 'Yummyland', maker: 'Albanese',
      types: ['chocolate'], colors: ['brown'], swatch: '#6b4028',
      handle: '', img: 'assets/img/candy/choc-pretzels.webp',
      about: 'Salty mini pretzels, fully coated in milk chocolate.',
      recipe: rc('pretzel', '#6b4028', '#5a3521')
    },
    {
      id: 'choc-gummi-bears', name: 'Chocolate Covered Gummi Bears', label: 'Choco Bears', brand: 'Yummyland', maker: 'Albanese',
      types: ['chocolate', 'gummies'], diet: ['gluten-free'], colors: ['brown'], swatch: '#5a3521', tag: 'New',
      handle: '', img: 'assets/img/candy/choc-gummi-bears.webp',
      about: 'Our gummi bear inside a milk chocolate shell.',
      recipe: rc('bear', '#5a3521', '#6b4028')
    },
    {
      id: 'choc-peanuts', name: 'Milk Chocolate Peanuts', label: 'Choco Peanuts', brand: 'Yummyland', maker: 'Albanese',
      types: ['chocolate'], colors: ['brown'], swatch: '#6b4028', nuts: true,
      handle: '', img: 'assets/img/candy/choc-peanuts.webp',
      about: 'Roasted peanuts in thick milk chocolate. Contains peanuts.',
      recipe: rc('bean', '#6b4028', '#5a3521')
    },
    {
      id: 'rainbow-bites', name: 'Rainbow Chocolate Bites', label: 'Rainbow Bites', brand: 'Candy-coated',
      types: ['chocolate'], diet: ['gluten-free'], colors: ['rainbow'], swatch: '#e53935',
      handle: '', img: 'assets/img/candy/rainbow-bites.webp',
      about: 'Candy-shelled chocolate beads in every colour. The cup everyone photographs.',
      recipe: rc('ball', '#e53935', '#fdd835', '#43a047', '#1e88e5', '#fb8c00')
    },

    /* ================= more favourites ================= */
    {
      id: 'swedish-fish', name: 'Swedish Fish', label: 'Swedish Fish', brand: 'Swedish Fish',
      types: ['gummies'], diet: ['nut-free', 'gluten-free', 'dairy-free'], colors: ['red'], swatch: '#d62828',
      handle: 'swedish-fish-large-assorted-5lb', img: CDN + '102404_1.jpg',
      about: 'The classic red berry fish.',
      recipe: rc('shark', { a: '#d62828', b: '#e84545' })
    },
    {
      id: 'sour-patch-kids', name: 'Sour Patch Kids', label: 'Sour Patch', brand: 'Sour Patch Kids',
      types: ['gummies', 'sour'], diet: ['nut-free', 'gluten-free', 'dairy-free'], colors: ['rainbow'], swatch: '#f4d03f',
      handle: 'sour-patch-kids-5lb', img: CDN + '102415_1.png',
      about: 'Sour, then sweet. The one nobody needs explained.',
      recipe: sour(rc('bean', '#e53935', '#fdd835', '#43a047', '#1e88e5'))
    },

    /* ================= hard candy ================= */
    {
      id: 'jolly-assorted', name: 'Jolly Rancher Assorted', label: 'Jolly Rancher', brand: 'Jolly Rancher',
      types: ['hard'], diet: ['nut-free', 'gluten-free', 'dairy-free'], colors: ['rainbow'], swatch: '#e0245e',
      handle: 'jolly-rancher-assorted-hard-candy', img: 'https://cdn.shopify.com/s/files/1/0665/5747/7161/products/91HWGWO064L._SL1500.jpg',
      about: 'Five bold fruit flavours, individually wrapped.',
      recipe: rc('wrapped', '#e0245e', '#43a047', '#8e24aa', '#1e88e5', '#fb8c00')
    },
    { id: 'jolly-cherry', name: 'Jolly Rancher Cherry', label: 'Cherry Jolly', brand: 'Jolly Rancher', group: 'jolly',
      types: ['hard'], diet: ['nut-free', 'gluten-free', 'dairy-free'], colors: ['red'], swatch: '#c8102e', handle: 'jolly-rancher-cherry-hard-candy-1', img: CDN + 'JOLLYRANCHER_3.jpg',
      about: 'All cherry, all red.', recipe: rc('wrapped', '#c8102e') },
    { id: 'jolly-watermelon', name: 'Jolly Rancher Watermelon', label: 'Watermelon Jolly', brand: 'Jolly Rancher', group: 'jolly',
      types: ['hard'], diet: ['nut-free', 'gluten-free', 'dairy-free'], colors: ['pink'], swatch: '#f06d8a', handle: 'jolly-rancher-watermelon-hard-candy-1', img: CDN + 'JOLLYRANCHER_5.jpg',
      about: 'All watermelon.', recipe: rc('wrapped', '#f06d8a') },
    { id: 'jolly-green-apple', name: 'Jolly Rancher Green Apple', label: 'Apple Jolly', brand: 'Jolly Rancher', group: 'jolly',
      types: ['hard'], diet: ['nut-free', 'gluten-free', 'dairy-free'], colors: ['green'], swatch: '#43a047', handle: 'jolly-rancher-green-apple-hard-candy-1', img: CDN + 'A1ztBLaihxL._SL1500.jpg',
      about: 'All green apple.', recipe: rc('wrapped', '#43a047') },
    { id: 'jolly-blue-raspberry', name: 'Jolly Rancher Blue Raspberry', label: 'Blue Jolly', brand: 'Jolly Rancher', group: 'jolly',
      types: ['hard'], diet: ['nut-free', 'gluten-free', 'dairy-free'], colors: ['blue'], swatch: '#1e88e5', handle: 'jolly-rancher-blue-raspberry-hard-candy-1', img: CDN + 'JOLLYRANCHER_2.jpg',
      about: 'All blue raspberry.', recipe: rc('wrapped', '#1e88e5') },
    { id: 'jolly-grape', name: 'Jolly Rancher Grape', label: 'Grape Jolly', brand: 'Jolly Rancher', group: 'jolly',
      types: ['hard'], diet: ['nut-free', 'gluten-free', 'dairy-free'], colors: ['purple'], swatch: '#7b4bb3', handle: 'jolly-rancher-grape-hard-candy', img: CDN + 'JOLLYRANCHER_4_26d213be-7a4e-45f5-a045-6270ff2e019e.jpg',
      about: 'All grape.', recipe: rc('wrapped', '#7b4bb3') },
    {
      id: 'starlight-mints', name: 'Starlight Peppermints', label: 'Starlight Mints', brand: 'Classic',
      types: ['hard'], diet: ['nut-free', 'gluten-free', 'dairy-free'], colors: ['red', 'white'], swatch: '#d62828',
      handle: '', img: 'assets/img/candy/starlight-mints.webp',
      about: 'Red-and-white pinwheel mints, individually wrapped.',
      recipe: rc('swirl', { a: '#ffffff', b: '#d62828' })
    },
    {
      id: 'butterscotch', name: 'Butterscotch Discs', label: 'Butterscotch', brand: 'Classic',
      types: ['hard'], diet: ['nut-free', 'gluten-free', 'dairy-free'], colors: ['yellow'], swatch: '#d9a23b',
      handle: '', img: 'assets/img/candy/butterscotch.webp',
      about: 'Golden, buttery, wrapped in gold foil-look film.',
      recipe: rc('wrapped', '#d9a23b')
    },
    {
      id: 'root-beer-barrels', name: 'Root Beer Barrels', label: 'Root Beer', brand: 'Classic',
      types: ['hard'], diet: ['nut-free', 'gluten-free', 'dairy-free'], colors: ['brown'], swatch: '#7a4a24',
      handle: '', img: 'assets/img/candy/root-beer-barrels.webp',
      about: 'The candy-counter classic, individually wrapped.',
      recipe: rc('wrapped', '#7a4a24')
    },
    {
      id: 'cinnamon-discs', name: 'Cinnamon Discs', label: 'Cinnamon', brand: 'Classic',
      types: ['hard'], diet: ['nut-free', 'gluten-free', 'dairy-free'], colors: ['red'], swatch: '#b3122a',
      handle: '', img: 'assets/img/candy/cinnamon-discs.webp',
      about: 'Deep red, warm cinnamon heat.',
      recipe: rc('lentil', '#b3122a', '#c8102e')
    },
    {
      id: 'lemon-drops', name: 'Sugared Lemon Drops', label: 'Lemon Drops', brand: 'Classic',
      types: ['hard', 'sour'], diet: ['nut-free', 'gluten-free', 'dairy-free'], colors: ['yellow'], swatch: '#f4d03f',
      handle: '', img: 'assets/img/candy/lemon-drops.webp',
      about: 'Sugar-sanded lemon drops, sweet then tart.',
      recipe: sour(rc('lentil', '#f4d03f', '#f7dc6f'))
    }
  ];

  /* ---------------------------------------------------------------
     GROUPS — single-colour variants behind one tile
     --------------------------------------------------------------- */
  YL.GROUPS = [
    {
      id: 'bears', name: 'Single-Colour Bears', brand: 'Yummyland', maker: 'Albanese', swatch: '#c8102e',
      about: 'Our bears sorted by colour — the building block of every colour-story box.',
      pick: 'Pick a colour'
    },
    {
      id: 'jolly', name: 'Jolly Rancher by Colour', brand: 'Jolly Rancher', swatch: '#e0245e',
      about: 'One flavour, one colour, individually wrapped.',
      pick: 'Pick a flavour'
    }
  ];

  /* ---------------------------------------------------------------
     OCCASIONS — the "vibe" of the box
     ---------------------------------------------------------------
     An occasion decides what is printed inside the lid: the script
     headline, the line on the right and — unless the customer pays to
     print their own — the two photos. Photo files live in
     assets/img/lid/<id>-1.webp and -2.webp; until one is generated the
     lid draws an illustrated placeholder in the occasion's colours, so
     nothing ever shows a broken image.
     --------------------------------------------------------------- */
  YL.OCCASIONS = [
    {
      id: 'just-because', name: 'Just Because', icon: 'heart',
      headline: 'Life is Sweeter Together', side: 'Good people. Sweeter days.',
      captions: ['Good People', 'Sweeter Moments'], tint: ['#e9c7a9', '#b98a67'],
      blurb: 'For friends, family, anyone — no reason needed.', collection: 'signature'
    },
    {
      id: 'birthday', name: 'Birthday', icon: 'cake',
      headline: 'Make a Sweet Wish', side: 'Another year sweeter.',
      captions: ['Birthday Magic', 'Make a Wish'], tint: ['#f6c1cf', '#e57f9c'],
      blurb: 'Candles out, lid open, cups full of favourites.', collection: 'rainbow-row'
    },
    {
      id: 'wedding', name: 'Wedding', icon: 'rings',
      headline: 'Happily Ever After', side: 'Two hearts. One sweet story.',
      captions: ['Mr & Mrs', 'Forever Starts Now'], tint: ['#f3e6d3', '#cdb28a'],
      blurb: 'For the couple, the bridal party or every guest table.', collection: 'pearl-blush'
    },
    {
      id: 'baby-shower', name: 'Baby Shower', icon: 'baby',
      headline: 'Oh Baby!', side: 'Tiny toes. Big love.',
      captions: ['Little One', 'Sweet Beginnings'], tint: ['#cfe3f5', '#f5cfe0'],
      blurb: 'Pink, blue or a surprise — pastel cups for the parents-to-be.', collection: 'pearl-blush'
    },
    {
      id: 'best-friend', name: 'Best Friend', icon: 'friends',
      headline: 'Friends Make Life Sweeter', side: 'My person. My sweet spot.',
      captions: ['My Person', 'Partners in Crime'], tint: ['#f9d5b8', '#e79a7a'],
      blurb: 'The gift for the one who already knows your order.', collection: 'ruby-sapphire'
    },
    {
      id: 'love', name: 'Love & Anniversary', icon: 'rose',
      headline: 'Sweet on You', side: 'All my love, in six little cups.',
      captions: ['You & Me', 'Always'], tint: ['#e7a0a8', '#9b1b30'],
      blurb: 'Anniversaries, Valentine’s, or a Tuesday worth marking.', collection: 'ruby-romance'
    },
    {
      id: 'thank-you', name: 'Thank You', icon: 'gift',
      headline: 'Thank You Sweetly', side: 'Kindness deserves something sweet.',
      captions: ['Grateful', 'For Everything'], tint: ['#efe1c6', '#c9a15a'],
      blurb: 'For teachers, hosts, nurses, clients and neighbours.', collection: 'signature'
    },
    {
      id: 'congrats', name: 'Congrats', icon: 'star',
      headline: 'Cheers to You', side: 'Big moments. Sweeter memories.',
      captions: ['You Did It', 'So Proud'], tint: ['#f7e3a3', '#d4a73a'],
      blurb: 'Graduations, promotions, new homes, finish lines.', collection: 'gold-ruby'
    }
  ];

  /* ---------------------------------------------------------------
     COLLECTIONS — ready-made boxes
     ---------------------------------------------------------------
     A handful, not a hundred. Each one is twelve cup ids in order of
     importance: the first four make the Little Box, the first eight the
     Signature Box, all twelve the Grand Box. Order also lays the colour
     stories out on the tray, row by row.

     `photo` is the product shot for the listing — to be generated. The
     card falls back to the live drawn box until the file exists.
     --------------------------------------------------------------- */
  YL.COLLECTIONS = [
    {
      id: 'signature', name: 'The Signature Mix', tag: 'Bestseller', family: 'gummies',
      desc: 'Our greatest hits: bears, peach rings, worms, sharks and more.',
      cups: ['gummy-bears-12', 'peach-rings', 'gummy-worms', 'gummy-sharks', 'gummy-butterflies', 'sour-neon-worms', 'watermelon-slices', 'gummy-berries', 'bear-cubs', 'blue-raspberry-rings', 'gummy-frogs', 'swedish-fish'],
      occasions: ['just-because', 'thank-you', 'birthday']
    },
    {
      id: 'bear-bar', name: 'The Bear Bar', tag: 'All gummies', family: 'gummies',
      desc: 'Nothing but bears — assorted, cubs, sour, natural and single colours.',
      cups: ['gummy-bears-12', 'bear-cubs', 'bear-cherry', 'sour-gummy-bears', 'bear-natural', 'bear-blue-raspberry', 'bear-strawberry', 'bear-pineapple', 'bear-green-apple', 'bear-grape', 'bear-orange', 'bear-banana'],
      occasions: ['just-because', 'best-friend']
    },
    {
      id: 'rainbow-row', name: 'Rainbow Row', tag: 'Colour story', family: 'colour',
      desc: 'One colour per cup, cherry to grape. It looks like a paint box when the lid comes up.',
      cups: ['bear-cherry', 'bear-pineapple', 'bear-green-apple', 'bear-blue-raspberry', 'bear-orange', 'bear-grape', 'bear-watermelon', 'bear-mango', 'bear-strawberry', 'gummy-sharks', 'bear-banana', 'gummy-bears-12'],
      occasions: ['birthday', 'congrats']
    },
    {
      id: 'ruby-sapphire', name: 'Ruby & Sapphire', tag: 'Colour story', family: 'colour',
      desc: 'Red and blue, cup by cup — cherry bears and Swedish Fish beside sharks and blue bears.',
      cups: ['bear-cherry', 'swedish-fish', 'gummy-sharks', 'bear-blue-raspberry', 'bear-strawberry', 'watermelon-slices', 'blue-raspberry-rings', 'jolly-blue-raspberry', 'jolly-cherry', 'gummy-berries', 'bear-watermelon', 'gummy-butterflies'],
      occasions: ['best-friend', 'birthday', 'congrats']
    },
    {
      id: 'ruby-romance', name: 'Ruby Romance', tag: 'Reds & pinks', family: 'colour',
      desc: 'Every shade of red and pink: cherry, strawberry, watermelon, grapefruit, berries and watermelon slices.',
      cups: ['bear-cherry', 'bear-strawberry', 'bear-watermelon', 'gummy-berries', 'bear-grapefruit', 'watermelon-slices', 'swedish-fish', 'jolly-cherry', 'jolly-watermelon', 'cinnamon-discs', 'gummy-butterflies', 'peach-rings'],
      occasions: ['love', 'wedding']
    },
    {
      id: 'pearl-blush', name: 'Pearl & Blush', tag: 'Pastels', family: 'colour',
      desc: 'Pearl-white and blush-pink bears, butterflies, natural pastels and peach rings. Made for showers and weddings.',
      cups: ['bear-banana', 'bear-grapefruit', 'gummy-butterflies', 'peach-rings', 'bear-natural', 'worm-natural-mini', 'bear-watermelon', 'bear-pineapple', 'bear-strawberry', 'choc-nonpareils', 'bear-mango', 'gummy-bears-12'],
      occasions: ['wedding', 'baby-shower']
    },
    {
      id: 'sour-edit', name: 'The Sour Edit', tag: 'Sour', family: 'gummies',
      desc: 'All pucker: sour bears, neon worms, Sour Patch, lemon drops and more.',
      cups: ['sour-gummy-bears', 'sour-neon-worms', 'sour-patch-kids', 'worm-large-sour', 'worm-sour-mini-neon', 'lemon-drops', 'blue-raspberry-rings', 'jolly-green-apple', 'jolly-blue-raspberry', 'gummy-sharks', 'bear-green-apple', 'peach-rings'],
      occasions: ['best-friend', 'birthday']
    },
    {
      id: 'chocolate-lounge', name: 'Chocolate Lounge', tag: 'Chocolate', family: 'chocolate',
      desc: 'Milk chocolate six ways: malt balls, nonpareils, pretzels, choco bears, peanuts and rainbow bites.',
      cups: ['choc-malt-balls', 'choc-nonpareils', 'choc-pretzels', 'choc-gummi-bears', 'choc-peanuts', 'rainbow-bites', 'root-beer-barrels', 'butterscotch', 'choc-malt-balls', 'choc-pretzels', 'choc-nonpareils', 'choc-gummi-bears'],
      occasions: ['thank-you', 'love'], nuts: true
    },
    {
      id: 'gold-ruby', name: 'Gold & Ruby', tag: 'Best of both', family: 'mixed',
      desc: 'Half gummies, half chocolate: bears, peach rings and berries beside malt balls, nonpareils and choco bears.',
      cups: ['gummy-bears-12', 'choc-malt-balls', 'peach-rings', 'choc-nonpareils', 'gummy-berries', 'choc-gummi-bears', 'gummy-sharks', 'choc-pretzels', 'sour-neon-worms', 'rainbow-bites', 'watermelon-slices', 'choc-peanuts'],
      occasions: ['congrats', 'thank-you', 'just-because']
    },
    {
      id: 'candy-counter', name: 'The Candy Counter', tag: 'Hard candy', family: 'hard',
      desc: 'Old-fashioned and individually wrapped: Jolly Rancher, starlight mints, butterscotch, root beer barrels, cinnamon and lemon drops.',
      cups: ['jolly-assorted', 'starlight-mints', 'butterscotch', 'root-beer-barrels', 'cinnamon-discs', 'lemon-drops', 'jolly-cherry', 'jolly-green-apple', 'jolly-watermelon', 'jolly-blue-raspberry', 'jolly-grape', 'peach-rings'],
      occasions: ['thank-you', 'just-because']
    }
  ];

  YL.COLLECTION_FAMILIES = [
    { id: 'all', name: 'All collections' },
    { id: 'gummies', name: 'Gummies' },
    { id: 'colour', name: 'Colour stories' },
    { id: 'chocolate', name: 'Chocolate' },
    { id: 'mixed', name: 'Mixed' },
    { id: 'hard', name: 'Hard candy' }
  ];

  /* ---------------------------------------------------------------
     FINISHING TOUCHES — the only paid add-ons
     ---------------------------------------------------------------
     Nothing here changes what fits in the box. No extra scoops, no
     bigger cups: the tray is fixed and the box closes flat.
     --------------------------------------------------------------- */
  YL.EXTRAS = [
    {
      id: 'photos', name: 'Your Own Photos on the Lid', price: 5.99, icon: 'camera', sku: 'YL-ADD-PHOTOS',
      desc: 'Upload two photos — we print them as polaroids and set them inside the lid. Without them, the lid carries our photos for your occasion.'
    },
    {
      id: 'wrap', name: 'Satin Ribbon & Gift Tag', price: 6.99, icon: 'ribbon', sku: 'YL-ADD-RIBBON',
      desc: 'Burgundy satin tied in a bow around the box, with a kraft tag in our handwriting.', img: 'assets/img/box-wrapped.webp'
    },
    {
      id: 'card', name: 'Greeting Card with Your Message', price: 4.99, icon: 'note', sku: 'YL-ADD-CARD',
      desc: 'A folded cream card, printed with your message and tucked on top of the cups.', img: 'assets/img/card.webp'
    }
  ];

  /* always in the box, never charged */
  YL.INCLUDED = [
    'Sealed clear cups, each labelled',
    '“You found the sweet spot” insert card',
    'Lid printed for your occasion',
    'Gift-ready — no prices inside'
  ];

  /* ---------------------------------------------------------------
     LITTLE EXTRAS — standalone products for the cart
     --------------------------------------------------------------- */
  YL.PRODUCTS = [
    {
      id: 'pouch-bears', name: 'Refill Pouch · 12 Flavor Gummi Bears', price: 14.99, sku: 'YL-POUCH-BEARS',
      desc: '1 lb resealable pouch — for when the cups run out.', candy: 'gummy-bears-12'
    },
    {
      id: 'pouch-peach', name: 'Refill Pouch · Peach Rings', price: 14.99, sku: 'YL-POUCH-PEACH',
      desc: '1 lb resealable pouch of the fan favourite.', candy: 'peach-rings'
    },
    {
      id: 'pouch-sour', name: 'Refill Pouch · Sour Neon Worms', price: 14.99, sku: 'YL-POUCH-SOUR',
      desc: '1 lb resealable pouch, extra sour.', candy: 'sour-neon-worms'
    },
    {
      id: 'pouch-choc', name: 'Refill Pouch · Chocolate Malt Balls', price: 16.99, sku: 'YL-POUCH-MALT',
      desc: '1 lb resealable pouch of chocolate malt balls.', candy: 'choc-malt-balls'
    }
  ];

  /* ---------------------------------------------------------------
     MARKETING COPY
     --------------------------------------------------------------- */
  YL.ANNOUNCE = [
    { icon: 'truck', text: 'Free shipping on every gift box' },
    { icon: 'camera', text: 'Put your own photos inside the lid', link: 'index.html#builder', linkText: 'Build yours' },
    { icon: 'gift', text: 'Gift-ready — no prices inside the box' }
  ];
  YL.ANNOUNCE_INTERVAL = 5200;

  YL.TRUST = [
    { icon: 'gift', title: 'Premium candy', text: 'Fresh, sealed in every cup' },
    { icon: 'leaf', title: 'Freshness sealed', text: 'Packed the day it ships' },
    { icon: 'heart', title: 'For any occasion', text: 'Eight lid designs' },
    { icon: 'friends', title: 'Made to share', text: '4, 8 or 12 cups' }
  ];

  YL.HOW = [
    { title: 'Pick a size and your candy', text: '4, 8 or 12 cups. Take a ready box or fill every cup yourself.' },
    { title: 'Add a personal touch', text: 'Choose the occasion, and our photos or yours inside the lid. Ribbon and card if you like.' },
    { title: 'We pack and ship it', text: 'Sealed, labelled and boxed by hand within 1–2 days. Shipping is free.' }
  ];

  /* Placeholder testimonials. Replace with real ones before running ads —
     invented reviews cannot be used in advertising. */
  YL.REVIEWS = [
    { name: 'Placeholder review', text: 'Replace with a real customer quote about opening the box.', stars: 5 },
    { name: 'Placeholder review', text: 'Replace with a real quote about the photos inside the lid.', stars: 5 },
    { name: 'Placeholder review', text: 'Replace with a real quote about gifting for an occasion.', stars: 5 }
  ];

  YL.FAQ = [
    { q: 'How big are the boxes and how much candy is inside?',
      a: 'Three sizes: the Little Box with 4 cups (about 1½ lb of candy), the Signature Box with 8 cups (about 3 lb) and the Grand Box with 12 cups (about 4½ lb). Every cup is sealed and holds about 6 oz.' },
    { q: 'What happens if I do not upload my own photos?',
      a: 'The lid is printed with two photos we chose for your occasion, so the box always looks finished. Uploading your own two photos is $5.99 and we print them as polaroids.' },
    { q: 'What photos work best?',
      a: 'Bright, in-focus phone photos with faces near the middle. We crop them square-ish, so leave a little room around the edges.' },
    { q: 'Can I add an extra cup or fill a cup fuller?',
      a: 'No — each box has its own tray, and overfilling stops the lid closing flat. If you want more candy, size up: 4, 8 or 12 cups.' },
    { q: 'Is there a price inside the box?',
      a: 'Never. The packing slip is price-free and goes on the outside, so you can ship straight to the person you are gifting.' },
    { q: 'Do you have nut-free, gluten-free or dairy-free options?',
      a: 'Yes. Use the Nut-free, Gluten-free and Dairy-free chips in the builder — they show only candy whose recipe fits. Candy containing nuts is marked on its card. Our cups are packed in a room that also handles chocolate with nuts, so if an allergy is serious, check the label in the box before sharing.' },
    { q: 'How fast does it ship?',
      a: 'Boxes are packed within 1–2 business days and ship free across the USA.' }
  ];

  YL.SHIPPING = { flat: 0, freeOver: 0 };
  YL.PROMOS = { SWEET10: { off: 0.10, label: '10% off' } };

  /* ---------------------------------------------------------------
     LOOKUPS
     --------------------------------------------------------------- */
  var byId = {};
  YL.CANDIES.forEach(function (c) { byId[c.id] = c; });

  YL.getCandy = function (id) { return byId[id] || null; };
  YL.getGroup = function (id) { return YL.GROUPS.filter(function (g) { return g.id === id; })[0] || null; };
  YL.groupMembers = function (id) { return YL.CANDIES.filter(function (c) { return c.group === id; }); };
  YL.getOccasion = function (id) { return YL.OCCASIONS.filter(function (o) { return o.id === id; })[0] || null; };
  YL.getCollection = function (id) { return YL.COLLECTIONS.filter(function (c) { return c.id === id; })[0] || null; };
  YL.getExtra = function (id) { return YL.EXTRAS.filter(function (e) { return e.id === id; })[0] || null; };
  YL.getProduct = function (id) { return YL.PRODUCTS.filter(function (p) { return p.id === id; })[0] || null; };

  /* Tiles for the candy wall. With no colour filter, grouped variants
     collapse into one tile; with a colour picked, the matching members
     show directly — "blue" should put Blue Bears in front of you, not
     behind a picker. */
  YL.candyTiles = function (type, color, diets) {
    type = type || 'all';
    diets = diets || [];
    var out = [], seenGroup = {};
    YL.CANDIES.forEach(function (c) {
      if (type !== 'all' && c.types.indexOf(type) < 0) return;
      if (color && c.colors.indexOf(color) < 0) return;
      for (var d = 0; d < diets.length; d++) if (!c.diet || c.diet.indexOf(diets[d]) < 0) return;
      if (c.group && !color) {
        if (seenGroup[c.group]) return;
        seenGroup[c.group] = true;
        out.push({ type: 'group', group: YL.getGroup(c.group), members: YL.groupMembers(c.group) });
        return;
      }
      out.push({ type: 'candy', candy: c });
    });
    return out;
  };

  YL.money = function (n) { return '$' + (Math.round(n * 100) / 100).toFixed(2); };
})(window.YL);
