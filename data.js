// Sample data for prototype — not real menu, prices or people.

window.HUMBER_DATA = {
  categories: ["All", "Mains", "Sides & Soups", "Desserts", "Drinks"],

  complimentOptions: [
    "Perfectly seasoned",
    "Great portion",
    "Hot & fresh",
    "Beautiful plating"
  ],

  pickupSlots: [
    "As soon as it's ready",
    "12:00 – 12:15 PM",
    "12:15 – 12:30 PM",
    "12:30 – 12:45 PM",
    "12:45 – 1:00 PM"
  ],

  // 6 student chefs with seed ratings
  chefs: [
    {
      id: "maya",
      name: "Maya R.",
      program: "Culinary Management, Year 2",
      shortProgram: "Culinary Yr 2",
      initials: "MR",
      seedRatings: [
        {
          orderId: "seed-101",
          overall: 5,
          taste: 5,
          portion: 5,
          presentation: 5,
          compliments: ["Perfectly seasoned", "Hot & fresh"],
          comment: "Best jerk chicken on campus, super crispy skin and great slaw.",
          date: "Dec 8, 2026",
          dishName: "Jerk Chicken Bowl"
        },
        {
          orderId: "seed-102",
          overall: 5,
          taste: 5,
          portion: 4,
          presentation: 5,
          compliments: ["Beautiful plating", "Hot & fresh"],
          comment: "Packed with flavour and ready right when I walked over.",
          date: "Dec 5, 2026",
          dishName: "Jerk Chicken Bowl"
        }
      ]
    },
    {
      id: "arjun",
      name: "Arjun P.",
      program: "Culinary Skills, Year 1",
      shortProgram: "Culinary Yr 1",
      initials: "AP",
      seedRatings: [
        {
          orderId: "seed-201",
          overall: 5,
          taste: 5,
          portion: 5,
          presentation: 4,
          compliments: ["Great portion", "Hot & fresh"],
          comment: "Rich butter chicken sauce and plenty of basmati rice.",
          date: "Dec 7, 2026",
          dishName: "Butter Chicken & Rice"
        },
        {
          orderId: "seed-202",
          overall: 4,
          taste: 5,
          portion: 4,
          presentation: 4,
          compliments: ["Perfectly seasoned"],
          comment: "Warm spices without being too heavy for an afternoon class.",
          date: "Dec 4, 2026",
          dishName: "Spiced Chai Latte"
        }
      ]
    },
    {
      id: "chloe",
      name: "Chloe T.",
      program: "Baking & Pastry Arts, Year 2",
      shortProgram: "Pastry Yr 2",
      initials: "CT",
      seedRatings: [
        {
          orderId: "seed-301",
          overall: 5,
          taste: 5,
          portion: 4,
          presentation: 5,
          compliments: ["Beautiful plating", "Perfectly seasoned"],
          comment: "Fudgy center and flaky sea salt on top. Worth every dollar.",
          date: "Dec 8, 2026",
          dishName: "Espresso Fudge Brownie"
        },
        {
          orderId: "seed-302",
          overall: 5,
          taste: 5,
          portion: 5,
          presentation: 5,
          compliments: ["Hot & fresh"],
          comment: "Still warm from the oven at noon.",
          date: "Dec 3, 2026",
          dishName: "Warm Apple Crumble"
        }
      ]
    },
    {
      id: "devon",
      name: "Devon K.",
      program: "Culinary Management, Year 2",
      shortProgram: "Culinary Yr 2",
      initials: "DK",
      seedRatings: [
        {
          orderId: "seed-401",
          overall: 4,
          taste: 5,
          portion: 4,
          presentation: 4,
          compliments: ["Hot & fresh", "Great portion"],
          comment: "Crispy edges on the smash patty and toasted brioche bun.",
          date: "Dec 6, 2026",
          dishName: "Campus Smash Burger"
        },
        {
          orderId: "seed-402",
          overall: 4,
          taste: 4,
          portion: 5,
          presentation: 4,
          compliments: ["Great portion"],
          comment: "Huge side of fries for $4.50.",
          date: "Dec 2, 2026",
          dishName: "Rosemary Sea-Salt Fries"
        }
      ]
    },
    {
      id: "linh",
      name: "Linh N.",
      program: "Culinary Management, Year 1",
      shortProgram: "Culinary Yr 1",
      initials: "LN",
      seedRatings: [
        {
          orderId: "seed-501",
          overall: 5,
          taste: 5,
          portion: 4,
          presentation: 5,
          compliments: ["Perfectly seasoned", "Beautiful plating"],
          comment: "Bright lime, crunchy peanuts, and fresh herbs in the pad thai.",
          date: "Dec 7, 2026",
          dishName: "Veggie Pad Thai"
        },
        {
          orderId: "seed-502",
          overall: 4,
          taste: 4,
          portion: 4,
          presentation: 4,
          compliments: ["Hot & fresh"],
          comment: "Super comforting tomato basil soup on a cold day.",
          date: "Dec 1, 2026",
          dishName: "Roasted Tomato Soup"
        }
      ]
    },
    {
      id: "sofia",
      name: "Sofia M.",
      program: "Hospitality & Culinary, Year 2",
      shortProgram: "Culinary Yr 2",
      initials: "SM",
      seedRatings: [
        {
          orderId: "seed-601",
          overall: 4,
          taste: 4,
          portion: 5,
          presentation: 5,
          compliments: ["Great portion", "Beautiful plating"],
          comment: "Crisp greens and house vinaigrette that isn't soggy.",
          date: "Dec 6, 2026",
          dishName: "Harvest Garden Salad"
        }
      ]
    }
  ],

  // 12 today's menu items (including 2 sold out)
  menuToday: [
    {
      id: "jerk-chicken-bowl",
      name: "Jerk Chicken Bowl",
      description: "Char-grilled jerk chicken thigh over coconut rice & peas with mango-cabbage slaw.",
      category: "Mains",
      price: 12.50,
      cookMinutes: 15,
      portionsLeft: 6,
      chefId: "maya",
      soldOut: false
    },
    {
      id: "butter-chicken-rice",
      name: "Butter Chicken & Rice",
      description: "Tender spiced chicken simmered in creamy tomato masala with steamed basmati rice.",
      category: "Mains",
      price: 13.00,
      cookMinutes: 14,
      portionsLeft: 8,
      chefId: "arjun",
      soldOut: false
    },
    {
      id: "veggie-pad-thai",
      name: "Veggie Pad Thai",
      description: "Rice noodles tossed with crispy tofu, tamarind glaze, bean sprouts, lime, and crushed peanuts.",
      category: "Mains",
      price: 11.50,
      cookMinutes: 12,
      portionsLeft: 5,
      chefId: "linh",
      soldOut: false
    },
    {
      id: "campus-smash-burger",
      name: "Campus Smash Burger",
      description: "Double-seared Ontario beef patty, aged cheddar, house pickles, and smoky sauce on brioche.",
      category: "Mains",
      price: 13.50,
      cookMinutes: 16,
      portionsLeft: 4,
      chefId: "devon",
      soldOut: false
    },
    {
      id: "mushroom-risotto",
      name: "Wild Mushroom Risotto",
      description: "Creamy Arborio rice slow-cooked with cremini mushrooms, thyme, and aged parmesan.",
      category: "Mains",
      price: 14.00,
      cookMinutes: 18,
      portionsLeft: 0,
      chefId: "maya",
      soldOut: true
    },
    {
      id: "roasted-tomato-soup",
      name: "Roasted Tomato Basil Soup",
      description: "Velvety oven-roasted plum tomato soup served with a warm garlic herb crostini.",
      category: "Sides & Soups",
      price: 6.50,
      cookMinutes: 8,
      portionsLeft: 9,
      chefId: "linh",
      soldOut: false
    },
    {
      id: "harvest-garden-salad",
      name: "Harvest Garden Salad",
      description: "Local baby greens, roasted squash, pickled red onion, pumpkin seeds, and maple vinaigrette.",
      category: "Sides & Soups",
      price: 8.50,
      cookMinutes: 8,
      portionsLeft: 7,
      chefId: "sofia",
      soldOut: false
    },
    {
      id: "rosemary-fries",
      name: "Rosemary Sea-Salt Fries",
      description: "Hand-cut crispy golden fries tossed with fresh rosemary and roasted garlic aioli.",
      category: "Sides & Soups",
      price: 4.50,
      cookMinutes: 10,
      portionsLeft: 12,
      chefId: "devon",
      soldOut: false
    },
    {
      id: "espresso-brownie",
      name: "Espresso Fudge Brownie",
      description: "Dark chocolate brownie infused with espresso and finished with flaky sea salt.",
      category: "Desserts",
      price: 4.50,
      cookMinutes: 8,
      portionsLeft: 5,
      chefId: "chloe",
      soldOut: false
    },
    {
      id: "warm-apple-crumble",
      name: "Warm Apple Crumble",
      description: "Ontario spiced apples baked under a toasted oat-cinnamon streusel.",
      category: "Desserts",
      price: 5.50,
      cookMinutes: 10,
      portionsLeft: 0,
      chefId: "chloe",
      soldOut: true
    },
    {
      id: "spiced-chai-latte",
      name: "Spiced Chai Latte",
      description: "House-steeped cardamom, ginger, and black tea with steamed oat or dairy milk.",
      category: "Drinks",
      price: 4.25,
      cookMinutes: 8,
      portionsLeft: 14,
      chefId: "arjun",
      soldOut: false
    },
    {
      id: "ginger-hibiscus-fizz",
      name: "Ginger Hibiscus Fizz",
      description: "Chilled hibiscus tea sparkling with fresh pressed ginger and a squeeze of lime.",
      category: "Drinks",
      price: 4.00,
      cookMinutes: 8,
      portionsLeft: 10,
      chefId: "sofia",
      soldOut: false
    }
  ],

  // Seeded past orders so Orders screen looks real on first load
  seedPastOrders: [
    {
      id: "ord-seed-1",
      code: "HR-318",
      dateLabel: "Dec 8, 2026, 12:15 PM",
      items: [
        {
          dishId: "jerk-chicken-bowl",
          name: "Jerk Chicken Bowl",
          chefId: "maya",
          price: 12.50,
          qty: 1,
          note: ""
        }
      ],
      subtotal: 12.50,
      hst: 1.63,
      total: 14.13,
      pickupTime: "As soon as it's ready",
      status: "picked_up",
      createdAt: 1733678100000,
      cookingAt: 1733678105000,
      readyAt: 1733678120000,
      pickedUpAt: 1733678500000,
      rated: true,
      ratingValue: 5
    },
    {
      id: "ord-seed-2",
      code: "HR-294",
      dateLabel: "Dec 6, 2026, 1:05 PM",
      items: [
        {
          dishId: "butter-chicken-rice",
          name: "Butter Chicken & Rice",
          chefId: "arjun",
          price: 13.00,
          qty: 1,
          note: "Extra sauce please"
        },
        {
          dishId: "spiced-chai-latte",
          name: "Spiced Chai Latte",
          chefId: "arjun",
          price: 4.25,
          qty: 1,
          note: ""
        }
      ],
      subtotal: 17.25,
      hst: 2.24,
      total: 19.49,
      pickupTime: "1:00 – 1:15 PM",
      status: "picked_up",
      createdAt: 1733508300000,
      cookingAt: 1733508305000,
      readyAt: 1733508320000,
      pickedUpAt: 1733508900000,
      rated: false,
      ratingValue: null
    }
  ]
};
