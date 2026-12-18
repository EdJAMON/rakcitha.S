// Prices are approximate Indian retail estimates and may vary by seller and offer.
const SEED_VERSION = 3;

function P(id, title, category, price, mrp, brand, rating, reviews, gender, subcategory, sizes = [], trending = false, tags = [], options = {}) {
  const productTags = trending ? [...new Set(['Trending', ...tags])] : tags;
  return {
    id, title, category, price, mrp, brand, rating, reviews, gender, subcategory,
    sizes, trending, tags: productTags,
    condition: options.condition || 'New',
    stock: options.stock ?? 10,
    desc: options.desc || `${brand} ${subcategory.toLowerCase()} for everyday use.`,
    image: options.image || '',
    seller: 'shopping Store',
    sellerEmail: '',
    created: 0
  };
}

const PRODUCTS = [
  // Mobiles (10)
  P('s0', 'Redmi Note 11 6GB/128GB', 'Mobiles', 11499, 16499, 'Redmi', 4.4, 1530, '', 'Smartphones', [], false, ['6GB RAM', '128GB'], { image: 'images/s0.jpg', stock: 8, desc: 'Redmi Note 11 with 6GB RAM and 128GB storage.' }),
  P('s1', 'Samsung Galaxy M31 6GB/128GB', 'Mobiles', 7200, 12000, 'Samsung', 4.2, 890, '', 'Smartphones', [], false, ['Used', '128GB'], { image: 'images/s1.jpg', condition: 'Used', stock: 1, desc: 'Used Galaxy M31 in good condition with box.' }),
  P('m-redmi-a4-5g', 'Redmi A4 5G 4GB/64GB', 'Mobiles', 8499, 11999, 'Redmi', 4.2, 620, '', 'Smartphones', [], false, ['5G', 'Student pick']),
  P('m-realme-narzo-n61', 'realme Narzo N61 4GB/64GB', 'Mobiles', 7999, 10999, 'realme', 4.1, 455, '', 'Smartphones', [], false, ['4GB RAM', 'Long battery']),
  P('m-poco-c75', 'POCO C75 5G 4GB/64GB', 'Mobiles', 8499, 11999, 'POCO', 4.1, 390, '', 'Smartphones', [], false, ['5G', 'Budget']),
  P('m-motorola-g35', 'Motorola G35 5G 4GB/128GB', 'Mobiles', 11999, 16999, 'Motorola', 4.3, 780, '', 'Smartphones', [], false, ['5G', '128GB']),
  P('m-samsung-m15', 'Samsung Galaxy M15 5G 4GB/128GB', 'Mobiles', 13999, 18999, 'Samsung', 4.4, 1120, '', 'Smartphones', [], false, ['5G', 'AMOLED']),
  P('m-iqoo-z9-lite', 'iQOO Z9 Lite 5G 4GB/128GB', 'Mobiles', 9999, 14999, 'iQOO', 4.3, 605, '', 'Smartphones', [], false, ['5G', '128GB']),
  P('m-lava-blaze-3', 'Lava Blaze 3 5G 6GB/128GB', 'Mobiles', 10999, 15999, 'Lava', 4.1, 318, '', 'Smartphones', [], false, ['Made in India', '5G']),
  P('m-redmi-13c', 'Redmi 13C 5G 4GB/128GB', 'Mobiles', 8999, 12999, 'Redmi', 4.2, 940, '', 'Smartphones', [], false, ['5G', '128GB']),

  // Laptops (8)
  P('s2', 'HP 14s Laptop Core i3 8GB/512GB', 'Laptops', 31990, 49990, 'HP', 4.1, 256, '', 'Student laptops', [], false, ['8GB RAM', '512GB SSD'], { image: 'images/s2.jpg', stock: 5, desc: 'HP 14s laptop with Core i3, 8GB RAM and 512GB SSD.' }),
  P('s3', 'Dell Latitude E7450 Refurbished', 'Laptops', 14500, 24999, 'Dell', 3.9, 84, '', 'Refurbished laptops', [], false, ['Core i5', 'Refurbished'], { image: 'images/s3.jpg', condition: 'Used', stock: 2, desc: 'Refurbished Latitude with Core i5, 8GB RAM and 256GB SSD.' }),
  P('l-lenovo-ideapad-slim-3', 'Lenovo IdeaPad Slim 3 8GB/512GB', 'Laptops', 40990, 57990, 'Lenovo', 4.3, 530, '', 'Student laptops', [], false, ['8GB RAM', '512GB SSD']),
  P('l-acer-aspire-lite', 'Acer Aspire Lite 8GB/512GB', 'Laptops', 34990, 49990, 'Acer', 4.2, 425, '', 'Student laptops', [], false, ['8GB RAM', 'SSD']),
  P('l-asus-vivobook-go-15', 'ASUS Vivobook Go 15 8GB/512GB', 'Laptops', 42990, 59990, 'ASUS', 4.4, 610, '', 'Student laptops', [], false, ['OLED display', '512GB SSD']),
  P('l-hp-15s', 'HP 15s Laptop Core i3 8GB/512GB', 'Laptops', 39990, 54990, 'HP', 4.2, 398, '', 'Student laptops', [], false, ['Core i3', '512GB SSD']),
  P('l-dell-inspiron-15', 'Dell Inspiron 15 8GB/512GB', 'Laptops', 45990, 62990, 'Dell', 4.3, 284, '', 'Student laptops', [], false, ['8GB RAM', '512GB SSD']),
  P('l-lenovo-v15', 'Lenovo V15 8GB/512GB', 'Laptops', 32990, 47990, 'Lenovo', 4.0, 207, '', 'Student laptops', [], false, ['8GB RAM', '512GB SSD']),

  // Men (10)
  P('men-roadster-graphic-tee', 'Roadster Oversized Graphic Cotton T-shirt', 'Men', 599, 1199, 'Roadster', 4.3, 1240, 'Men', 'T-shirts', ['S', 'M', 'L', 'XL'], true, ['Oversized', 'Graphic']),
  P('men-hrx-dryfit-tee', 'HRX Rapid-Dry Training T-shirt', 'Men', 799, 1499, 'HRX', 4.2, 835, 'Men', 'T-shirts', ['S', 'M', 'L', 'XL'], true, ['Activewear', 'Quick dry']),
  P('men-allen-solly-polo', 'Allen Solly Cotton Polo T-shirt', 'Men', 899, 1799, 'Allen Solly', 4.3, 512, 'Men', 'T-shirts', ['S', 'M', 'L', 'XL'], false, ['Cotton', 'Casual']),
  P('men-roadster-baggy-jeans', 'Roadster Relaxed Fit Baggy Jeans', 'Men', 1399, 2699, 'Roadster', 4.3, 1080, 'Men', 'Jeans', ['30', '32', '34', '36'], true, ['Baggy fit', 'Wide leg']),
  P('men-wrangler-straight-jeans', 'Wrangler Regular Fit Straight Jeans', 'Men', 1799, 3299, 'Wrangler', 4.4, 540, 'Men', 'Jeans', ['30', '32', '34', '36'], false, ['Straight fit', 'Denim']),
  P('men-lee-tapered-jeans', 'Lee Tapered Fit Denim Jeans', 'Men', 1899, 3499, 'Lee', 4.2, 312, 'Men', 'Jeans', ['30', '32', '34', '36'], false, ['Denim', 'Everyday']),
  P('men-campus-running-shoes', 'Campus Men Running Shoes', 'Men', 1299, 2499, 'Campus', 4.2, 960, 'Men', 'Footwear', ['6', '7', '8', '9', '10'], false, ['Running', 'Everyday']),
  P('men-bata-formal-shoes', 'Bata Men Formal Lace-up Shoes', 'Men', 1599, 2999, 'Bata', 4.1, 345, 'Men', 'Footwear', ['6', '7', '8', '9', '10'], false, ['Formal', 'Work']),
  P('men-puma-smashic-sneakers', 'Puma Smashic Casual Sneakers', 'Men', 1899, 3999, 'Puma', 4.5, 620, 'Men', 'Footwear', ['6', '7', '8', '9', '10'], true, ['Chunky sneakers', 'Casual']),
  P('men-noise-colorfit-pulse-4', 'Noise ColorFit Pulse 4 Smartwatch', 'Men', 1499, 3499, 'Noise', 4.1, 1450, 'Men', 'Watches', [], false, ['Bluetooth calling', 'Fitness']),

  // Women (12)
  P('s4', 'Libas Printed Cotton Kurta Set', 'Women', 899, 1499, 'Libas', 4.3, 680, 'Women', 'Kurtas and Kurta Sets', ['S', 'M', 'L', 'XL'], true, ['Printed', 'Cotton'], { image: 'images/s4.jpg', stock: 20, desc: 'Printed cotton kurta set with matching bottoms and dupatta.' }),
  P('women-biba-printed-saree', 'Biba Printed Art Silk Saree', 'Women', 1499, 2999, 'Biba', 4.1, 264, 'Women', 'Sarees', ['Free Size'], true, ['Jewel tones', 'Festive']),
  P('women-libas-chiffon-saree', 'Libas Floral Chiffon Saree', 'Women', 1199, 2299, 'Libas', 4.0, 198, 'Women', 'Sarees', ['Free Size'], false, ['Floral', 'Lightweight']),
  P('women-max-cotton-tee', 'Max Women Cotton Crew-neck T-shirt', 'Women', 399, 799, 'Max', 4.1, 604, 'Women', 'Tops and Tees', ['XS', 'S', 'M', 'L', 'XL'], false, ['Cotton', 'Basics']),
  P('women-roadster-oversized-tee', 'Roadster Oversized Graphic T-shirt', 'Women', 599, 1199, 'Roadster', 4.3, 910, 'Women', 'Tops and Tees', ['S', 'M', 'L', 'XL'], true, ['Oversized', 'Graphic']),
  P('women-allen-solly-polo', 'Allen Solly Women Cotton Polo T-shirt', 'Women', 799, 1599, 'Allen Solly', 4.2, 287, 'Women', 'Tops and Tees', ['S', 'M', 'L', 'XL'], false, ['Cotton', 'Casual']),
  P('women-bata-sandals', 'Bata Comfit Women Casual Sandals', 'Women', 999, 1899, 'Bata', 4.1, 470, 'Women', 'Footwear', ['4', '5', '6', '7', '8'], false, ['Comfort', 'Everyday']),
  P('women-campus-chunky-sneakers', 'Campus Women Chunky Casual Sneakers', 'Women', 1599, 2999, 'Campus', 4.2, 530, 'Women', 'Footwear', ['4', '5', '6', '7', '8'], true, ['Chunky sneakers', 'Casual']),
  P('s5', 'Lavie Everyday Tote Handbag', 'Women', 650, 1299, 'Lavie', 4.0, 154, 'Women', 'Handbags', [], true, ['Tote bag', 'Everyday'], { image: 'images/s5.jpg', condition: 'Used', stock: 1, desc: 'Pre-loved handbag in good condition with working zips.' }),
  P('women-baggit-handbag', 'Baggit Faux Leather Shoulder Bag', 'Women', 1499, 2799, 'Baggit', 4.3, 390, 'Women', 'Handbags', [], false, ['Shoulder bag', 'Daily use']),
  P('women-giva-stud-earrings', 'Giva Silver-plated Stud Earrings', 'Women', 699, 1199, 'Giva', 4.2, 310, 'Women', 'Jewellery', [], false, ['Studs', 'Gift']),
  P('women-voylla-jewellery-set', 'Voylla Gold-tone Jewellery Set', 'Women', 899, 1699, 'Voylla', 4.1, 215, 'Women', 'Jewellery', [], false, ['Festive', 'Gift']),

  // Kids (3)
  P('kids-max-boys-tee', 'Max Kids Boys Cotton Graphic T-shirt', 'Kids', 399, 799, 'Max', 4.2, 350, 'Kids', 'Boys Wear', ['2-3Y', '4-5Y', '6-7Y', '8-9Y'], false, ['Cotton', 'Graphic']),
  P('kids-bata-school-shoes', 'Bata Kids School Shoes', 'Kids', 799, 1499, 'Bata', 4.1, 478, 'Kids', 'Footwear', ['1', '2', '3', '4', '5'], false, ['School', 'Uniform']),
  P('kids-puma-smash-sneakers', 'Puma Kids Smash Sneakers', 'Kids', 1799, 3499, 'Puma', 4.4, 215, 'Kids', 'Footwear', ['1', '2', '3', '4', '5'], true, ['Sneakers', 'Casual']),

  // Electronics (4)
  P('el-boat-airdopes-141', 'boAt Airdopes 141 Bluetooth Earbuds', 'Electronics', 1000, 2499, 'boAt', 4.1, 3500, '', 'Wireless earbuds', [], false, ['Bluetooth', 'Student pick']),
  P('el-boat-bassheads-100', 'boAt BassHeads 100 Wired Earphones', 'Electronics', 400, 999, 'boAt', 4.2, 5200, '', 'Audio', [], false, ['Wired', 'Microphone']),
  P('el-noise-buds-vs102', 'Noise Buds VS102 Earbuds', 'Electronics', 1299, 2999, 'Noise', 4.0, 1230, '', 'Wireless earbuds', [], false, ['Bluetooth', 'Compact']),
  P('el-jbl-c100si', 'JBL C100SI Wired Earphones', 'Electronics', 699, 1299, 'JBL', 4.2, 940, '', 'Audio', [], false, ['Wired', 'Microphone']),

  // Home (1)
  P('s6', 'Nilkamal Wooden Study Table', 'Home', 3800, 5999, 'Nilkamal', 4.0, 72, '', 'Study furniture', [], false, ['Study', 'Storage'], { image: 'images/s6.jpg', condition: 'Used', stock: 1, desc: 'Solid wooden study table with a drawer; pickup only.' }),

  // Home & Kitchen (3)
  P('s7', 'Pigeon Amaze Mixer Grinder 750W', 'Home & Kitchen', 2299, 3695, 'Pigeon', 4.1, 346, '', 'Mixer grinders', [], false, ['750W', '3 jars'], { image: 'images/s7.jpg', stock: 10, desc: '750W mixer grinder with jars and stainless steel blades.' }),
  P('kitchen-prestige-induction', 'Prestige PIC 3.0 V3 Induction Cooktop', 'Home & Kitchen', 1999, 2995, 'Prestige', 4.2, 830, '', 'Appliances', [], false, ['Induction', 'Kitchen']),
  P('kitchen-wonderchef-nutriblend', 'Wonderchef Nutri-blend Mixer Blender', 'Home & Kitchen', 1999, 3499, 'Wonderchef', 4.2, 940, '', 'Appliances', [], false, ['Blender', 'Kitchen']),

  // Books (12)
  P('s8', 'Wings of Fire by A. P. J. Abdul Kalam', 'Books', 180, 399, 'Rupa Publications', 4.6, 4600, '', 'Biographies', [], false, ['Autobiography', 'Student favourite'], { image: 'images/s8.jpg', condition: 'Used', stock: 3, desc: 'Paperback copy in good condition with no missing pages.' }),
  P('s9', 'Data Structures Using C by Reema Thareja', 'Books', 320, 599, 'Oxford University Press', 4.4, 870, '', 'Computer science', [], false, ['Programming', 'College'], { image: 'images/s9.jpg', condition: 'Used', stock: 2, desc: 'Second-hand programming book with minimal highlighting.' }),
  P('book-ncert-maths-10', 'Mathematics Textbook Class 10', 'Books', 120, 150, 'NCERT', 4.5, 2200, '', 'School textbooks', [], false, ['NCERT', 'Class 10']),
  P('book-ncert-science-10', 'Science Textbook Class 10', 'Books', 120, 150, 'NCERT', 4.5, 1980, '', 'School textbooks', [], false, ['NCERT', 'Class 10']),
  P('book-ncert-physics-11', 'Physics Textbook Class 11 Part I', 'Books', 100, 130, 'NCERT', 4.4, 1150, '', 'School textbooks', [], false, ['NCERT', 'Class 11']),
  P('book-oxford-student-dictionary', 'Oxford Student Dictionary', 'Books', 299, 499, 'Oxford University Press', 4.3, 650, '', 'Reference books', [], false, ['Dictionary', 'Study']),
  P('book-atomic-habits', 'Atomic Habits by James Clear', 'Books', 399, 699, 'Penguin Random House', 4.6, 3200, '', 'Self-help', [], false, ['Bestseller', 'Personal growth']),
  P('book-psychology-money', 'The Psychology of Money by Morgan Housel', 'Books', 299, 499, 'Jaico Publishing House', 4.5, 2580, '', 'Finance', [], false, ['Personal finance', 'Bestseller']),
  P('book-ikigai', 'Ikigai by Hector Garcia and Francesc Miralles', 'Books', 299, 499, 'Penguin Random House', 4.4, 1740, '', 'Self-help', [], false, ['Wellness', 'Bestseller']),
  P('book-alchemist', 'The Alchemist by Paulo Coelho', 'Books', 199, 299, 'HarperCollins India', 4.5, 2300, '', 'Fiction', [], false, ['Paperback', 'Classic']),
  P('book-objective-english', 'Objective General English by S. P. Bakshi', 'Books', 399, 599, 'Arihant', 4.3, 1290, '', 'Exam preparation', [], false, ['Competitive exams', 'Study']),
  P('book-quantitative-aptitude', 'Quantitative Aptitude by R. S. Aggarwal', 'Books', 499, 799, 'S. Chand', 4.4, 1840, '', 'Exam preparation', [], false, ['Competitive exams', 'Practice']),

  // Sports (2)
  P('s10', 'SG Kashmir Willow Cricket Bat', 'Sports', 1450, 2499, 'SG', 4.2, 256, '', 'Cricket', [], false, ['Kashmir willow', 'Full size'], { image: 'images/s10.jpg', stock: 6, desc: 'Full-size Kashmir willow bat with grip and cover.' }),
  P('s11', 'Cosco Badminton Racket Set with Shuttles', 'Sports', 799, 1499, 'Cosco', 4.0, 263, '', 'Badminton', [], false, ['Racket set', 'Shuttles'], { image: 'images/s11.jpg', stock: 12, desc: 'Budget badminton set with rackets, shuttles and carry bag.' }),

  // Beauty & Personal Care (1)
  P('beauty-philips-bikini-trimmer', 'Philips Essential Bikini Trimmer HP6306/00', 'Beauty & Personal Care', 1499, 1995, 'Philips', 4.1, 365, '', 'Personal care appliances', [], false, ['Trimmer', 'Personal care']),

].map((product, index) => ({ ...product, created: index }));
