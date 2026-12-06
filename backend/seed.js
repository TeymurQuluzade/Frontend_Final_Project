require('dotenv').config();

const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

const defaultCategories = [
  'Electronics',
  'Clothing',
  'Accessories',
  'Home & Living',
  'Sports & Fitness',
  'Books & Stationery'
];

const products = [
  {
    title: 'Wireless Noise-Cancelling Headphones',
    description:
      'Premium over-ear headphones with active noise cancellation, 30-hour battery life, and a comfortable lightweight design.',
    price: 249.99,
    category: 'Electronics',
    image:
      'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80',
    stock: 25
  },
  {
    title: 'Smart Fitness Watch',
    description:
      'Track workouts, heart rate, and sleep with a bright AMOLED display, GPS, and up to 7 days of battery life.',
    price: 199.99,
    category: 'Electronics',
    image:
      'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80',
    stock: 30
  },
  {
    title: 'Portable Bluetooth Speaker',
    description:
      'Waterproof compact speaker with rich 360-degree sound, deep bass, and 12 hours of playtime for any adventure.',
    price: 89.99,
    category: 'Electronics',
    image:
      'https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?auto=format&fit=crop&w=800&q=80',
    stock: 40
  },
  {
    title: '4K Ultra HD Smart TV',
    description:
      'Immersive 55-inch 4K display with HDR support, built-in streaming apps, and a sleek bezel-less design.',
    price: 449.99,
    category: 'Electronics',
    image:
      'https://images.unsplash.com/photo-1593359677879-a4bb92f829d1?auto=format&fit=crop&w=800&q=80',
    stock: 12
  },
  {
    title: 'Mechanical Wireless Keyboard',
    description:
      'Compact hot-swappable mechanical keyboard with tactile switches, RGB backlighting, and dual-mode wireless connectivity.',
    price: 129.99,
    category: 'Electronics',
    image:
      'https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=800&q=80',
    stock: 0
  },
  {
    title: 'Classic Denim Jacket',
    description:
      'Timeless medium-wash denim jacket with a relaxed fit, button front, and durable cotton construction for everyday wear.',
    price: 79.99,
    category: 'Clothing',
    image:
      'https://images.unsplash.com/photo-1576995853123-5a10305d93c0?auto=format&fit=crop&w=800&q=80',
    stock: 20
  },
  {
    title: 'Cotton Crew Neck T-Shirt',
    description:
      'Soft breathable 100% organic cotton t-shirt with a classic crew neck and a comfortable regular fit.',
    price: 24.99,
    category: 'Clothing',
    image:
      'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=800&q=80',
    stock: 60
  },
  {
    title: 'Merino Wool Sweater',
    description:
      'Lightweight merino wool sweater with a ribbed crew neck and a warm, breathable knit that layers effortlessly.',
    price: 89.99,
    category: 'Clothing',
    image:
      'https://images.unsplash.com/photo-1576566588028-4147f3842f27?auto=format&fit=crop&w=800&q=80',
    stock: 18
  },
  {
    title: 'Waterproof Hiking Boots',
    description:
      'Rugged waterproof hiking boots with a cushioned midsole, grippy outsole, and breathable mesh lining for all-day comfort.',
    price: 149.99,
    category: 'Clothing',
    image:
      'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=800&q=80',
    stock: 2
  },
  {
    title: 'Minimalist Leather Wallet',
    description:
      'Slim full-grain leather wallet with RFID protection, six card slots, and a quick-access cash pocket.',
    price: 49.99,
    category: 'Accessories',
    image:
      'https://images.unsplash.com/photo-1627123424574-724758594e93?auto=format&fit=crop&w=800&q=80',
    stock: 35
  },
  {
    title: 'Aviator Sunglasses',
    description:
      'Polarized aviator sunglasses with a lightweight metal frame, UV400 protection, and a timeless silhouette.',
    price: 59.99,
    category: 'Accessories',
    image:
      'https://images.unsplash.com/photo-1572635196237-14b3f281503f?auto=format&fit=crop&w=800&q=80',
    stock: 45
  },
  {
    title: 'Canvas Everyday Backpack',
    description:
      'Durable waxed canvas backpack with a padded laptop sleeve, multiple pockets, and comfortable adjustable straps.',
    price: 69.99,
    category: 'Accessories',
    image:
      'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=800&q=80',
    stock: 28
  },
  {
    title: 'Ceramic Table Lamp',
    description:
      'Hand-finished ceramic table lamp with a linen shade that casts a warm, soft glow across any living space.',
    price: 74.99,
    category: 'Home & Living',
    image:
      'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=800&q=80',
    stock: 22
  },
  {
    title: 'Memory Foam Throw Blanket',
    description:
      'Ultra-soft memory foam throw blanket with a plush microfiber cover, perfect for cozy evenings on the sofa.',
    price: 39.99,
    category: 'Home & Living',
    image:
      'https://images.unsplash.com/photo-1584100936595-c0654b55a2e2?auto=format&fit=crop&w=800&q=80',
    stock: 50
  },
  {
    title: 'Stainless Steel Cookware Set',
    description:
      'Ten-piece tri-ply stainless steel cookware set with ergonomic handles and oven-safe construction for everyday cooking.',
    price: 189.99,
    category: 'Home & Living',
    image:
      'https://images.unsplash.com/photo-1556911220-bff31c812dba?auto=format&fit=crop&w=800&q=80',
    stock: 14
  },
  {
    title: 'Adjustable Dumbbell Set',
    description:
      'Space-saving adjustable dumbbells with a quick-change weight system, ranging from 5 to 52.5 pounds per hand.',
    price: 249.99,
    category: 'Sports & Fitness',
    image:
      'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fit=crop&w=800&q=80',
    stock: 16
  },
  {
    title: 'Yoga Mat with Carrying Strap',
    description:
      'Extra-thick non-slip yoga mat made from eco-friendly materials, complete with a lightweight carrying strap.',
    price: 34.99,
    category: 'Sports & Fitness',
    image:
      'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?auto=format&fit=crop&w=800&q=80',
    stock: 55
  },
  {
    title: 'Insulated Water Bottle',
    description:
      'Double-wall vacuum insulated water bottle that keeps drinks cold for 24 hours or hot for 12 hours.',
    price: 27.99,
    category: 'Sports & Fitness',
    image:
      'https://images.unsplash.com/photo-1602143407151-7111542de6e8?auto=format&fit=crop&w=800&q=80',
    stock: 70
  },
  {
    title: 'Leather-Bound Journal',
    description:
      'Refillable leather-bound journal with 200 acid-free lined pages and a secure elastic closure for everyday notes.',
    price: 15.99,
    category: 'Books & Stationery',
    image:
      'https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&w=800&q=80',
    stock: 40
  },
  {
    title: 'Fountain Pen Gift Set',
    description:
      'Elegant fountain pen gift set with a smooth medium nib, converter, and six ink cartridges in a presentation box.',
    price: 64.99,
    category: 'Books & Stationery',
    image:
      'https://images.unsplash.com/photo-1585336261022-680e295ce3fe?auto=format&fit=crop&w=800&q=80',
    stock: 26
  }
];

const main = async () => {
  for (const name of defaultCategories) {
    await prisma.category.upsert({
      where: { name },
      update: {},
      create: { name }
    });
  }

  console.log(`Ensured ${defaultCategories.length} default categories.`);

  const existingProducts = await prisma.product.findMany({
    select: { title: true }
  });

  const existingTitles = new Set(
    existingProducts.map((product) => product.title.trim().toLowerCase())
  );

  const missingProducts = products.filter(
    (product) => !existingTitles.has(product.title.trim().toLowerCase())
  );

  if (missingProducts.length === 0) {
    console.log('All seed products already exist. Nothing to add.');
    return;
  }

  const result = await prisma.product.createMany({ data: missingProducts });
  console.log(`Seeded ${result.count} new product(s).`);
};

main()
  .catch((error) => {
    console.error('Seeding failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
