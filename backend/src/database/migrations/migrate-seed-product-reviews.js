import { pathToFileURL } from 'url';
import mongoose from 'mongoose';
import { connectDB } from '../connect.js';
import { Product } from '../models/products.model.js';
import { Review } from '../models/reviews.model.js';

const REVIEWERS = [
    { author: 'Imran Nazir', location: 'Srinagar' },
    { author: 'Saleem Khan', location: 'New Delhi' },
    { author: 'Owais Majeed', location: 'Baramulla' },
    { author: 'Umais Khan', location: 'Jammu' },
    { author: 'Taufeeqa Malik', location: 'Anantnag' },
    { author: 'Aslam Pandit', location: 'Srinagar' },
    { author: 'Aakash Sharma', location: 'Chandigarh' },
    { author: 'Sumit Pal', location: 'Noida' },
    { author: 'Wani Hameez', location: 'Pulwama' },
    { author: 'Ankasha Singh', location: 'Gurugram' },
    { author: 'Farooq Bhat', location: 'Budgam' },
    { author: 'Mehvish Dar', location: 'Srinagar' },
    { author: 'Zubair Lone', location: 'Kupwara' },
    { author: 'Shabnam Rather', location: 'Mumbai' },
    { author: 'Tariq Mir', location: 'Bengaluru' },
    { author: 'Saima Qureshi', location: 'Hyderabad' },
    { author: 'Bilal Shah', location: 'Lucknow' },
    { author: 'Nuzhat Jan', location: 'Sopore' },
    { author: 'Adil Wani', location: 'Pune' },
    { author: 'Rubeena Akhter', location: 'Jaipur' },
    { author: 'Rohit Verma', location: 'New Delhi' },
    { author: 'Priya Nair', location: 'Kochi' },
    { author: 'Karan Mehta', location: 'Ahmedabad' },
    { author: 'Sneha Kulkarni', location: 'Pune' },
    { author: 'Vikram Joshi', location: 'Dehradun' },
    { author: 'Anjali Deshmukh', location: 'Nagpur' },
    { author: 'Harshvardhan Gupta', location: 'Kanpur' },
    { author: 'Pooja Tiwari', location: 'Bhopal' },
    { author: 'Siddharth Rao', location: 'Bengaluru' },
    { author: 'Neha Kapoor', location: 'Mumbai' },
    { author: 'Danish Sheikh', location: 'Srinagar' },
    { author: 'Yasir Sofi', location: 'Ganderbal' },
    { author: 'Irfan Magray', location: 'Kulgam' },
    { author: 'Shazia Parveen', location: 'Jammu' },
    { author: 'Gaurav Malhotra', location: 'Ludhiana' },
    { author: 'Deepika Iyer', location: 'Chennai' },
    { author: 'Manish Agarwal', location: 'Kolkata' },
    { author: 'Kavita Choudhary', location: 'Jaipur' },
    { author: 'Faisal Reshi', location: 'Shopian' },
    { author: 'Arjumand Bano', location: 'Srinagar' },
    { author: 'Vivek Tiwari', location: 'Varanasi' },
    { author: 'Ritika Sen', location: 'Kolkata' },
    { author: 'Nitin Bansal', location: 'Faridabad' },
    { author: 'Sakshi Chauhan', location: 'Shimla' },
    { author: 'Haroon Rashid', location: 'Bandipora' },
];

const REVIEW_DATES = [
    '3 days ago',
    '5 days ago',
    '1 week ago',
    '2 weeks ago',
    '3 weeks ago',
    '1 month ago',
    '5 weeks ago',
    '2 months ago',
    '3 months ago',
];

/**
 * Pool of realistic reviews per product type.
 * balanced = 70-90% positive (with minor, realistic observations)
 * fullPositive = 100% positive
 */
