import { pathToFileURL } from 'url';
import mongoose from 'mongoose';
import { connectDB } from '../connect.js';
import { Product } from '../models/products.model.js';
import { Review } from '../models/reviews.model.js';

const KASHMIR_LOCATIONS = new Set([
    'srinagar',
    'baramulla',
    'anantnag',
    'pulwama',
    'budgam',
    'kupwara',
    'sopore',
    'ganderbal',
    'kulgam',
    'shopian',
    'bandipora',
    'kashmir',
]);

const HINGLISH_LOCATIONS = new Set([
    'new delhi',
    'delhi',
    'noida',
    'gurugram',
    'chandigarh',
    'jammu',
    'lucknow',
    'jaipur',
    'pune',
    'mumbai',
    'ahmedabad',
    'kanpur',
    'bhopal',
    'dehradun',
    'nagpur',
    'ludhiana',
    'varanasi',
    'faridabad',
    'shimla',
    'indore',
]);

/**
 * Product-specific review pools across English, Hinglish, and Kashglish (Kashmiri in English).
 */
const REVIEW_TEXT_POOLS = {
    raisins: {
        kashglish: [
            {
                title: 'Ye chu zabardast kishmish',
                comment: 'Ye chu zabardas product, bilkul natural maza hai. No sugar coating, subah soak karne ke baad soft aur juicy ho jate hain.',
            },
            {
                title: 'Behtreen quality, asli kashmiri feel',
                comment: 'Poz wanan, online maaza aav ye kishmish khake. Saaf suthra pack, koi dandi ya mitti bilkul nahi thi.',
            },
            {
                title: 'Ghar mein sabko pasand aayi',
                comment: 'Bachi ti khosh, baday ti khosh! Kheer aur oats mein daal ke khaate hain, packing badi neat chhu.',
            },
            {
                title: 'Paisa wasool cheez chhu',
                comment: 'Market se thoda mehanga zaroor laga, magar quality dekh ke laga paisa wasool. Dobara order karunga zaroor.',
            },
        ],
        hinglish: [
            {
                title: 'Sab se best kishmish hai online mai',
                comment: 'Sab se best quality hai online mai! Ekdum clean aur naturally sweet, koi sticky ya artificial glaze nahi tha.',
            },
            {
                title: 'Jao aur khareedo bina soche',
                comment: 'Jao aur khareedo yaar, itni fresh aur plump raisins mujhe pehle kisi online brand se nahi mili. Packing bhi solid thi.',
            },
            {
                title: 'Paisa wasool product hai',
                comment: 'Paisa wasool kishmish hai. Raat ko bhigo ke subah khao, bilkul soft ho jati hain aur paani bhi ekdum saaf rehta hai.',
            },
            {
                title: 'Fresh stock aur zabardast taste',
                comment: 'Taste ekdum fresh harvest wala hai. Bas delivery ek din late hui, baaki quality 10/10 hai bhai.',
            },
            {
                title: 'Zip lock better ho sakta hai, quality mast hai',
                comment: 'Kishmish toh bahut tasty aur clean hai, bachon ko bhi pasand aayi. Maine airtight jar mein rakh diya kyunki zip thoda light laga.',
            },
            {
                title: 'Natural sweetness, no chemical taste',
                comment: 'Bazaar wali kishmish bohot meethi aur oily hoti hai, ye bilkul natural aur light sweet-tangy hai. Value pack lao jaldi!',
            },
        ],
        english: [
            {
                title: 'Naturally sweet, zero grit or stems',
                comment: 'Clean green raisins without any artificial sugar coating. A few pieces were slightly smaller, yet the softness beats supermarket kishmish easily.',
            },
            {
                title: 'Fresh and plump for daily soaking',
                comment: 'Soaked overnight, they plump up beautifully without leaving any residue in the water. Definitely reordering from KashBites.',
            },
            {
                title: 'Great for oats and desserts',
                comment: 'No dust or sticky clumping at all. Would love a 1kg family value option, otherwise really happy with this pouch.',
            },
            {
                title: 'Authentic taste and neat packaging',
                comment: 'Fresh batch with a pleasant aroma. Outer box had minor transit scuffing, but the inner resealable pouch arrived completely intact.',
            },
        ],
    },
    pistachios: {
        kashglish: [
            {
                title: 'Ye chu zabardast pista',
                comment: 'Ye chu zabardas product, har ek daana crunchy aur fresh chhu. Namak bilkul light hai, bilkul asli maza.',
            },
            {
                title: 'Khaas quality, maaza aav',
                comment: 'Aksar packet mein kadwe pista nikalte hain, isme ek bhi kharab nahi nikla. Shaam ki chai ke saath behtreen chhu.',
            },
            {
                title: 'Jaldi khatam ho gaya ghar mein',
                comment: 'Ghar mein kholte hi aadha pack ud gaya! Poz wanan, itni green aur crisp pista yahan kam hi milti hai.',
            },
            {
                title: 'Thoda price zyada, magar worth it',
                comment: 'Rate thoda high laga pehle, par quality dekh ke full paisa wasool chhu. Agli baar family pack mangwaunga.',
            },
        ],
        hinglish: [
            {
                title: 'Sab se best pista hai online mai',
                comment: 'Sab se best quality hai online mai! Ekdum crunchy aur bright green kernels, zero stale taste.',
            },
            {
                title: 'Jao aur khareedo, ekdum fresh hai',
                comment: 'Jao aur khareedo pista lovers! Bas 4-5 shells tightly band the, baaki saare haath se easily khul gaye.',
            },
            {
                title: 'Paisa wasool crunchy pistachios',
                comment: 'Paisa wasool item hai bhai. Salt zyada nahi hai aur natural nutty flavour aata hai. Kulfi ke upar bhi use kiya.',
            },
            {
                title: 'Zabardast crunch aur packing',
                comment: 'Delivery ek din late thi baarish ki wajah se, par vacuum-sealed pouch ke kaaran ekdum crisp pahunche.',
            },
            {
                title: 'Family pack lena chahiye tha',
                comment: '250g pack ghar mein do din bhi nahi chala. Taste mast hai, next time bada pack hi lunga.',
            },
            {
                title: 'Bilkul fresh stock, no bitter nuts',
                comment: 'Pehle jo brand liya tha usme bohot kadwe daane the. KashBites wale ekdum clean aur tasty hain.',
            },
        ],
        english: [
            {
                title: 'Super crunchy and zero stale nuts',
                comment: 'Vibrant green kernels, crisp bite, and clean packaging. Easily one of the best dry fruit purchases I have made online.',
            },
            {
                title: 'Lightly roasted feel, very natural',
                comment: 'Glad these are not drenched in salt. Size is medium-to-large, and almost all shells crack open easily by hand.',
            },
            {
                title: 'Fresh taste, tiny shell dust at bottom',
                comment: 'Crisp and tasty for evening snacking. There was a little shell dust at the bottom of the pouch, otherwise excellent quality.',
            },
            {
                title: 'Reliable freshness every time',
                comment: 'No bitter or shriveled nuts in my order. Packaging is sturdy—hope they introduce a lightly salted variant too.',
            },
        ],
    },
    apricots: {
        kashglish: [
            {
                title: 'Ye chu zabardast khubani',
                comment: 'Ye chu zabardas product! Bilkul sun-dried Ladakhi/Kashmiri taste, koi chemical ya orange dye bilkul nahi chhu.',
            },
            {
                title: 'Asli pahadi maza aav',
                comment: 'Ladakh trip ki yaad aa gayi khake. Saaf, seedless aur natural sweet-tangy taste chhu, ghar mein sabko pasand aaya.',
            },
            {
                title: 'Health ke liye behtreen cheez',
                comment: 'Mummy papa ko shaam ki chai ke saath bohot pasand aayi. 15 minute bhigo ke khao toh ekdum soft ho jati hai.',
            },
            {
                title: 'Natural chhu, artificial shine nahi',
                comment: 'Thode pieces chewy hain par asli dry fruit aise hi hote hain. Poz wanan, quality bohot achi chhu.',
            },
        ],
        hinglish: [
            {
                title: 'Sab se best apricots online mai',
                comment: 'Sab se best quality hai online mai! Bina sugar syrup aur sulfur ke asli sun-dried khubani milna mushkil hota hai.',
            },
            {
                title: 'Jao aur khareedo bina hesitation',
                comment: 'Jao aur khareedo agar pure khubani chahiye. Natural earthy sweetness hai, factory wali tarah artificial bright orange nahi.',
            },
            {
                title: 'Paisa wasool healthy snack',
                comment: 'Paisa wasool hai bhai. Post-lunch meetha khane ka mann ho toh healthy aur tasty option hai.',
            },
            {
                title: 'Clean aur seedless packing',
                comment: 'Pitted hain isliye khane mein easy hai. Zip lock thoda thicker ho sakta tha, maine glass jar mein shift kar liya.',
            },
            {
                title: 'Real mountain harvest taste',
                comment: 'Shape uniform nahi hai kyunki naturally sukhaye gaye hain, aur taste bilkul asli lagta hai. Delivery 4 din mein ho gayi.',
            },
            {
                title: 'Khatta meetha perfect balance',
                comment: 'Sweet aur tangy ka badiya balance hai. Koi grit ya dhool bilkul nahi thi pouch mein.',
            },
        ],
        english: [
            {
                title: 'Pure sun-dried goodness',
                comment: 'Finally found dried apricots without heavy preservatives or sugar syrup. Flavourful, naturally muted in color, and cleanly packed.',
            },
            {
                title: 'Great for soaking and snacking',
                comment: 'Eat them as-is or soak for 20 minutes to soften them up. Slightly pricey for 250g, yet very clean and fresh.',
            },
            {
                title: 'No artificial sweetness',
                comment: 'Much earthier and more authentic than sugary supermarket apricots. A couple of pieces were firmer, still very enjoyable.',
            },
            {
                title: 'Wholesome daily snack',
                comment: 'Sweetness varies slightly from piece to piece, which proves they are naturally dried. Will definitely buy again.',
            },
        ],
    },
    almonds: {
        kashglish: [
            {
                title: 'Ye chu asli Kashmiri Mamra badam',
                comment: 'Ye chu zabardas product! Subah bheego ke cheelne pe natural oil clearly dikhta hai, bilkul asli Kashmiri maza chhu.',
            },
            {
                title: 'California badam se lakh guna better',
                comment: 'Poz wanan, ek baar ye Mamra badam kha lo toh regular badam fike lagte hain. Zero kadwe daane nikle.',
            },
            {
                title: 'Behtreen quality, parents khosh',
                comment: 'Ghar mein mummy papa ke liye mangwaya tha. Unhe bohot pasand aaya, roz 5-6 subah khaate hain.',
            },
            {
                title: 'Paisa wasool chhu har daana',
                comment: 'Price thoda premium chhu par oil content aur meethas dekh ke poora paisa wasool hai.',
            },
        ],
        hinglish: [
            {
                title: 'Sab se best Mamra almonds online mai',
                comment: 'Sab se best quality hai online mai! Ekdum crunchy, oily aur sweet. Ek bhi badam kadwa nahi nikla.',
            },
            {
                title: 'Jao aur khareedo, asli Mamra hai',
                comment: 'Jao aur khareedo agar asli badam khana hai. Raat bhar bhigo ke subah aasani se chhilka utar jata hai.',
            },
            {
                title: 'Paisa wasool, family pack manga liya',
                comment: 'Paisa wasool product! Pehle single pack try kiya, finish hote hi family pack order kar diya.',
            },
            {
                title: 'Rich oiliness, size thoda alag-alag',
                comment: 'Almond size thoda uneven hai jo real Mamra mein normal hota hai. Taste ekdum creamy aur milky hai.',
            },
            {
                title: 'Fresh stock aur zero musty smell',
                comment: 'Pouch kholte hi fresh aroma aaya. Delhi 4 din mein deliver ho gaya, packing clean thi.',
            },
            {
                title: 'Health ke liye worth every rupee',
                comment: 'Thoda mehanga zaroor hai par quantity kam khani padti hai kyunki kaafi filling aur rich hain.',
            },
        ],
        english: [
            {
                title: 'High oil content, authentic Mamra crunch',
                comment: 'Noticeably richer than California almonds. Sizes vary slightly, which is typical of genuine Kashmiri Mamra badam.',
            },
            {
                title: 'Fresh and crisp, peels cleanly',
                comment: 'Soaked 6-7 every morning and every single one peeled cleanly with a sweet, milky kernel. Outer box had minor scuffing, pouch was fine.',
            },
            {
                title: 'Well-sorted batch, zero bitter nuts',
                comment: 'Almost no broken bits or shriveled pieces. Would love a 1kg pack with a slightly better per-kg rate.',
            },
            {
                title: 'Clean, fresh, and genuinely authentic',
                comment: 'You can see the natural oil when you crush them. KashBites quality has been consistently impressive.',
            },
        ],
    },
    walnuts: {
        kashglish: [
            {
                title: 'Ye chu zabardast Kashmiri akhrot giri',
                comment: 'Ye chu zabardas product! Light golden kernels aur bilkul taaza maza, ghar ke baagh wale akhrot ki yaad aa gayi.',
            },
            {
                title: 'Bilkul fresh, koi kadwa taste nahi',
                comment: 'Akhrot jaldi purana ho jata hai agar sahi store na ho, magar ye bilkul fresh aur buttery chhu.',
            },
            {
                title: 'Shell ka ek bhi tukda nahi',
                comment: 'Sabse badi tension giri mein shell bit aane ki hoti hai—poz wanan, is pack mein ek bhi nahi nikla. Behtreen packing!',
            },
            {
                title: 'Asli Srinagar harvest lagta hai',
                comment: 'Rich natural oil hai aur crunchy texture chhu. Subah nashta ke liye zabardast cheez hai.',
            },
        ],
        hinglish: [
            {
                title: 'Sab se best walnut giri online mai',
                comment: 'Sab se best quality hai online mai! Ekdum light-colored aur sweet kernels, zero rancid smell.',
            },
            {
                title: 'Jao aur khareedo, ekdum fresh giri hai',
                comment: 'Jao aur khareedo yaar. Bas transit mein 15% pieces toot gaye the par daily eating aur baking ke liye perfect hai.',
            },
            {
                title: 'Paisa wasool Kashmiri walnuts',
                comment: 'Paisa wasool deal! Local market se zyada clean aur fresh hai, aur koi bitter aftertaste nahi hai.',
            },
            {
                title: 'Zero shell fragments, clean pack',
                comment: 'Kisi bhi piece mein shell ka tukda nahi mila. Bas zip lock thoda tight hona chahiye tha.',
            },
            {
                title: 'Morning breakfast ke liye perfect',
                comment: 'Smoothies aur oats mein daal ke khaate hain. Natural size mix hai, machine-sorted fake look nahi.',
            },
            {
                title: 'Buttery crunch aur airtight pouch',
                comment: 'Courier ek din late hua par airtight pouch ki wajah se crunch bilkul intact raha. 500g single pouch bhi lao!',
            },
        ],
        english: [
            {
                title: 'Buttery, crisp, and completely fresh',
                comment: 'No bitterness or stale aftertaste whatsoever. Easily the cleanest Kashmiri walnut giri I have ordered online.',
            },
            {
                title: 'Light golden kernels, rich oils',
                comment: 'Fresh aroma right as you open the pouch. Mostly intact halves with a few smaller pieces, great value overall.',
            },
            {
                title: 'Zero shell bits and clean sorting',
                comment: 'Didn’t bite into a single stray shell fragment across the entire pouch. My whole family enjoys a handful every morning.',
            },
            {
                title: 'Top-notch Kashmiri harvest',
                comment: 'Crisp texture and pleasant mild sweetness. Neat, hygienic packaging and reliable dispatch from Srinagar.',
            },
        ],
    },
};

