// Connect generated product JPGs without changing the catalog or storefront logic.
(function applyProductImageOverrides() {
  const imageIds = new Set([
    'beauty-philips-bikini-trimmer',
    'book-alchemist',
    'book-atomic-habits',
    'book-ikigai',
    'book-ncert-maths-10',
    'book-ncert-physics-11',
    'book-ncert-science-10',
    'book-objective-english',
    'book-oxford-student-dictionary',
    'book-psychology-money',
    'book-quantitative-aptitude',
    'el-boat-airdopes-141',
    'el-boat-bassheads-100',
    'el-jbl-c100si',
    'el-noise-buds-vs102',
    'kids-bata-school-shoes',
    'kids-max-boys-tee',
    'kids-puma-smash-sneakers',
    'kitchen-prestige-induction',
    'kitchen-wonderchef-nutriblend',
    'l-acer-aspire-lite',
    'l-asus-vivobook-go-15',
    'l-dell-inspiron-15',
    'l-hp-15s',
    'l-lenovo-ideapad-slim-3',
    'l-lenovo-v15',
    'm-iqoo-z9-lite',
    'm-lava-blaze-3',
    'm-motorola-g35',
    'm-poco-c75',
    'm-realme-narzo-n61',
    'm-redmi-13c',
    'm-redmi-a4-5g',
    'm-samsung-m15',
    'men-allen-solly-polo',
    'men-bata-formal-shoes',
    'men-campus-running-shoes',
    'men-hrx-dryfit-tee',
    'men-lee-tapered-jeans',
    'men-noise-colorfit-pulse-4',
    'men-puma-smashic-sneakers',
    'men-roadster-baggy-jeans',
    'men-roadster-graphic-tee',
    'men-wrangler-straight-jeans',
    's0',
    's1',
    's10',
    's11',
    's2',
    's3',
    's4',
    's5',
    's6',
    's7',
    's8',
    's9',
    'women-allen-solly-polo',
    'women-baggit-handbag',
    'women-bata-sandals',
    'women-biba-printed-saree',
    'women-campus-chunky-sneakers',
    'women-giva-stud-earrings',
    'women-libas-chiffon-saree',
    'women-max-cotton-tee',
    'women-roadster-oversized-tee',
    'women-voylla-jewellery-set'
  ]);
  const applyImagePath = product => {
    if (!product.image && imageIds.has(String(product.id))) {
      product.image = `images/${product.id}.jpg`;
      return true;
    }
    return false;
  };
  PRODUCTS.forEach(applyImagePath);
  try {
    const stored = localStorage.getItem('shop_products');
    if (!stored) return;
    const cachedProducts = JSON.parse(stored);
    if (!Array.isArray(cachedProducts)) return;
    let changed = false;
    cachedProducts.forEach(product => {
      if (applyImagePath(product)) changed = true;
    });
    if (changed) localStorage.setItem('shop_products', JSON.stringify(cachedProducts));
  } catch (error) {
    console.error('Could not connect local product photos to the saved catalog.', error);
  }
})();