const REVIEW_POOLS = {
    raisins: {
        balanced: [
            {
                rating: 4,
                title: 'Naturally sweet, slightly varied sizes',
                comment: 'Clean green raisins without any artificial sugar coating. A few pieces in my pouch were on the smaller side, but the taste and softness are much better than regular supermarket kishmish.',
            },
            {
                rating: 4,
                title: 'Fresh and clean, delivery took an extra day',
                comment: 'Very soft and naturally sweet—great in morning oats and kheer. Courier took 5 days to reach Pune, though the resealable pouch kept everything fresh.',
            },
            {
                rating: 5,
                title: 'Good quality, priced slightly on the higher side',
                comment: 'Zero grit or stems, which is rare with raisins. Slightly pricier than local kirana options, yet the cleanliness and natural sweetness make it worth reordering.',
            },
            {
                rating: 4,
                title: 'Tasty and plump, zip lock could be firmer',
                comment: 'The kishmish is juicy and doesn’t taste overly sugary. I transferred them to an airtight jar because the pouch zip felt a bit light after a few opens.',
            },
            {
                rating: 4,
                title: 'Nice subtle tang with sweetness',
                comment: 'Good everyday snacking quality. Most of the batch is sweet with a few mildly tangy pieces, which actually feels natural and unbleached.',
            },
            {
                rating: 5,
                title: 'Cleanest raisins I have bought online',
                comment: 'No dust or sticky clumping at all. Would love a 1kg value option for regular family use, otherwise really happy with this pack.',
            },
            {
                rating: 4,
                title: 'Great for kids and desserts',
                comment: 'Soft texture and pleasant aroma. A couple of darker raisins were mixed in, but overall the batch quality is very good.',
            },
            {
                rating: 5,
                title: 'Fresh harvest taste',
                comment: 'Not dried out or leathery like older stock. Outer box arrived slightly dented in transit, yet the inner pouch was completely intact.',
            },
        ],
        fullPositive: [
            {
                rating: 5,
                title: 'Soft, plump, and genuinely natural',
                comment: 'You can tell immediately these have no oil or artificial glaze. Sweet, clean, and stays soft right to the last handful.',
            },
            {
                rating: 5,
                title: 'Best kishmish for daily soaking',
                comment: 'Soaked overnight, they plump up beautifully without leaving any residue in the water. Definitely sticking with KashBites.',
            },
            {
                rating: 5,
                title: 'Authentic taste and neat packaging',
                comment: 'Super fresh batch, zero stems, and tastes just like what we used to get directly from Kashmir.',
            },
        ],
    },
    pistachios: {
        balanced: [
            {
                rating: 4,
                title: 'Crunchy and flavourful, a few closed shells',
                comment: 'Very fresh crunch and mild natural taste. Out of the whole pack maybe 5 or 6 shells were tightly closed, which is normal, and the rest opened easily.',
            },
            {
                rating: 5,
                title: 'Great crunch, wish the pack was bigger',
                comment: 'Not overly salted and no stale aftertaste at all. The 250g pouch finishes fast at home, so I will probably grab the family pack next time.',
            },
            {
                rating: 4,
                title: 'Good quality nuts, slightly pricey',
                comment: 'Nice green kernels inside with zero rancid pieces. A little expensive per gram, though quality-wise it beats most branded packs.',
            },
            {
                rating: 4,
                title: 'Fresh taste, minor shell dust at bottom',
                comment: 'Crisp and tasty for evening snacking. There was a tiny bit of shell dust at the bottom of the pouch, otherwise really good.',
            },
            {
                rating: 5,
                title: 'Clean and crisp pistachios',
                comment: 'Every kernel tasted fresh and nutty. Delivery took one extra day due to rain, but the vacuum-sealed freshness held up well.',
            },
            {
                rating: 4,
                title: 'Lightly roasted feel, very natural',
                comment: 'Glad these aren’t drenched in salt. Size is medium-to-large, and almost all shells are easy to crack by hand.',
            },
            {
                rating: 5,
                title: 'Solid quality for snacking and sweets',
                comment: 'Used half for kulfi garnish and ate the rest as snacks. Color is vibrant green, though a few kernels were slightly smaller.',
            },
            {
                rating: 4,
                title: 'Reliable freshness',
                comment: 'No bitter or shriveled nuts in my order. Packaging is sturdy, just hope they introduce a lightly salted variant too.',
            },
        ],
        fullPositive: [
            {
                rating: 5,
                title: 'Super crunchy and zero stale nuts',
                comment: 'Usually packaged pistachios have a few bitter ones, but every single nut in this pack was fresh, sweet, and crunchy.',
            },
            {
                rating: 5,
                title: 'Freshness you can actually taste',
                comment: 'Bright green kernels, crisp bite, and clean packaging. Easily one of the best dry fruit buys I have made online.',
            },
            {
                rating: 5,
                title: 'Family favourite right away',
                comment: 'Opened the pouch after lunch and half of it was gone in an hour. Really fresh stock and neat presentation.',
            },
        ],
    },
    apricots: {
        balanced: [
            {
                rating: 4,
                title: 'Sweet-tangy balance, slightly chewy',
                comment: 'Authentic sun-dried flavour without that artificial bright orange dye. Some pieces are a bit chewier than others, which is expected with natural drying.',
            },
            {
                rating: 5,
                title: 'Natural Ladakhi/Kashmiri flavour',
                comment: 'Love that they aren’t sulfur-treated. Color is naturally muted and taste is rich, though a few pieces were slightly smaller.',
            },
            {
                rating: 4,
                title: 'Good for soaking and snacking',
                comment: 'Eat them as-is or soak for 20 minutes to soften them up. Slightly pricey for 250g, but clean and free of grit.',
            },
            {
                rating: 4,
                title: 'Pure taste, took 4 days to arrive',
                comment: 'Nice fruity aroma and mild tanginess. Shipping was standard rather than express, yet the pouch arrived well-sealed.',
            },
            {
                rating: 5,
                title: 'No artificial sweetness',
                comment: 'If you are used to sugary supermarket apricots, these taste much more earthy and real. A couple of pieces were a bit firm, still very enjoyable.',
            },
            {
                rating: 4,
                title: 'Clean and seedless',
                comment: 'Conveniently pitted and clean. Would appreciate a slightly thicker resealable pouch, though I store them in glass jars anyway.',
            },
            {
                rating: 4,
                title: 'Wholesome snacking option',
                comment: 'Great post-lunch sweet fix without guilt. Sweetness varies slightly from piece to piece, which proves they are naturally dried.',
            },
            {
                rating: 5,
                title: 'Tastes like genuine mountain harvest',
                comment: 'Rich apricot flavour and no chemical aftertaste. Not uniform in shape like factory-processed ones, and I actually prefer it this way.',
            },
        ],
        fullPositive: [
            {
                rating: 5,
                title: 'Pure, sun-dried goodness',
                comment: 'Finally found dried apricots without heavy preservatives or sugar syrup. Soft, flavourful, and cleanly packed.',
            },
            {
                rating: 5,
                title: 'Tastes just like our Ladakh trip',
                comment: 'Brings back the exact flavour of fresh mountain khubani. Cleanly pitted and super fresh.',
            },
            {
                rating: 5,
                title: 'Healthy and delicious',
                comment: 'My parents loved these with their evening tea. Natural sweetness and great texture.',
            },
        ],
    },
    almonds: {
        balanced: [
            {
                rating: 4,
                title: 'High oil content, slightly uneven sizes',
                comment: 'Genuine Mamra crunch and rich oily taste when soaked overnight. Sizes vary a little from almond to almond, which is typical of real Kashmiri badam.',
            },
            {
                rating: 5,
                title: 'Rich flavour, definitely premium priced',
                comment: 'Noticeably richer than California almonds. Price is on the higher side, but you need fewer pieces daily because they are so filling.',
            },
            {
                rating: 4,
                title: 'Fresh and crisp, zero bitter nuts',
                comment: 'Soaked 6-7 every morning and every single one peeled cleanly. Outer shipping box had minor scuffing, inner pouch was fine.',
            },
            {
                rating: 4,
                title: 'Great crunch and aroma',
                comment: 'No musty smell when opening the bag. A couple of almonds had chipped edges, otherwise very clean batch.',
            },
            {
                rating: 5,
                title: 'Authentic Mamra taste',
                comment: 'You can see the natural oil when you crush them. Wish they offered a 1kg pack with a slightly better per-kg rate.',
            },
            {
                rating: 4,
                title: 'Very good for daily soaked badam',
                comment: 'Skin comes off easily after soaking overnight and the kernel tastes sweet and milky. Delivery took 4 days to Delhi.',
            },
            {
                rating: 5,
                title: 'Fresh stock, no shriveled pieces',
                comment: 'Sorted really well with almost no broken bits. Slightly smaller than Californian ones, as expected for Mamra, and much tastier.',
            },
            {
                rating: 4,
                title: 'Solid quality for the family',
                comment: 'Ordered for my parents and they liked the natural sweetness. Resealable pouch works decently, though we moved them to a jar.',
            },
        ],
        fullPositive: [
            {
                rating: 5,
                title: 'Real Kashmiri Mamra, unmatched taste',
                comment: 'Crunchy, naturally oily, and sweet. Once you switch to these from regular almonds, there is no going back.',
            },
            {
                rating: 5,
                title: 'Worth every rupee for daily health',
                comment: 'Zero bitter almonds in the entire pouch and super fresh harvest aroma. Ordered the family pack right after finishing the first.',
            },
            {
                rating: 5,
                title: 'Clean, fresh, and genuinely authentic',
                comment: 'Peels effortlessly after soaking and tastes rich and creamy. KashBites quality is consistently great.',
            },
        ],
    },
    walnuts: {
        balanced: [
            {
                rating: 4,
                title: 'Sweet kernels, a few broken pieces',
                comment: 'Light-colored giri with zero bitterness. About 15-20% were broken halves due to transit, which is fine for daily eating and baking.',
            },
            {
                rating: 5,
                title: 'Fresh harvest, no rancid smell',
                comment: 'Walnuts go stale fast if stored poorly, but these smell crisp and sweet. Slightly pricier than local markets, yet way cleaner.',
            },
            {
                rating: 4,
                title: 'Great taste and oiliness',
                comment: 'Very mild bitterness in the skin and rich walnut flavour inside. Courier took a day longer than estimated, pouch stayed airtight.',
            },
            {
                rating: 4,
                title: 'Mostly intact halves, clean pack',
                comment: 'Good light-amber kernels with no shell fragments. A few pieces were smaller, overall really satisfied with the freshness.',
            },
            {
                rating: 5,
                title: 'Cleanly packed, zero shell bits',
                comment: 'Biggest pet peeve with walnut giri is biting into stray shell pieces—didn’t find a single one here. Wish the zip-lock closed a bit tighter.',
            },
            {
                rating: 4,
                title: 'Nice crunch for morning breakfast',
                comment: 'Works great in smoothies and salads. Not all halves are uniform in size, which feels natural rather than machine-sorted.',
            },
            {
                rating: 5,
                title: 'Fresh Kashmiri akhrot taste',
                comment: 'Rich and buttery without any stale oil taste. Packaging is neat; would love a 500g single-pouch option too.',
            },
            {
                rating: 4,
                title: 'Very good everyday quality',
                comment: 'Crisp texture and pleasant aroma. A few darker kernels were mixed in with the light ones, but they all tasted fresh.',
            },
        ],
        fullPositive: [
            {
                rating: 5,
                title: 'Buttery, crisp, and completely fresh',
                comment: 'No bitterness or stale aftertaste whatsoever. Easily the cleanest Kashmiri walnut giri I have ordered online.',
            },
            {
                rating: 5,
                title: 'Zero shell fragments and great crunch',
                comment: 'Light golden kernels, fresh aroma, and rich natural oils. My whole family enjoys a handful every morning.',
            },
            {
                rating: 5,
                title: 'Top-notch Kashmiri harvest',
                comment: 'Tastes like fresh-cracked walnuts straight from Srinagar. Neat, hygienic packaging and fast dispatch.',
            },
        ],
    },
    combo: {
        balanced: [
            {
                rating: 4,
                title: 'Great variety, box had minor transit scuff',
                comment: 'All the dry fruits inside were super fresh and crisp. The outer gift box had a small corner crease from shipping, though the inner packs looked great.',
            },
            {
                rating: 5,
                title: 'Thoughtful assortment and fresh quality',
                comment: 'Bought this to try multiple items together before ordering bigger packs. Everything tasted fresh, just wish the pistachio portion was slightly larger.',
            },
            {
                rating: 4,
                title: 'Nice gifting option, slightly pricey',
                comment: 'Presentation is classy and the recipients loved the walnuts and almonds. Shipping cost adds a bit for single boxes, so combos make more sense.',
            },
            {
                rating: 4,
                title: 'Fresh mix, good portion balance',
                comment: 'Every pouch inside was well-sealed and aromatic. Delivery took 4 days to Mumbai, which was still within a reasonable window.',
            },
            {
                rating: 5,
                title: 'Impressive festive gift',
                comment: 'Gifted to relatives and got great feedback on the Mamra almonds and apricots. Would be nice if a custom gift note card was included.',
            },
            {
                rating: 4,
                title: 'Clean, wholesome, and well packed',
                comment: 'No filler items or cheap raisins—everything in the combo feels genuinely curated. One pouch zip was slightly stiff to open.',
            },
        ],
        fullPositive: [
            {
                rating: 5,
                title: 'Perfect gift box with authentic taste',
                comment: 'Looked premium right out of the shipping box and every single dry fruit inside was fresh and crunchy. Definitely ordering again for Diwali.',
            },
            {
                rating: 5,
                title: 'Best way to sample KashBites',
                comment: 'Everything from the walnuts to the apricots tasted genuinely fresh. Great value compared to buying each item separately.',
            },
            {
                rating: 5,
                title: 'Classy packaging and top quality',
                comment: 'Sent this to my parents and they were thrilled with both the presentation and freshness.',
            },
        ],
    },
    generic: {
        balanced: [
            {
                rating: 4,
                title: 'Fresh quality, delivery took an extra day',
                comment: 'Cleanly sorted dry fruits with zero dust or stale smell. Courier took 5 days to reach us, but the airtight pouch preserved the crunch well.',
            },
            {
                rating: 5,
                title: 'Authentic taste, priced slightly premium',
                comment: 'Noticeably fresher than typical retail store packs. Price is a bit higher than local markets, yet the cleanliness makes it worth it.',
            },
            {
                rating: 4,
                title: 'Very clean and natural',
                comment: 'No artificial glaze or excess salt/sugar. Sizes vary slightly across the pack, which is normal for natural harvest.',
            },
            {
                rating: 4,
                title: 'Good snacking quality',
                comment: 'Crisp texture and pleasant aroma. Transferred into a glass jar at home since the pouch zip is a little light.',
            },
            {
                rating: 5,
                title: 'Fresh batch and hygienic packing',
                comment: 'Zero rancid pieces in the entire pouch. Would love a larger bulk pack option for regular monthly orders.',
            },
        ],
        fullPositive: [
            {
                rating: 5,
                title: 'Fresh, clean, and genuinely Kashmiri',
                comment: 'Great aroma right as you open the pouch. Every piece tasted fresh and wholesome.',
            },
            {
                rating: 5,
                title: 'Will definitely reorder',
                comment: 'Clean packaging, authentic taste, and great consistency from start to finish.',
            },
        ],
    },
};