function detectProductKey(product) {
    // Check slug and name FIRST (ignore category because Raisins may be categorized differently)
    const primaryText = `${product.slug || ''} ${product.name || ''}`.toLowerCase();
    if (primaryText.includes('raisin') || primaryText.includes('kishmish')) return 'raisins';
    if (primaryText.includes('pistachio') || primaryText.includes('pista')) return 'pistachios';
    if (primaryText.includes('apricot') || primaryText.includes('khubani')) return 'apricots';
    if (primaryText.includes('almond') || primaryText.includes('mamra') || primaryText.includes('badam')) return 'almonds';
    if (primaryText.includes('walnut') || primaryText.includes('giri') || primaryText.includes('kernel') || primaryText.includes('akhrot')) return 'walnuts';

    const cat = String(product.category || '').toLowerCase();
    if (cat.includes('raisin')) return 'raisins';
    if (cat.includes('pistachio') || cat.includes('pista')) return 'pistachios';
    if (cat.includes('apricot')) return 'apricots';
    if (cat.includes('almond')) return 'almonds';
    return 'walnuts';
}

function pickLanguageBucket(location, index) {
    const loc = String(location || '').trim().toLowerCase();
    const isKashmir = [...KASHMIR_LOCATIONS].some((city) => loc.includes(city));
    if (isKashmir) {
        // Kashmiri buyers: mostly Kashglish with some Hinglish/English
        return index % 4 === 3 ? 'hinglish' : 'kashglish';
    }
    const isHinglish = [...HINGLISH_LOCATIONS].some((city) => loc.includes(city));
    if (isHinglish) {
        // North/West India buyers: mix of Hinglish, English, and occasional Kashglish
        const mod = index % 5;
        if (mod === 0 || mod === 2) return 'hinglish';
        if (mod === 4) return 'kashglish';
        return 'english';
    }
    // Rest of India (South/East): mostly English with natural Hinglish mix
    return index % 3 === 0 ? 'hinglish' : 'english';
}

