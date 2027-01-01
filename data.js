/**
 * ──────────────────────────────────────────────────────────────
 *  HR PRODUCTIONS — Curated Portfolio Catalog (Best Work First)
 *  It's all about expressing.
 * ──────────────────────────────────────────────────────────────
 */

window.SITE_CONFIG = {
  brandName: "HR Productions",
  tagline: "It's all about expressing",
  location: "Navi Mumbai · Thane · Mumbai",
  driveFolderUrl:
    "https://drive.google.com/drive/folders/1tvDXNqpqkgKdMXKpW2vex4oN9XmBem0V?usp=sharing",
  email: "hatsonhatson@gmail.com",
  phoneDisplay: "+91 99305 39516",
  whatsappNumber: "919930539516",
  instagramHandle: "@happy_hatson",
  instagramUrl: "https://www.instagram.com/happy_hatson/",
};

/**
 * Clean Category Panels — ordered for instant client discovery.
 */
window.PANELS = [
  {
    id: "real-estate",
    label: "Real Estate",
    subtitle: "Drone, tours & launch reels",
    coverVideoId: "1exIlEGSF8ALk34NMfGfTN5glak1M80JA",
    waPrompt: "Hi HR Productions, I'm looking for a Real Estate video shoot.",
  },
  {
    id: "youtube",
    label: "YouTube Films",
    subtitle: "Full-length tours & stories",
    coverVideoId: "yt_QGN3_8uJt24",
    waPrompt: "Hi HR Productions, I'd like to discuss a full-length YouTube video.",
  },
  {
    id: "brand-ads",
    label: "Brand Ads",
    subtitle: "Reels & campaigns",
    coverVideoId: "yt_YfXf3FXcvnc",
    waPrompt: "Hi HR Productions, I need ad reels or brand videos.",
  },
  {
    id: "interiors-spaces",
    label: "Interiors",
    subtitle: "Homes, lounges & spaces",
    coverVideoId: "1Hkmzc8_NQ9qZna4ukGhlacUnsjDNkjFC",
    waPrompt: "Hi HR Productions, I want to shoot an interior / space walkthrough.",
  },
  {
    id: "automotive",
    label: "Automotive",
    subtitle: "EVs, PPF & detailing",
    coverVideoId: "yt_ESVjQL8R-AY",
    waPrompt: "Hi HR Productions, I'm interested in an automotive video shoot.",
  },
  {
    id: "beauty-lifestyle",
    label: "Beauty",
    subtitle: "Salons & makeovers",
    coverVideoId: "1aeDaIRSwhcsrm7XSO6dlDH8RILNUAI7D",
    waPrompt: "Hi HR Productions, I'd like a salon / beauty reel shoot.",
  },
  {
    id: "product-tech",
    label: "Product",
    subtitle: "Tech & studio showcases",
    coverVideoId: "1r3_oXKtj9azzZmyMgDYe1qPreNKBiU3G",
    waPrompt: "Hi HR Productions, I need a product showcase video.",
  },
  {
    id: "all",
    label: "All Work",
    subtitle: "All 42 videos",
    coverVideoId: "1MtRFSUGgo49K4H1fgXXZV9etqiDJf_7d",
    waPrompt: "Hi HR Productions, I saw your portfolio and want to discuss a shoot.",
  },
];

window.CATEGORY_LABELS = {
  "real-estate": "Real Estate",
  youtube: "YouTube Films",
  "brand-ads": "Brand Ads",
  "interiors-spaces": "Interiors",
  automotive: "Automotive",
  "beauty-lifestyle": "Beauty",
  "product-tech": "Product",
  all: "All Work",
};

/**
 * Helper URL builders for Google Drive & YouTube media
 */
window.getDrivePreviewUrl = (id) => `https://drive.google.com/file/d/${id}/preview`;
window.getDriveViewUrl = (id) => `https://drive.google.com/file/d/${id}/view`;
window.getDriveThumbUrl = (id, size = 720) =>
  `https://drive.google.com/thumbnail?id=${id}&sz=w${size}`;
window.getDriveAltThumbUrl = (id, size = 720) =>
  `https://lh3.googleusercontent.com/d/${id}=w${size}`;

window.getYouTubeEmbedUrl = (id) =>
  `https://www.youtube.com/embed/${id}?rel=0&modestbranding=1&playsinline=1&iv_load_policy=3`;