function detectPoolKey(product) {
    const text = `${product.slug || ''} ${product.category || ''} ${product.name || ''}`.toLowerCase();
    if (text.includes('combo') || text.includes('collection') || text.includes('gift') || text.includes('box') || text.includes('trio') || text.includes('medley') || text.includes('mixed')) {
        return 'combo';
    }
    if (text.includes('raisin') || text.includes('kishmish')) return 'raisins';
    if (text.includes('pistachio') || text.includes('pista')) return 'pistachios';
    if (text.includes('apricot') || text.includes('khubani')) return 'apricots';
    if (text.includes('almond') || text.includes('mamra') || text.includes('badam')) return 'almonds';
    if (text.includes('walnut') || text.includes('giri') || text.includes('kernel') || text.includes('akhrot')) return 'walnuts';
    return 'generic';
}

function shuffle(array) {
    const copy = [...array];
    for (let i = copy.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
}

function randomInt(min, max) {
    return min + Math.floor(Math.random() * (max - min + 1));
}

const NINETY_DAYS_MS = 90 * 24 * 60 * 60 * 1000;
const ONE_DAY_MS = 24 * 60 * 60 * 1000;

function formatRelativeDate(timestampMs, nowMs) {
    const diffDays = Math.max(1, Math.floor((nowMs - timestampMs) / ONE_DAY_MS));
    if (diffDays === 1) return '1 day ago';
    if (diffDays < 7) return `${diffDays} days ago`;
    const diffWeeks = Math.floor(diffDays / 7);
    if (diffWeeks === 1) return '1 week ago';
    if (diffDays < 30) return `${diffWeeks} weeks ago`;
    const diffMonths = Math.floor(diffDays / 30);
    if (diffMonths === 1) return '1 month ago';
    return `${diffMonths} months ago`;
}

function buildReviewsForProduct(product, targetCount) {
    const poolKey = detectPoolKey(product);
    const pool = REVIEW_POOLS[poolKey];

    // Pick unique reviewers for this product
    const reviewers = shuffle(REVIEWERS).slice(0, targetCount);

    // Build a realistic mix: ~70-80% balanced (70-90% positive, 4-5 stars) and ~20-30% 100% positive
    const balancedPool = shuffle(pool.balanced);
    const fullPositivePool = shuffle(pool.fullPositive);

    const reviews = [];
    const nowMs = Date.now();
    const minMs = nowMs - NINETY_DAYS_MS;
    const maxMs = nowMs - ONE_DAY_MS;
    let bIdx = 0;
    let fIdx = 0;

    for (let i = 0; i < targetCount; i += 1) {
        const useFullPositive = Math.random() < 0.25 && fullPositivePool.length > 0;
        let template;

        if (useFullPositive) {
            template = fullPositivePool[fIdx % fullPositivePool.length];
            fIdx += 1;
        } else {
            template = balancedPool[bIdx % balancedPool.length];
            bIdx += 1;
        }

        // Ensure a mix of 4 and 5 stars (even if we wrap around templates)
        let rating = template.rating;
        if (i === 0) rating = 5;
        if (i === 1 && targetCount >= 5) rating = 4;

        const reviewer = reviewers[i];
        const tsMs = minMs + Math.floor(Math.random() * (maxMs - minMs));
        const createdAt = new Date(tsMs);
        const date = formatRelativeDate(tsMs, nowMs);

        reviews.push({
            productId: product._id.toString(),
            author: reviewer.author,
            location: reviewer.location,
            rating,
            title: template.title,
            comment: template.comment,
            images: [],
            verifiedBuyer: true,
            date,
            createdAt,
            updatedAt: createdAt,
        });
    }

    return reviews;
}

/**
 * Idempotent migration to seed 5-15 realistic 4-5 star reviews per product
 * and sync each product's rating and reviewCount.
 */
export async function runMigration() {
    await connectDB();

    const products = await Product.find({});
    let seededProducts = 0;
    let skippedProducts = 0;
    let totalReviewsInserted = 0;

    for (const product of products) {
        const productIdStr = product._id.toString();
        const existingCount = await Review.countDocuments({
            $or: [{ productId: productIdStr }, { productId: product.slug }],
        });

        if (existingCount >= 5) {
            skippedProducts += 1;
            continue;
        }

        const targetCount = randomInt(5, 15);
        const neededCount = Math.max(0, targetCount - existingCount);

        if (neededCount > 0) {
            const newReviews = buildReviewsForProduct(product, neededCount);
            await Review.insertMany(newReviews);
            totalReviewsInserted += newReviews.length;
        }

        const allReviews = await Review.find({
            $or: [{ productId: productIdStr }, { productId: product.slug }],
        }).select('rating').lean();

        const reviewCount = allReviews.length;
        const avgRating =
            reviewCount > 0
                ? Math.round((allReviews.reduce((sum, r) => sum + Number(r.rating || 5), 0) / reviewCount) * 10) / 10
                : product.rating;

        await Product.updateOne(
            { _id: product._id },
            { $set: { reviewCount, rating: avgRating } }
        );
        seededProducts += 1;
    }

    console.log(
        `[Migration] Product reviews seed complete — Products: ${products.length}, Seeded: ${seededProducts}, Skipped: ${skippedProducts}, Reviews inserted: ${totalReviewsInserted}`
    );

    return {
        totalProducts: products.length,
        seededProducts,
        skippedProducts,
        totalReviewsInserted,
    };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    runMigration()
        .then(async () => {
            await mongoose.disconnect().catch(() => {});
            process.exit(0);
        })
        .catch(async (err) => {
            console.error('[Migration] Product reviews seed failed:', err);
            await mongoose.disconnect().catch(() => {});
            process.exit(1);
        });
}