function shuffle(arr) {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
}

/**
 * Migration: Updates all existing product review titles & comments to a natural mix
 * of English, Hinglish, and Kashglish (Kashmiri written in English) matched to each product.
 * Preserves existing createdAt, updatedAt, date, rating, author, and location.
 */
export async function runMigration() {
    await connectDB();

    const products = await Product.find({}).select('_id slug name category').lean();
    if (products.length === 0) {
        console.log('[Migration] No products found.');
        return { totalProducts: 0, updatedReviews: 0 };
    }

    const bulkOps = [];
    const perProductStats = [];

    for (const product of products) {
        const productIdStr = String(product._id);
        const reviews = await Review.find({
            $or: [{ productId: productIdStr }, { productId: product.slug }],
        }).select('_id location').lean();

        if (reviews.length === 0) continue;

        const poolKey = detectProductKey(product);
        const pool = REVIEW_TEXT_POOLS[poolKey];

        const buckets = {
            kashglish: shuffle(pool.kashglish),
            hinglish: shuffle(pool.hinglish),
            english: shuffle(pool.english),
        };
        const cursors = { kashglish: 0, hinglish: 0, english: 0 };

        reviews.forEach((review, idx) => {
            const lang = pickLanguageBucket(review.location, idx);
            const list = buckets[lang];
            const template = list[cursors[lang] % list.length];
            cursors[lang] += 1;

            bulkOps.push({
                updateOne: {
                    filter: { _id: review._id },
                    update: {
                        $set: {
                            title: template.title,
                            comment: template.comment,
                        },
                    },
                },
            });
        });

        perProductStats.push({
            product: product.name,
            pool: poolKey,
            count: reviews.length,
            mix: { ...cursors },
        });
    }

    let modifiedCount = 0;
    if (bulkOps.length > 0) {
        const res = await Review.collection.bulkWrite(bulkOps);
        modifiedCount = res.modifiedCount;
    }

    console.log(
        `[Migration] Localized review texts (EN/Hinglish/Kashglish) — Updated: ${modifiedCount}/${bulkOps.length}`,
        JSON.stringify(perProductStats)
    );

    return {
        totalProducts: products.length,
        totalReviews: bulkOps.length,
        updatedReviews: modifiedCount,
    };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    runMigration()
        .then(async () => {
            await mongoose.disconnect().catch(() => {});
            process.exit(0);
        })
        .catch(async (err) => {
            console.error('[Migration] Localize review texts failed:', err);
            await mongoose.disconnect().catch(() => {});
            process.exit(1);
        });
}