window.getYouTubeWatchUrl = (id) => `https://youtu.be/${id}`;
window.getYouTubeThumbUrl = (id) => `https://i.ytimg.com/vi/${id}/maxresdefault.jpg`;
window.getYouTubeAltThumbUrl = (id) => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
window.getYouTubeMqThumbUrl = (id) => `https://i.ytimg.com/vi/${id}/mqdefault.jpg`;

window.GEAR_KIT = [
  { role: "Main Camera", name: "Canon R50 V" },
  { role: "Secondary Cam", name: "iPhone" },
  { role: "Lenses", name: "10–18mm Wide · 50mm Prime" },
  { role: "Gimbal", name: "DJI RS 4 Mini" },
  { role: "Wireless Mic", name: "DJI Mic Mini" },
  { role: "Lighting & Grip", name: "Video Lights · Monopods" },
];

/**
 * Complete 42-video catalog (34 Google Drive + 8 YouTube Long-Form)
 * INTENTIONALLY ORDERED BEST-FIRST — strongest visual work leads,
 * simpler/raw talking-head & site clips sit quietly at the bottom.
 */
window.VIDEOS = [
  // ── TIER 1: SIGNATURE SHOWSTOPPERS (1–8) ────────────────────
  {
    id: "1exIlEGSF8ALk34NMfGfTN5glak1M80JA",
    title: "Raymond Realty — Aerial Township Film",
    client: "Raymond Realty",
    category: "real-estate",
    format: "reel",
    location: "Thane West",
    featured: true,
  },
  {
    id: "yt_QGN3_8uJt24",
    ytId: "QGN3_8uJt24",
    source: "youtube",
    title: "₹14 Cr 5 BHK Luxury Bungalow",
    client: "RASO Properties",
    category: "real-estate",
    format: "landscape",
    duration: "5:39",
    location: "Lonavala",
    featured: true,
  },
  {
    id: "1MtRFSUGgo49K4H1fgXXZV9etqiDJf_7d",
    title: "Kolshet Road — Luxury Residence",
    client: "Thane Kolshet Road",
    category: "real-estate",
    format: "landscape",
    location: "Thane",
    featured: true,
  },
  {
    id: "yt_ESVjQL8R-AY",
    ytId: "ESVjQL8R-AY",
    source: "youtube",
    title: "Mahindra XEV 9e — Seamless PPF",
    client: "Detailing Dons",
    category: "automotive",
    format: "landscape",
    duration: "6:59",
    location: "Navi Mumbai",
    featured: true,
  },
  {
    id: "yt_wiMSDlp6-FU",
    ytId: "wiMSDlp6-FU",
    source: "youtube",
    title: "The Untold Story of Lodha Group",
    client: "Property Network",
    category: "real-estate",
    format: "landscape",
    duration: "5:28",
    location: "Mumbai & MMR",
    featured: true,
  },
  {
    id: "1r3_oXKtj9azzZmyMgDYe1qPreNKBiU3G",
    title: "Master Buds — Wireless Audio Film",
    client: "Master Buds",
    category: "product-tech",
    format: "landscape",
    location: "Studio",
    featured: true,
  },
  {
    id: "15Sn-rWi3oaY7cliaOtTpMX4bFcEehwEQ",
    title: "Kolshet Road — Twin Towers",
    client: "Thane Kolshet Road",
    category: "real-estate",
    format: "landscape",
    location: "Thane",
  },
  {
    id: "yt_YfXf3FXcvnc",
    ytId: "YfXf3FXcvnc",
    source: "youtube",
    title: "Navi Mumbai Unveiled — Podcast",
    client: "Property Network",
    category: "brand-ads",
    format: "landscape",
    duration: "24:57",
    location: "Navi Mumbai",
  },

  // ── TIER 2: STRONG COMMERCIAL & REAL ESTATE FILMS (9–24) ───
  {
    id: "1pkwLt6mM1w8VKd1dRDp-ERzqJrzzYLdU",
    title: "ScaleTree — Thane Broker Campaign",
    client: "ScaleTree",
    category: "brand-ads",
    format: "landscape",
    customPoster: "assets/poster-scaletree-broker.jpg",
    location: "Thane West",
  },
  {
    id: "1qC5aT5vmQL0das7I7xr4j5PpYhpVjYKw",
    title: "Sunteck Beach Residences",
    client: "Sunteck Realty",
    category: "real-estate",
    format: "reel",
    location: "Vasai West",
  },
  {
    id: "yt_um-HDgOe-uU",
    ytId: "um-HDgOe-uU",
    source: "youtube",
    title: "Panvel–Airport Connector Update",
    client: "Property Network",
    category: "real-estate",
    format: "landscape",
    duration: "5:35",
    location: "Panvel, Navi Mumbai",
  },
  {
    id: "yt_lWlbIcT2cwU",
    ytId: "lWlbIcT2cwU",
    source: "youtube",
    title: "Kalamboli Junction Upgradation",
    client: "Property Network",
    category: "real-estate",
    format: "landscape",
    duration: "3:48",
    location: "Kalamboli",
  },
  {
    id: "1CLk7fqinFw9R4NkEJXCCPWpiNygJWI0e",
    title: "Kolshet Road — Skyline Tour",
    client: "Thane Kolshet Road",
    category: "real-estate",
    format: "landscape",
    location: "Thane",
  },
  {
    id: "yt_MRWVH5PES6o",
    ytId: "MRWVH5PES6o",
    source: "youtube",
    title: "65-Acre Land Showcase — Karjat",
    client: "RASO Properties",
    category: "real-estate",
    format: "landscape",
    duration: "5:04",
    location: "Karjat",
  },
  {
    id: "18zpb1p9Q_pw1c5rUZV5IOdbnCqNTBQ0O",
    title: "Bhoomi Serenity — Tower Film",
    client: "Bhoomi Group",
    category: "real-estate",
    format: "reel",
    location: "Kharghar / Shil",
  },
  {
    id: "1K5rZWlifzqGY3_hY2YAAyY_VdiTqfeBB",
    title: "The Marque by Gurukrupa Realcon",
    client: "Gurukrupa Realcon",
    category: "real-estate",
    format: "reel",
    location: "Bandra West",
  },
  {
    id: "1X02-Wybb9oJfnyDMJxX_Vy38XD2kkKL-",
    title: "Abhinandan Iris — Showcase",
    client: "Abhinandan Realty",
    category: "real-estate",
    format: "landscape",
    duration: "1:17",
    location: "Panvel",
  },
  {
    id: "1eUm8CRQvFdArEL5I_3cMEA7glk2nxFW1",
    title: "Reddy's Signature — Aerial Ad",
    client: "Reddy's Signature",
    category: "real-estate",
    format: "landscape",
    location: "Ulwe, Navi Mumbai",
  },
  {
    id: "1nNP0W9-ssMC4Oo71SrL1hUekI8HHwEER",
    title: "Rainbow Life — 2 & 3 BHK Reel",
    client: "Siddhi & Ellora",
    category: "real-estate",
    format: "reel",
    location: "Kharghar",
  },
  {
    id: "1Hkmzc8_NQ9qZna4ukGhlacUnsjDNkjFC",
    title: "My Happy Space — Walkthrough",
    client: "My Happy Space",
    category: "interiors-spaces",
    format: "landscape",
    location: "Andheri West",
  },
  {
    id: "1xrKYMlSVoHhC_d6LqpaEZh1jS9u0BLyG",
    title: "My Happy Space — Story Reel",
    client: "My Happy Space",
    category: "interiors-spaces",
    format: "reel",
    location: "Andheri West",
  },
  {
    id: "1BGFNRttwmGSv5_Q0dyUGKT3pH1hX9sLl",
    title: "Mahindra XEV 9e — Detailing Reel",
    client: "Detailing Dons",
    category: "automotive",
    format: "reel",
    location: "Navi Mumbai",
  },
  {
    id: "18UIcZnROc5aRVom-iQGMGIwSK4wxe9sA",
    title: "V-KOOL — Solar Film Reel",
    client: "V-KOOL",
    category: "automotive",
    format: "reel",
    location: "Mumbai",
  },
  {
    id: "1E3qjg83YHsiwDmuA2f66A22yPYZaDkZk",
    title: "JPrime — Commercial Lounge",
    client: "JPrime",
    category: "interiors-spaces",
    format: "reel",
    location: "Navi Mumbai",
  },

  // ── TIER 3: BRAND, SALON & PROJECT REELS (25–37) ────────────
  {
    id: "1KjsZMBwSEBDERhmdsROS3f2F8-WQtEEY",
    title: "Biric Interio — Dream Home",
    client: "Biric Interio",
    category: "interiors-spaces",
    format: "reel",
    location: "Thane & Dombivli",
  },
  {
    id: "1aeDaIRSwhcsrm7XSO6dlDH8RILNUAI7D",
    title: "Ruprekha — Makeover Studio",
    client: "Ruprekha Studio",
    category: "beauty-lifestyle",
    format: "reel",
    location: "Navi Mumbai",
  },
  {
    id: "13Xj0NcPhhSm76b7f1ijwVq37Lpt_2r6h",
    title: "Jade Park — Lobby Teaser",
    client: "MICL & Chandak",
    category: "real-estate",
    format: "reel",
    location: "Vile Parle West",
  },
  {
    id: "1TgDXMTSP8VcCZr4i-kdEBwk0alJPuIuI",
    title: "Shubh Iconic — Location Film",
    client: "Shubh Group",
    category: "real-estate",
    format: "landscape",
    location: "Ambernath",
  },
  {
    id: "1X9dUhyNk4DpQLvt_UBNGU09ZGhPBG0dU",
    title: "Shubh Iconic — Interior Reel",
    client: "Shubh Group",
    category: "real-estate",
    format: "reel",
    location: "Ambernath",
  },
  {
    id: "1gEYwDDjfdNlwc21Vllc9lEIZx13tlLAF",
    title: "ScaleTree — Performance Ad",
    client: "ScaleTree",
    category: "brand-ads",
    format: "landscape",
    location: "Thane West",
  },
  {
    id: "1srkF-jGE483K-a0ghaBL7c287SpW3nim",
    title: "Shedung — Festive Property Reel",
    client: "Shedung Developments",
    category: "real-estate",
    format: "reel",
    location: "Panvel",
  },
  {
    id: "1sI5-5fYz9x4YPgVIAvPwgl2gZE5DTSgu",
    title: "Abhinandan Iris — Exterior Reel",
    client: "Abhinandan Realty",
    category: "real-estate",
    format: "reel",
    location: "Panvel",
  },
  {
    id: "1-6xmqONnZIs7HHQJESVmPJyno7vYGj_u",
    title: "Juice Salon — Brand Overview",
    client: "Juice Salon",
    category: "beauty-lifestyle",
    format: "reel",
    location: "Mumbai & Thane",
  },
  {
    id: "yt_Os8RIHmy4KI",
    ytId: "Os8RIHmy4KI",
    source: "youtube",
    title: "1 & 2 BHK Flat — Upper Kharghar",
    client: "AVS Properties",
    category: "real-estate",
    format: "landscape",
    duration: "3:24",
    location: "Kharghar",
  },
  {
    id: "1eP1xSB6GDjAmJHd7JTaCb20Cm3P6bnuo",
    title: "Atul Projects — Ad Reel",
    client: "Atul Projects",
    category: "real-estate",
    format: "reel",
    location: "Mumbai",
  },
  {
    id: "1xsA2LRpoN23dlqYl2wxqiijgqGznk6IM",
    title: "RUD — Social Promo Reel",
    client: "RUD",
    category: "brand-ads",
    format: "reel",
    location: "MMR",
  },
  {
    id: "1f3iOCMZOK8XGUJplBCcS660HXzJyOJLn",
    title: "Modular Kitchen Walkthrough",
    client: "GS Series",
    category: "real-estate",
    format: "landscape",
    location: "MMR",
  },

  // ── TIER 4: SIMPLE / CANDID / SITE CLIPS (38–42) ────────────
  {
    id: "1jQszQlZp7LINcNPjvPZRnBaXPqX374_0",
    title: "Presenter Feature Short",
    client: "Social Campaign",
    category: "brand-ads",
    format: "reel",
    location: "Mumbai",
  },
  {
    id: "1ddjSBC0EKq0GBmbmxo40OrjMeTj5xzjK",
    title: "AVS Properties — Brokerage Promo",
    client: "AVS Properties",
    category: "real-estate",
    format: "reel",
    location: "Panvel",
  },
  {
    id: "18kTYxYpRHmzpRMrn92kPl6qjUFrN74X1",
    title: "Site Progress Update",
    client: "Site Update",
    category: "real-estate",
    format: "reel",
    location: "MMR",
  },
  {
    id: "12un7EoCxxezjGdjkBQ3uRYcegyYWZwOz",
    title: "Business Advisory Reel",
    client: "Advisory Series",
    category: "brand-ads",
    format: "reel",
    location: "MMR",
  },
  {
    id: "1u7Ihi-_fL-0_D1rqmM9MIol0Jl3rpLbU",
    title: "Founder Dialogue — Candid Cut",
    client: "Editorial Series",
    category: "brand-ads",
    format: "landscape",
    location: "MMR",
  },
];
