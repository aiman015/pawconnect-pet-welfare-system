export const CARE_GUIDES_SEED = [
  {
    species: 'dog',
    title: 'Dog Care Guide',
    tagline: 'Loyal, social companions thriving on structure, exercise, and preventive care.',
    lifespan: '10–15 years',
    difficulty: 'Moderate Care',
    overview:
      'Dogs flourish with balanced nutrition, daily walks, consistent positive reinforcement, annual vaccinations, and safe indoor-outdoor living spaces.',
    ageProfiles: {
      young: {
        label: 'Puppy (0–12 mos)',
        focus: '3–4 small meals daily, socialization, core vaccine series, and crate/potty training.',
      },
      adult: {
        label: 'Adult (1–7 yrs)',
        focus: 'Twice-daily balanced meals, 45–90 mins exercise, dental brushing, and annual boosters.',
      },
      senior: {
        label: 'Senior (7+ yrs)',
        focus: 'Joint-friendly low-impact walks, bi-annual vet checkups, orthopedic bedding, and weight monitoring.',
      },
    },
    topics: [
      {
        key: 'foodAndNutrition',
        title: 'Food & Nutrition',
        summary: 'Complete AAFCO/WSAVA-aligned protein, healthy fats, fiber, and constant fresh water.',
        tips: [
          'Choose age- and breed-size-appropriate kibble or vet-approved home-cooked meals.',
          'Never feed chocolate, grapes, raisins, onions, garlic, xylitol, or cooked bones.',
          'Keep treats under 10% of daily caloric intake to prevent obesity.',
        ],
        ageSpecific: {
          young: 'High-protein, DHA-rich puppy formula for brain and bone growth.',
          adult: 'Balanced maintenance diet adjusted to activity level.',
          senior: 'Lower-calorie, joint-supportive (glucosamine/omega-3) senior formula.',
        },
      },
      {
        key: 'feedingRoutine',
        title: 'Feeding Routine',
        summary: 'Predictable meal schedules stabilize digestion and house-training.',
        tips: [
          'Serve meals at consistent morning and evening times.',
          'Avoid vigorous exercise 45 minutes before and after large meals.',
          'Wash food and water bowls daily with warm soapy water.',
        ],
        ageSpecific: {
          young: '3–4 measured meals per day until 6 months old.',
          adult: '2 measured meals per day with fresh water always available.',
          senior: '2–3 smaller, easily digestible portions if appetite dips.',
        },
      },
      {
        key: 'exerciseAndPlay',
        title: 'Exercise & Play',
        summary: 'Physical movement and sniff-walks prevent boredom and destructive habits.',
        tips: [
          'Provide daily brisk walks plus interactive fetch, tug, or puzzle feeders.',
          'Walk early morning or evening in hot summer weather to protect paw pads.',
          'Rotate chew-safe toys weekly to keep mental stimulation high.',
        ],
        ageSpecific: {
          young: 'Short 10–15 min play bursts; avoid overworking growing joints.',
          adult: '30–90 minutes daily depending on breed energy.',
          senior: 'Gentle 20–30 minute sniff walks on flat, soft surfaces.',
        },
      },
      {
        key: 'grooming',
        title: 'Grooming',
        summary: 'Coat brushing, nail trims, ear checks, and dental hygiene keep skin infections away.',
        tips: [
          'Brush coat 2–4 times weekly (daily for long-haired breeds) to prevent matting.',
          'Bathe every 4–8 weeks using pH-balanced dog shampoo only.',
          'Trim nails every 3–4 weeks and brush teeth 3+ times per week.',
        ],
        ageSpecific: {
          young: 'Gently handle paws, ears, and mouth early so grooming stays stress-free.',
          adult: 'Seasonal shedding deshedding sessions and regular ear inspections.',
          senior: 'Soft-bristle brushing and frequent sanitary trims for comfort.',
        },
      },
      {
        key: 'habitat',
        title: 'Habitat & Living Space',
        summary: 'A draft-free indoor resting spot, shaded outdoor yard, and secure fencing.',
        tips: [
          'Provide a washable, supportive bed in a quiet family corner.',
          'Secure electrical cords, toxic houseplants, and trash bins.',
          'Verify gates and balcony railings have no escape gaps.',
        ],
        ageSpecific: {
          young: 'Puppy-proofed playpen with safe chew toys and chew guards.',
          adult: 'Dedicated rest bed plus shaded cooling mat during warm months.',
          senior: 'Non-slip rugs on tile floors and low-entry orthopedic beds.',
        },
      },
      {
        key: 'hygieneAndCleaning',
        title: 'Hygiene & Cleaning',
        summary: 'Clean bedding, sanitized bowls, and prompt waste cleanup reduce parasites.',
        tips: [
          'Wash bedding covers weekly in pet-safe detergent.',
          'Pick up yard waste daily and clean indoor accidents with enzymatic cleaner.',
          'Inspect paws and belly after park walks for ticks or burrs.',
        ],
        ageSpecific: {
          young: 'Keep puppy pads and soiled bedding sanitized immediately.',
          adult: 'Monthly tick/flea environment check and toy washing.',
          senior: 'Keep waterproof liners handy for older dogs with bladder changes.',
        },
      },
      {
        key: 'basicBehavior',
        title: 'Basic Behavior',
        summary: 'Reward-based training builds trust, recall, and calm household manners.',
        tips: [
          'Use positive reinforcement (treats, praise, play) immediately for desired behavior.',
          'Teach core cues: Sit, Stay, Come, Leave It, and Loose-Leash Walking.',
          'Watch body language (yawning, tucked tail, stiff posture) for early stress signals.',
        ],
        ageSpecific: {
          young: 'Gentle socialization with people, sounds, and vaccinated dogs.',
          adult: 'Consistent boundaries and enrichment puzzles to curb barking.',
          senior: 'Be patient with hearing or vision changes; use gentle touch cues.',
        },
      },
      {
        key: 'vaccinationAndPreventiveCare',
        title: 'Vaccination & Preventive Care',
        summary: 'Core vaccines, deworming, and tick/flea/heartworm prevention protect longevity.',
        tips: [
          'Follow vet schedule for DHPPiL (Distemper, Parvo, Hepatitis, Parainfluenza, Lepto) and Rabies.',
          'Deworm every 3 months (or as advised by your vet) and maintain tick/flea prophylaxis.',
          'Keep vaccination cards and microchip numbers updated in PawConnect.',
        ],
        ageSpecific: {
          young: 'Puppy vaccine series at 6–8, 10–12, and 14–16 weeks + Rabies.',
          adult: 'Annual booster exams and yearly fecal/dental checks.',
          senior: 'Bi-annual wellness bloodwork and cardiac/renal screening.',
        },
      },
      {
        key: 'travelAndSafetyTips',
        title: 'Travel & Safety Tips',
        summary: 'Crash-tested restraints, ID tags, and hydration make every trip safe.',
        tips: [
          'Never leave a dog unattended in a parked car, even with cracked windows.',
          'Use a crash-tested harness or secured travel crate in vehicles.',
          'Always attach a readable ID collar tag and keep microchip info current.',
        ],
        ageSpecific: {
          young: 'Take short, positive car rides before long trips to prevent motion anxiety.',
          adult: 'Pack collapsible water bowl, leash, waste bags, and vaccination certificate.',
          senior: 'Use a car ramp to protect aging hips and schedule frequent potty breaks.',
        },
      },
    ],
    firstTimeOwnerChecklist: [
      'Collar with engraved ID tag + comfortable Y-shaped walking harness',
      'Stainless steel or ceramic food and water bowls',
      'Age-appropriate complete dog food & training treats',
      'Washable dog bed and safe chew toys',
      'Brush, nail clipper, dog shampoo, and enzymatic cleaner',
      'Registered local veterinarian & emergency clinic contact saved',
    ],
    emergencyPreparednessChecklist: [
      'Digital & printed copy of vaccination and medical history',
      '72-hour supply of dry food and bottled water',
      'Spare leash, muzzle (for pain-induced panic), and travel crate',
      'Pet first-aid kit (gauze, vet wrap, saline, antiseptic, tweezers)',
      'Emergency vet 24/7 phone number and transport plan',
    ],
  },
  {
    species: 'cat',
    title: 'Cat Care Guide',
    tagline: 'Curious, affectionate companions that thrive in enriched, quiet, vertical spaces.',
    lifespan: '12–18 years',
    difficulty: 'Beginner Friendly',
    overview:
      'Cats are obligate carnivores needing protein-rich hydration, spotless litter boxes, vertical perches, scratching posts, and annual preventive checkups.',
    ageProfiles: {
      young: {
        label: 'Kitten (0–12 mos)',
        focus: 'Frequent kitten wet/dry meals, litter box intro, socialization, and core FVRCP + Rabies.',
      },
      adult: {
        label: 'Adult (1–8 yrs)',
        focus: 'Portion control, interactive wand play, hydration fountains, and annual wellness exams.',
      },
      senior: {
        label: 'Senior (8+ yrs)',
        focus: 'Low-entry litter boxes, warm heated beds, kidney/thyroid checks, and gentle brushing.',
      },
    },
    topics: [
      {
        key: 'foodAndNutrition',
        title: 'Food & Nutrition',
        summary: 'Obligate carnivores requiring animal protein, taurine, and high moisture.',
        tips: [
          'Include wet canned food alongside dry kibble to support urinary & kidney health.',
          'Avoid cow milk, onions, garlic, grapes, lilies, and raw fish bones.',
          'Place water bowls or a fountain away from the food bowl and litter box.',
        ],
        ageSpecific: {
          young: 'Calorie-dense kitten food up to 12 months.',
          adult: 'Measured indoor-cat formula to maintain lean body condition.',
          senior: 'Easy-to-chew wet diets supporting kidney and joint health.',
        },
      },
      {
        key: 'feedingRoutine',
        title: 'Feeding Routine',
        summary: 'Multiple small meals mimic natural feline hunting rhythms.',
        tips: [
          'Feed 2–3 scheduled portions rather than unlimited free-feeding for indoor cats.',
          'Try puzzle feeders to slow fast eaters and add mental enrichment.',
          'Discard uneaten wet food after 2 hours at room temperature.',
        ],
        ageSpecific: {
          young: '3–4 small meals daily.',
          adult: '2–3 measured meals daily.',
          senior: '3–4 smaller meals for gentle digestion.',
        },
      },
      {
        key: 'exerciseAndPlay',
        title: 'Exercise & Play',
        summary: 'Hunt-catch-eat play sessions prevent night zoomies and stress.',
        tips: [
          'Play 10–15 minutes twice daily with feather wands before evening meals.',
          'Provide tall cat trees and window perches for bird-watching.',
          'Put away string/ribbon toys after supervised play so they are not swallowed.',
        ],
        ageSpecific: {
          young: 'High-energy gentle chasing games; avoid letting kittens bite bare hands.',
          adult: 'Climbing towers, crinkle tunnels, and foraging toys.',
          senior: 'Slow-paced wand toys at floor level to keep joints nimble.',
        },
      },
      {
        key: 'grooming',
        title: 'Grooming',
        summary: 'Regular brushing cuts hairballs and helps spot skin bumps early.',
        tips: [
          'Brush short-haired cats weekly and long-haired cats daily.',
          'Trim only the sharp clear tips of front claws every 2–3 weeks.',
          'Most healthy cats self-groom and rarely need full baths unless soiled.',
        ],
        ageSpecific: {
          young: 'Introduce gentle brushing and paw touches early.',
          adult: 'Monitor coat glossiness—dullness can signal stress or diet gaps.',
          senior: 'Help seniors groom hard-to-reach lower back fur.',
        },
      },
      {
        key: 'habitat',
        title: 'Habitat & Living Space',
        summary: 'Safe indoor territory with vertical shelves, hiding boxes, and sturdy scratchers.',
        tips: [
          'Keep windows and balconies fitted with secure mesh screens.',
          'Provide both vertical and horizontal sisal/cardboard scratching posts.',
          'Remove toxic plants—especially true lilies, which are fatal to cats.',
        ],
        ageSpecific: {
          young: 'Block tight gaps behind appliances and secure dangling blind cords.',
          adult: 'Create quiet high perches away from noisy household traffic.',
          senior: 'Add pet steps to favorite couches and beds.',
        },
      },
      {
        key: 'hygieneAndCleaning',
        title: 'Hygiene & Cleaning',
        summary: 'Rule of thumb: 1 litter box per cat, plus 1 extra, scooped daily.',
        tips: [
          'Scoop clumping litter at least once or twice every day.',
          'Wash the entire litter tray with mild unscented soap every 2–3 weeks.',
          'Choose unscented, low-dust litter placed in quiet, accessible corners.',
        ],
        ageSpecific: {
          young: 'Use shallow, non-clumping litter initially if kittens taste litter.',
          adult: 'Keep boxes separate from food/water stations.',
          senior: 'Switch to low-entry boxes for arthritic hips.',
        },
      },
      {
        key: 'basicBehavior',
        title: 'Basic Behavior',
        summary: 'Respecting feline body language builds deep trust and prevents scratching.',
        tips: [
          'Slow blinks mean affection; flattened ears or swishing tail mean "give me space."',
          'Redirect scratching onto posts near sofas rather than scolding.',
          'Introduce new pets slowly over 1–2 weeks using scent swapping.',
        ],
        ageSpecific: {
          young: 'Gentle handling by visitors builds confident adult cats.',
          adult: 'Maintain steady meal and play routines during household changes.',
          senior: 'Watch for sudden litter-box misses or nighttime vocalizing—consult a vet.',
        },
      },
      {
        key: 'vaccinationAndPreventiveCare',
        title: 'Vaccination & Preventive Care',
        summary: 'Indoor cats still need core vaccines, parasite prevention, and dental checks.',
        tips: [
          'Core vaccines: FVRCP (Feline Viral Rhinotracheitis, Calicivirus, Panleukopenia) & Rabies.',
          'Deworm periodically and use vet-approved feline-only flea/ear-mite drops.',
          'Never use dog flea treatments (permethrin) on cats—they are highly toxic.',
        ],
        ageSpecific: {
          young: 'Kitten series starting around 8 weeks + Rabies + spay/neuter consult.',
          adult: 'Annual vet exam and dental tartar inspection.',
          senior: 'Bi-annual blood/urine screening for kidney and thyroid health.',
        },
      },
      {
        key: 'travelAndSafetyTips',
        title: 'Travel & Safety Tips',
        summary: 'Hard-sided, familiar carriers keep cats calm and secure in transit.',
        tips: [
          'Leave the carrier out at home with a cozy blanket so it feels like a safe den.',
          'Always secure the carrier with a seatbelt in the car.',
          'Use a breakaway collar with ID tag and keep microchip details updated.',
        ],
        ageSpecific: {
          young: 'Practice short 5-minute carrier trips early.',
          adult: 'Cover the carrier with a breathable light towel in busy vet waiting rooms.',
          senior: 'Line the carrier with absorbent soft pads for comfort.',
        },
      },
    ],
    firstTimeOwnerChecklist: [
      'Sturdy top- or front-loading cat carrier',
      'Litter box (1 per cat + 1 extra), scoop, and unscented litter',
      'Tall sisal scratching post and cozy resting bed',
      'Ceramic/stainless food bowls + water fountain',
      'Breakaway collar with ID tag + interactive wand toys',
      'Cat brush, claw trimmer, and vet contact saved',
    ],
    emergencyPreparednessChecklist: [
      'Ready-to-grab hard carrier with familiar blanket',
      'Vaccination card & medical allergies summary',
      '3-day supply of wet/dry food and bottled water',
      'Travel litter tray with small zip-bag of litter',
      '24/7 emergency vet clinic phone & route',
    ],
  },
  {
    species: 'rabbit',
    title: 'Rabbit Care Guide',
    tagline: 'Gentle, intelligent herbivores needing unlimited hay, space to hop, and exotic-vet care.',
    lifespan: '8–12 years',
    difficulty: 'Moderate Care',
    overview:
      'Rabbits need 80% grass hay in their diet, roomy exercise pens (never tiny wire cages), careful temperature control, and rabbit-savvy veterinarians.',
    ageProfiles: {
      young: {
        label: 'Kit / Young (0–6 mos)',
        focus: 'Alfalfa hay & pellets alongside gentle handling and early litter training.',
      },
      adult: {
        label: 'Adult (6 mos–5 yrs)',
        focus: 'Unlimited Timothy/orchard hay, leafy greens, daily floor time, and spay/neuter.',
      },
      senior: {
        label: 'Senior (5+ yrs)',
        focus: 'Soft padded flooring for hocks, dental checks, and monitoring appetite/droppings.',
      },
    },
    topics: [
      {
        key: 'foodAndNutrition',
        title: 'Food & Nutrition',
        summary: '80% fresh grass hay keeps teeth worn down and digestion moving safely.',
        tips: [
          'Provide unlimited Timothy, orchard, or meadow hay 24/7.',
          'Offer 1–2 cups of rabbit-safe leafy greens daily (romaine, cilantro, parsley); avoid iceberg lettuce.',
          'Limit pellets to a small measured portion and keep sugary fruit treats tiny.',
        ],
        ageSpecific: {
          young: 'Alfalfa hay and young-rabbit pellets until ~6–7 months.',
          adult: 'Timothy/orchard hay + measured timothy pellets + leafy greens.',
          senior: 'Maintain weight with soft hay leaves and regular molar checks.',
        },
      },
      {
        key: 'feedingRoutine',
        title: 'Feeding Routine',
        summary: 'Continuous grazing is vital—if a rabbit stops eating for 12 hours, call a vet urgently.',
        tips: [
          'Top up fresh hay twice daily and provide heavy ceramic water bowls.',
          'Introduce any new vegetable gradually over several days.',
          'Monitor fecal pellets daily: round, uniform, plentiful droppings mean healthy gut motility.',
        ],
        ageSpecific: {
          young: 'Introduce leafy greens slowly after 12 weeks old.',
          adult: 'Morning greens + unlimited hay + small evening pellet scoop.',
          senior: 'Ensure water bowl is easy to reach without straining the neck.',
        },
      },
      {
        key: 'exerciseAndPlay',
        title: 'Exercise & Play',
        summary: 'Binkies, tunnels, and willow chew toys keep rabbits happy and agile.',
        tips: [
          'Provide at least 4 hours daily in a bunny-proofed room or large X-pen.',
          'Offer untreated cardboard castles, seagrass mats, and apple/willow chew sticks.',
          'Cover slippery floors with cotton rugs for safe traction.',
        ],
        ageSpecific: {
          young: 'Supervised short bursts in safe carpeted pens.',
          adult: 'Obstacle tunnels and foraging boxes filled with hay.',
          senior: 'Gentle ground-level exploration with no high jumps.',
        },
      },
      {
        key: 'grooming',
        title: 'Grooming',
        summary: 'Never bathe a rabbit in water—brush molting fur gently instead.',
        tips: [
          'Brush weekly (and daily during seasonal molts) so fur is not ingested.',
          'Never submerge a rabbit in water; spot-clean only with a damp cloth if needed.',
          'Trim nails every 4–6 weeks carefully avoiding the pink quick.',
        ],
        ageSpecific: {
          young: 'Short gentle brushing sessions with calm voice.',
          adult: 'Check scent glands and hindquarters weekly for cleanliness.',
          senior: 'Extra gentle grooming around arthritic hips.',
        },
      },
      {
        key: 'habitat',
        title: 'Habitat & Living Space',
        summary: 'Indoor exercise pens (at least 4x4 ft + run time) protect from heat and predators.',
        tips: [
          'Avoid wire-bottom cages which cause painful sore hocks.',
          'Keep indoor temperatures cool (15–24°C); rabbits overheat rapidly above 27°C.',
          'Cover all electrical wires with cord protectors—rabbits love chewing cords.',
        ],
        ageSpecific: {
          young: 'Smaller bar spacing on pens so tiny kits cannot squeeze out.',
          adult: 'Spacious X-pen with hidey house, litter tray, and hay rack.',
          senior: 'Memory foam bathmats topped with fleece for sore joints.',
        },
      },
      {
        key: 'hygieneAndCleaning',
        title: 'Hygiene & Cleaning',
        summary: 'Rabbits naturally litter-train easily using paper-based bedding.',
        tips: [
          'Line litter box with paper pellets or kiln-dried pine—never clay/clumping cat litter.',
          'Place fresh hay at one end of the litter box to encourage good habits.',
          'Clean litter tray every 1–2 days with diluted white vinegar and rinse well.',
        ],
        ageSpecific: {
          young: 'Expect occasional stray pellets until neutered/spayed.',
          adult: 'Spot-clean daily and sanitize pen weekly.',
          senior: 'Use low-threshold litter trays to avoid hip strain.',
        },
      },
      {
        key: 'basicBehavior',
        title: 'Basic Behavior',
        summary: 'Rabbits prefer staying with all four feet on the floor—sit at their level to bond.',
        tips: [
          'Avoid picking up rabbits unnecessarily; support both chest and hindquarters firmly if lifting.',
          'Thumping signals alarm; tooth purring and flopping on their side mean pure comfort.',
          'Bonded pairs thrive together once both are spayed/neutered.',
        ],
        ageSpecific: {
          young: 'Sit quietly on the floor letting the kit approach you.',
          adult: 'Respect hideout spaces—never reach abruptly into a sleeping box.',
          senior: 'Keep household noises calm and predictable.',
        },
      },
      {
        key: 'vaccinationAndPreventiveCare',
        title: 'Vaccination & Preventive Care',
        summary: 'Exotic-savvy vet exams, GI stasis awareness, and dental checks save lives.',
        tips: [
          'Find an exotic/rabbit-experienced vet before an emergency happens.',
          'Ask your vet about RHDV2 / Myxomatosis vaccines depending on your region.',
          'Treat appetite loss, hunched posture, or tiny/absent droppings as an immediate vet emergency.',
        ],
        ageSpecific: {
          young: 'Schedule spay/neuter consultation around 4–6 months.',
          adult: 'Annual exotic vet exam checking front incisors and back molars.',
          senior: '6-monthly checkups for arthritis and dental spurs.',
        },
      },
      {
        key: 'travelAndSafetyTips',
        title: 'Travel & Safety Tips',
        summary: 'Cool, well-ventilated carriers lined with hay reduce travel stress.',
        tips: [
          'Line carrier with a grippy towel plus a handful of hay and watery greens.',
          'Protect from direct sun and heat during car rides.',
          'Never leave rabbits unattended outdoors where stray predators or heatstroke threaten.',
        ],
        ageSpecific: {
          young: 'Keep trips brief and quiet.',
          adult: 'Pack spare hay, syringe water bottle, and exotic vet contact.',
          senior: 'Minimize travel duration and pad carrier sides softly.',
        },
      },
    ],
    firstTimeOwnerChecklist: [
      'Large indoor X-pen + soft washable fleece/cotton floor mats',
      'Cat-sized litter box + paper-based litter (NO clumping clay)',
      'Fresh Timothy/orchard hay + heavy ceramic water bowl',
      'Hideaway cardboard/wood box and untreated chew toys',
      'Cord protectors for every reachable room wire',
      'Verified exotic/rabbit veterinarian saved in PawConnect',
    ],
    emergencyPreparednessChecklist: [
      'Hard pet carrier with non-slip towel',
      'Critical Care herbivore recovery powder & feeding syringes',
      '48-hour supply of hay, pellets, and clean water',
      'Exotic 24/7 vet contact (GI stasis is urgent!)',
      'Cool packs wrapped in towels for summer power outages',
    ],
  },
  {
    species: 'bird',
    title: 'Bird Care Guide',
    tagline: 'Bright, vocal companions needing clean air, daily foraging, and social interaction.',
    lifespan: '5–30+ years (species dependent)',
    difficulty: 'Dedicated Care',
    overview:
      'Pet birds (budgies, cockatiels, lovebirds, conures, parrots) require spacious horizontal-bar cages, varied natural perches, pellet-and-veggie diets, and strict household air safety.',
    ageProfiles: {
      young: {
        label: 'Fledgling / Young',
        focus: 'Gentle hand-taming, varied healthy foods early, and safe low perches.',
      },
      adult: {
        label: 'Adult',
        focus: 'Daily out-of-cage flight/play time, foraging puzzles, and annual avian vet exams.',
      },
      senior: {
        label: 'Senior',
        focus: 'Flat platform perches, warm draft-free placement, and easy-access bowls.',
      },
    },
    topics: [
      {
        key: 'foodAndNutrition',
        title: 'Food & Nutrition',
        summary: 'Seeds alone cause malnutrition—combine quality pellets, fresh veggies, and limited seeds.',
        tips: [
          'Offer 60–70% formulated avian pellets plus chopped leafy greens, bell peppers, and carrots.',
          'NEVER feed avocado, chocolate, caffeine, alcohol, onion, garlic, or apple seeds.',
          'Change drinking water twice daily to prevent bacterial film.',
        ],
        ageSpecific: {
          young: 'Introduce finely chopped veggies and soaked pellets early.',
          adult: 'Balanced pellet + fresh chop + foraging seeds/nuts as rewards.',
          senior: 'Softened pellets or warm mashed veggies if beak sensitivity develops.',
        },
      },
      {
        key: 'feedingRoutine',
        title: 'Feeding Routine',
        summary: 'Fresh morning chop and evening dry pellets keep intake clean and predictable.',
        tips: [
          'Remove perishable fresh fruit/veggie chop after 2–3 hours.',
          'Use stainless steel bowls positioned away from overhead perches so droppings stay out.',
          'Monitor daily food consumption—fluffed feathers + untouched bowls indicate illness.',
        ],
        ageSpecific: {
          young: 'Confirm weaned chicks are eating steadily on their own.',
          adult: 'Morning fresh chop + all-day pellets + evening foraging snack.',
          senior: 'Place extra bowls near favorite resting perches.',
        },
      },
      {
        key: 'exerciseAndPlay',
        title: 'Exercise & Play',
        summary: 'Out-of-cage flight or climbing time and shreddable toys prevent feather plucking.',
        tips: [
          'Provide 2+ hours daily supervised out-of-cage time in a closed-window room.',
          'Rotate natural wood, paper, and foraging toys weekly.',
          'Keep ceiling fans OFF whenever your bird is outside the cage.',
        ],
        ageSpecific: {
          young: 'Short gentle perch-training sessions ("Step Up").',
          adult: 'Playstands, rope bridges, and foraging cups.',
          senior: 'Low climbing ladders and gentle enrichment.',
        },
      },
      {
        key: 'grooming',
        title: 'Grooming',
        summary: 'Warm misting baths keep plumage sleek; leave major beak/nail trims to avian vets.',
        tips: [
          'Offer shallow lukewarm bathing dishes or gentle spray misting 2–3 times weekly.',
          'Provide natural varied-diameter branches to wear nails naturally.',
          'Never attempt wing clipping or beak trimming without avian vet training.',
        ],
        ageSpecific: {
          young: 'Introduce gentle water misting on warm mornings.',
          adult: 'Support heavy pinfeather molts with extra baths.',
          senior: 'Check feet pads for bumblefoot pressure sores.',
        },
      },
      {
        key: 'habitat',
        title: 'Habitat & Living Space',
        summary: 'Wider cages with safe bar spacing and ZERO PTFE/Teflon cooking fumes.',
        tips: [
          'CRITICAL: Non-stick Teflon/PTFE cookware fumes, aerosols, scented candles, and smoke are rapidly fatal to birds.',
          'Choose wide cages with species-safe bar spacing and powder-coated or stainless steel bars.',
          'Allow 10–12 hours of quiet, dark sleep nightly using a breathable cage cover.',
        ],
        ageSpecific: {
          young: 'Lower perches to prevent falls while learning balance.',
          adult: 'Include natural wood perches of varying widths for foot health.',
          senior: 'Add padded flat platform perches.',
        },
      },
      {
        key: 'hygieneAndCleaning',
        title: 'Hygiene & Cleaning',
        summary: 'Daily cage paper changes prevent respiratory and fungal issues.',
        tips: [
          'Line tray with plain newspaper or butcher paper (not dusty wood shavings) and swap daily.',
          'Scrub perches and grates weekly using bird-safe vinegar solution and dry thoroughly.',
          'Sanitize food and water dishes daily.',
        ],
        ageSpecific: {
          young: 'Extra hygiene while immunity matures.',
          adult: 'Check droppings daily—normal droppings have formed feces, white urates, and clear liquid.',
          senior: 'Ensure cage corners stay dry and draft-free.',
        },
      },
      {
        key: 'basicBehavior',
        title: 'Basic Behavior',
        summary: 'Birds communicate subtly—respect body cues and reward calm vocalizing.',
        tips: [
          'Learn "Step Up" using gentle positive treats rather than forcing fingers.',
          'Avoid petting down the back/under wings (triggers hormonal frustration)—stick to head/neck scratches if welcomed.',
          'Reward quiet whistles instead of reacting loudly to screaming.',
        ],
        ageSpecific: {
          young: 'Build trust slowly by sitting beside the cage and talking softly.',
          adult: 'Consistent sleep schedule curbs hormonal irritability.',
          senior: 'Maintain calm routines and familiar perch layouts.',
        },
      },
      {
        key: 'vaccinationAndPreventiveCare',
        title: 'Vaccination & Preventive Care',
        summary: 'Birds hide illness well—annual avian vet exams and weight tracking are essential.',
        tips: [
          'Weigh your bird weekly on a gram scale; sudden weight drops are an early warning.',
          'Quarantine any new bird for 30 days in a separate airspace before introductions.',
          'Fluffed posture, tail-bobbing while breathing, or sitting on the cage floor require urgent avian vet care.',
        ],
        ageSpecific: {
          young: 'Baseline avian checkup and disease screening.',
          adult: 'Annual physical + fecal/gram stain check.',
          senior: 'Bi-annual avian wellness exam.',
        },
      },
      {
        key: 'travelAndSafetyTips',
        title: 'Travel & Safety Tips',
        summary: 'Small breathable travel cages prevent wing injury during vet visits.',
        tips: [
          'Use a dedicated travel carrier with one low secure perch and a soft towel floor.',
          'Keep away from direct AC blasts or hot sunlight in transit.',
          'Keep doors and windows latched whenever a bird is uncaged.',
        ],
        ageSpecific: {
          young: 'Acclimate to the travel carrier with millet treats.',
          adult: 'Bring wet cucumber/fruit pieces for hydration on trips.',
          senior: 'Pad travel carrier bottom softly.',
        },
      },
    ],
    firstTimeOwnerChecklist: [
      'Spacious powder-coated/stainless cage with proper bar spacing',
      'Natural wood perches of varied diameters (not only smooth dowels)',
      'Stainless steel food/water bowls + avian pellets',
      'Shreddable foraging toys + cuttlebone/mineral block',
      'PTFE/Teflon-free kitchen cookware check completed',
      'Avian veterinarian contact saved in PawConnect',
    ],
    emergencyPreparednessChecklist: [
      'Small travel carrier ready with soft floor towel',
      'Cornstarch/styptic powder for minor broken blood feathers',
      '3-day supply of pellets and bottled water',
      'Breathable dark cage cover to reduce panic',
      '24/7 avian/exotic clinic contact',
    ],
  },
  {
    species: 'fish',
    title: 'Fish Care Guide',
    tagline: 'Peaceful aquatic ecosystems thriving on cycled water, steady temperature, and gentle care.',
    lifespan: '3–15+ years (species dependent)',
    difficulty: 'Moderate Care',
    overview:
      'Healthy aquarium fish depend on invisible water chemistry! Properly cycling your tank before adding fish, conditioning tap water, and avoiding overfeeding are the keys to thriving fish.',
    ageProfiles: {
      young: {
        label: 'Juvenile / Fry',
        focus: 'Fine crushed flakes/micro-pellets, gentle filter intake sponge, and pristine water.',
      },
      adult: {
        label: 'Adult',
        focus: 'Weekly 20–30% water changes, balanced species stocking, and enrichment plants.',
      },
      senior: {
        label: 'Mature / Senior',
        focus: 'Gentle water flow, consistent temperature, and close watch for swim-bladder or fin issues.',
      },
    },
    topics: [
      {
        key: 'foodAndNutrition',
        title: 'Food & Nutrition',
        summary: 'Species-tailored flakes, sinking pellets, or blanched veggies fed sparingly.',
        tips: [
          'Match food type (herbivore, carnivore, omnivore) and floating/sinking style to your fish.',
          'Feed only what fish consume cleanly within 2 minutes.',
          'Avoid cheap expired flakes; store fish food sealed away from light and humidity.',
        ],
        ageSpecific: {
          young: 'Micro-granules or crushed flakes 2–3 times daily in tiny pinches.',
          adult: '1–2 tiny feedings daily with 1 fasting day per week if advised for species.',
          senior: 'Easily digestible pre-soaked pellets.',
        },
      },
      {
        key: 'feedingRoutine',
        title: 'Feeding Routine',
        summary: 'Overfeeding is the #1 cause of toxic ammonia spikes in home tanks.',
        tips: [
          'Use a feeding ring for floating foods so food does not scatter into filters.',
          'Siphon out any uneaten food settling on gravel after 5 minutes.',
          'Never dump extra food before a weekend trip—use measured pillboxes for sitters.',
        ],
        ageSpecific: {
          young: 'Tiny frequent portions without clouding water.',
          adult: 'Consistent morning or morning/evening pinches.',
          senior: 'Hand-target slow swimmers so tankmates do not steal all food.',
        },
      },
      {
        key: 'exerciseAndPlay',
        title: 'Exercise & Enrichment',
        summary: 'Swim lanes, live plants, driftwood, and caves foster natural exploring.',
        tips: [
          'Keep open swimming space alongside planted cover and smooth hiding caves.',
          'Maintain a consistent 8–10 hour day/night light cycle with a timer.',
          'Avoid tapping on aquarium glass, which causes shockwaves and stress.',
        ],
        ageSpecific: {
          young: 'Dense floating plants offer comforting cover.',
          adult: 'Natural scaping encourages active schooling behavior.',
          senior: 'Calm resting leaves near the water surface (especially for bettas).',
        },
      },
      {
        key: 'grooming',
        title: 'Appearance & Health Checks',
        summary: 'Inspect fins, scales, gills, and swimming posture daily during feeding.',
        tips: [
          'Watch for white salt-like spots (ich), frayed fins, clamped fins, or rapid gill movement.',
          'Never handle fish with dry hands or rough nets—keep wet silicone/soft mesh nets.',
          'Check heater thermometer daily to verify safe species temperature.',
        ],
        ageSpecific: {
          young: 'Verify healthy growth and even coloration.',
          adult: 'Monitor peaceful tankmate compatibility (no fin-nipping).',
          senior: 'Slightly gentler filter baffle if swimming slows.',
        },
      },
      {
        key: 'habitat',
        title: 'Habitat & Living Space',
        summary: 'Proper tank volume, nitrogen cycling, filter, and heater (for tropical fish).',
        tips: [
          'Always cycle a new aquarium (establishing beneficial bacteria) before stocking heavily.',
          'Research true adult size—common goldfish grow huge and need large filtered tanks, not bowls.',
          'Use an aquarium lid to prevent jumping and slow evaporation.',
        ],
        ageSpecific: {
          young: 'Intake sponge covers prevent tiny fish from being pulled into filters.',
          adult: 'Provide enough gallons per fish and compatible water parameters.',
          senior: 'Keep tank away from direct sunlight, AC vents, and loud speakers.',
        },
      },
      {
        key: 'hygieneAndCleaning',
        title: 'Hygiene & Cleaning',
        summary: 'Partial water changes keep beneficial bacteria alive while removing nitrates.',
        tips: [
          'Perform 20–30% water changes weekly using a gravel vacuum and water dechlorinator.',
          'NEVER scrub all filter media with tap water—rinse sponges gently in old tank water.',
          'Test ammonia (0 ppm), nitrite (0 ppm), nitrate (<20–40 ppm), and pH regularly.',
        ],
        ageSpecific: {
          young: 'Frequent small water changes (15%) protect sensitive fry.',
          adult: 'Weekly 25% water change + algae glass wipe.',
          senior: 'Avoid sudden temperature swings when adding new conditioned water.',
        },
      },
      {
        key: 'basicBehavior',
        title: 'Basic Behavior',
        summary: 'Schooling species need groups; territorial species need clear visual barriers.',
        tips: [
          'Keep schooling fish (tetras, rasboras, corydoras) in groups of 6+.',
          'House male bettas singly; avoid mixing aggressive fin-nippers with slow long-finned fish.',
          'Quarantine new fish in a separate tank for 2–3 weeks before adding to a main aquarium.',
        ],
        ageSpecific: {
          young: 'Acclimate slowly via drip or floated bag method.',
          adult: 'Notice normal active foraging vs hiding/gasping at the surface.',
          senior: 'Rest calmly on smooth decor without alarm.',
        },
      },
      {
        key: 'vaccinationAndPreventiveCare',
        title: 'Preventive Care & Water Safety',
        summary: 'Clean cycled water is the best medicine—never guess medications blindly.',
        tips: [
          'Always dose water conditioner (dechlorinator) before tap water touches the tank.',
          'Keep hands free of soap, lotion, or perfume before reaching into tank water.',
          'Consult an aquatic vet or experienced aquarist before dosing antibiotics or copper.',
        ],
        ageSpecific: {
          young: 'Monitor water hardness and steady pH.',
          adult: 'Keep an inexpensive liquid water-test kit on hand.',
          senior: 'Maintain pristine low-nitrate water.',
        },
      },
      {
        key: 'travelAndSafetyTips',
        title: 'Travel & Power Safety',
        summary: 'Drip loops on cords and battery air pumps protect tanks during outages.',
        tips: [
          'Form U-shaped drip loops on every power cord below the wall socket.',
          'Keep a battery-operated air pump ready for power outages to keep oxygen flowing.',
          'For moves, transport fish in breathable fish bags inside an insulated cooler.',
        ],
        ageSpecific: {
          young: 'Minimize transport stress and keep temperature insulated.',
          adult: 'Do not feed 24 hours prior to moving tanks to keep bag water clean.',
          senior: 'Keep filter media wet in tank water during moves to save beneficial bacteria.',
        },
      },
    ],
    firstTimeOwnerChecklist: [
      'Appropriately sized glass aquarium with lid (no tiny bowls)',
      'Filter + adjustable aquarium heater (for tropical species) + thermometer',
      'Liquid water conditioner (dechlorinator) & freshwater master test kit',
      'Gravel vacuum siphon + dedicated aquarium-only bucket (never used with soap)',
      'Smooth substrate, hiding caves, and live or silk plants',
      'Nitrogen cycle knowledge & species compatibility verified',
    ],
    emergencyPreparednessChecklist: [
      'Battery-powered air pump + extra batteries & air stone',
      'Water conditioner & bottled spring water backup',
      'Spare heater or thermal insulation blanket for winter outages',
      'Liquid ammonia/nitrite test kit',
      'Clean hospital/quarantine container ready',
    ],
  },
  {
    species: 'hamster',
    title: 'Hamster Care Guide',
    tagline: 'Nocturnal, burrowing explorers needing deep bedding, solid wheels, and solitary peace.',
    lifespan: '2–3 years',
    difficulty: 'Beginner Friendly',
    overview:
      'Hamsters are small nocturnal rodents that travel miles nightly in the wild. They thrive in large continuous-floor enclosures with deep burrowing bedding and safe solid-surface running wheels.',
    ageProfiles: {
      young: {
        label: 'Young (1–4 mos)',
        focus: 'Gentle evening taming, safe burrow depths, and protein support for growth.',
      },
      adult: {
        label: 'Adult (4–18 mos)',
        focus: 'Deep foraging bedding, large solid running wheel, and sand bath grooming.',
      },
      senior: {
        label: 'Senior (18+ mos)',
        focus: 'Low platforms, soft paper bedding, easier-access water bottle/bowl, and warmth.',
      },
    },
    topics: [
      {
        key: 'foodAndNutrition',
        title: 'Food & Nutrition',
        summary: 'Varied seed-and-pellet mix supplemented with tiny fresh veggies and safe protein.',
        tips: [
          'Offer a quality species-specific hamster mix plus occasional boiled egg white or mealworms.',
          'Give tiny thumbnail-sized fresh veggies (cucumber, broccoli, carrot); avoid citrus, onion, garlic, chocolate.',
          'Provide chew blocks or applewood sticks for continuously growing teeth.',
        ],
        ageSpecific: {
          young: 'Slightly higher protein support (e.g. tiny bit of egg/mealworm twice weekly).',
          adult: '1–2 teaspoons daily dry mix (species size dependent) scattered for foraging.',
          senior: 'Softer veggies and soaked lab blocks if teeth wear or weaken.',
        },
      },
      {
        key: 'feedingRoutine',
        title: 'Feeding Routine',
        summary: 'Scatter-feeding at dusk encourages natural foraging behavior.',
        tips: [
          'Feed in the evening when your hamster naturally wakes up.',
          'Check food stashes during spot cleaning so fresh veggies do not rot inside burrows.',
          'Change drinking water daily and verify sipper bottle ball moves freely.',
        ],
        ageSpecific: {
          young: 'Monitor water intake and gentle pouching habits.',
          adult: 'Scatter dry mix across bedding for evening enrichment.',
          senior: 'Offer a shallow ceramic water dish if bottle sipping becomes tiring.',
        },
      },
      {
        key: 'exerciseAndPlay',
        title: 'Exercise & Play',
        summary: 'Large solid-surface wheels (never wire rungs or hamster balls) protect backs and feet.',
        tips: [
          'Provide an 8–12 inch solid-surface running wheel so the spine stays completely straight.',
          'Avoid plastic hamster balls—they restrict ventilation and catch toes.',
          'Set up a supervised dry bathtub or secure floor playpen with tunnels at night.',
        ],
        ageSpecific: {
          young: 'Ensure wheel spins smoothly without heavy resistance.',
          adult: 'Multi-chamber wooden hides, cork logs, and cardboard mazes.',
          senior: 'Keep obstacles low to prevent falls.',
        },
      },
      {
        key: 'grooming',
        title: 'Grooming',
        summary: 'Hamsters clean themselves in chinchilla/reptile sand baths—never use water.',
        tips: [
          'Provide a shallow dish of dust-free sand (not dusty chinchilla powder) for coat cleaning.',
          'NEVER bathe a hamster in water—it strips protective oils and causes dangerous chilling.',
          'Check teeth length and eyes/ears weekly for discharge.',
        ],
        ageSpecific: {
          young: 'Introduce a clean sand corner early.',
          adult: 'Sift sand bath every couple of days.',
          senior: 'Brush long-haired Syrian coats very gently with a soft toothbrush.',
        },
      },
      {
        key: 'habitat',
        title: 'Habitat & Living Space',
        summary: 'Large uninterrupted floor space + 6–10 inches of safe paper/aspen burrowing bedding.',
        tips: [
          'Syrian hamsters MUST live strictly alone—housing adults together causes fatal fights.',
          'Use unscented paper-based or kiln-dried aspen bedding; avoid cedar/pine shavings and cotton fluff.',
          'Keep enclosure in a quiet, draft-free room at 18–24°C away from direct sun.',
        ],
        ageSpecific: {
          young: 'Check cage bar spacing (<0.6 cm for dwarfs) or use a ventilated glass tank/bin.',
          adult: 'At least 600+ sq inches of uninterrupted floor space with deep burrow zone.',
          senior: 'Pad hard landings and keep hides on ground level.',
        },
      },
      {
        key: 'hygieneAndCleaning',
        title: 'Hygiene & Cleaning',
        summary: 'Spot-clean soiled corners every 2 days; avoid stripping all scent at once.',
        tips: [
          'Scoop wet pee corners and spoiled stashes every 1–2 days.',
          'Do partial bedding refreshes monthly—keep a handful of clean old bedding so they recognize home scent.',
          'Wash plastic wheels and ceramic hides with warm water and mild soap.',
        ],
        ageSpecific: {
          young: 'Keep sand bath tidy—many hamsters use it as a toilet!',
          adult: 'Monthly partial refresh.',
          senior: 'Check sleeping nest gently for dampness.',
        },
      },
      {
        key: 'basicBehavior',
        title: 'Basic Behavior',
        summary: 'Never wake a sleeping hamster abruptly—interact gently in the evening.',
        tips: [
          'Wash hands before handling so fingers do not smell like food.',
          'Scoop gently with cupped hands or a mug rather than grabbing from above.',
          'Bar-biting or pacing usually means the cage or wheel is too small.',
        ],
        ageSpecific: {
          young: 'Start with tissue scented with your hands, then offer treats on an open palm.',
          adult: 'Respect daytime sleep cycles.',
          senior: 'Handle slowly and close to a soft surface.',
        },
      },
      {
        key: 'vaccinationAndPreventiveCare',
        title: 'Preventive Care',
        summary: 'No routine vaccines needed, but rapid exotic-vet care is crucial for wet tail or colds.',
        tips: [
          'Watch for "wet tail" (watery diarrhea, lethargy, hunched back)—this is an immediate vet emergency.',
          'Protect from cold drafts (<15°C can trigger dangerous torpor).',
          'Keep an exotic small-mammal vet contact ready.',
        ],
        ageSpecific: {
          young: 'Monitor closely for stress diarrhea during the first 2 weeks home.',
          adult: 'Weekly weight check on a kitchen gram scale.',
          senior: 'Watch for lumps, overgrown teeth, or cloudy eyes.',
        },
      },
      {
        key: 'travelAndSafetyTips',
        title: 'Travel & Safety Tips',
        summary: 'Ventilated small-pet carriers lined with familiar bedding keep trips calm.',
        tips: [
          'Pack cucumber cubes for safe hydration during transport instead of dripping water bottles.',
          'Never leave carriers in hot cars or cold drafts.',
          'Hold hamsters close to a cushioned bed or sofa—small drops can injure them.',
        ],
        ageSpecific: {
          young: 'Keep handling low to the floor.',
          adult: 'Add a small hide and familiar-scented paper bedding inside the carrier.',
          senior: 'Minimize travel stress and keep carrier warm.',
        },
      },
    ],
    firstTimeOwnerChecklist: [
      'Spacious continuous-floor tank/enclosure (1 hamster per cage for Syrians)',
      '6+ inches of unscented paper or aspen bedding (no cotton fluff)',
      '8–12 inch solid-surface running wheel',
      'Dust-free sand bath dish + multi-chamber hideout',
      'Quality hamster seed/pellet mix + ceramic bowl & water bottle',
      'Exotic small-mammal vet contact saved',
    ],
    emergencyPreparednessChecklist: [
      'Secure ventilated small-pet travel carrier',
      '3-day supply of dry mix + fresh cucumber/water',
      'Small warm fleece wrap for power outages',
      '24/7 exotic veterinarian number',
    ],
  },
  {
    species: 'turtle',
    title: 'Turtle Care Guide',
    tagline: 'Long-lived reptiles needing proper UVB light, basking warmth, and powerful filtration.',
    lifespan: '20–40+ years',
    difficulty: 'Dedicated Care',
    overview:
      'Pet turtles (aquatic sliders/terrapins or land tortoises) are decades-long commitments. Proper UVB lighting, a warm dry basking dock, clean filtered water, and calcium-rich diets prevent fatal shell disease.',
    ageProfiles: {
      young: {
        label: 'Hatchling (0–2 yrs)',
        focus: 'Daily protein + greens, warm steady water/basking temps, and shallow safe climb docks.',
      },
      adult: {
        label: 'Adult (2–15 yrs)',
        focus: 'Large tank/pond (10 gallons per inch of shell), heavy-duty canister filter, and mostly plant diet.',
      },
      senior: {
        label: 'Mature (15+ yrs)',
        focus: 'Routine shell/beak checks, fresh 6-monthly UVB bulb swaps, and spacious swim/walk zones.',
      },
    },
    topics: [
      {
        key: 'foodAndNutrition',
        title: 'Food & Nutrition',
        summary: 'Balanced commercial turtle pellets, dark leafy greens, and calcium—never raw meat alone.',
        tips: [
          'Aquatic turtles transition from omnivorous hatchlings to mostly leafy greens as adults.',
          'Offer dandelion greens, romaine, red leaf lettuce, aquatic plants, and quality turtle pellets.',
          'Keep a cuttlebone floating in the tank or dust greens with calcium as guided by an exotic vet.',
        ],
        ageSpecific: {
          young: '50% quality turtle pellets/insects + 50% finely shredded safe greens.',
          adult: '70% leafy greens/aquatic veggies + 30% pellets 2–3 times weekly.',
          senior: 'Fiber-rich greens and monitored beak wear.',
        },
      },
      {
        key: 'feedingRoutine',
        title: 'Feeding Routine',
        summary: 'Aquatic turtles must eat in water—feeding in a separate tub keeps main tanks cleaner.',
        tips: [
          'Feed aquatic turtles in water so they can swallow comfortably.',
          'Feed only as much pellet volume as fits roughly inside the turtle’s head size.',
          'Remove leftover food promptly so water does not foul.',
        ],
        ageSpecific: {
          young: 'Small daily feedings.',
          adult: 'Greens daily; pellets every 2–3 days.',
          senior: 'Consistent schedule to prevent obesity.',
        },
      },
      {
        key: 'exerciseAndPlay',
        title: 'Enrichment & Basking',
        summary: 'Swimming space, smooth river rocks, and full-body drying on a basking dock.',
        tips: [
          'Aquatic turtles need water depth at least 1.5–2× shell length plus an easy climb ramp.',
          'Provide smooth large stones (bigger than the turtle’s head so they cannot be swallowed).',
          'Allow full shell drying under UVB/heat lamps daily to prevent shell rot.',
        ],
        ageSpecific: {
          young: 'Gentle submerged rest ledges near the surface.',
          adult: 'Large swim area and natural driftwood.',
          senior: 'Wide textured basking ramp for easy climbing.',
        },
      },
      {
        key: 'grooming',
        title: 'Shell & Health Checks',
        summary: 'Never paint, oil, or scrub shells harshly—watch for soft spots or puffy eyes.',
        tips: [
          'Inspect shell weekly: it should be hard and smooth without foul odor, white fuzz, or soft pits.',
          'Notice normal scute shedding vs retained shedding from poor UVB/heat.',
          'Consult a reptile vet if eyes look swollen/closed or the turtle breathes open-mouthed.',
        ],
        ageSpecific: {
          young: 'Ensure hatchling shells stay firm with proper UVB + calcium.',
          adult: 'Monitor smooth even shell growth (avoid pyramiding from excess protein).',
          senior: 'Check beak and nails for gentle natural wear.',
        },
      },
      {
        key: 'habitat',
        title: 'Habitat & Living Space',
        summary: 'UVB + UVA heat lamps, aquatic heater, and 10 gallons of water per inch of shell.',
        tips: [
          'Install BOTH a reptile UVB bulb (replaced every 6 months—glass blocks UVB!) and a basking heat bulb.',
          'Target basking dock ~30–33°C and water ~24–26°C for common aquatic sliders (verify your exact species).',
          'Use an oversized canister filter rated 2–3× the tank volume.',
        ],
        ageSpecific: {
          young: 'Slightly warmer water (~26–27°C) for delicate hatchlings.',
          adult: 'Upgrade to large stock tanks or indoor/safe outdoor ponds as turtles grow.',
          senior: 'Ensure basking platform comfortably holds full adult weight.',
        },
      },
      {
        key: 'hygieneAndCleaning',
        title: 'Hygiene & Cleaning',
        summary: 'Always wash hands thoroughly with soap after handling turtles or tank water.',
        tips: [
          'Reptiles can carry Salmonella harmlessly; always wash hands after tank care and keep tanks out of kitchens.',
          'Do 30–50% weekly water changes with dechlorinated water.',
          'Rinse filter sponges in dechlorinated water monthly.',
        ],
        ageSpecific: {
          young: 'Maintain crystal-clear water to prevent eye/ear infections.',
          adult: 'Siphon bottom debris weekly.',
          senior: 'Verify thermometer and heater accuracy monthly.',
        },
      },
      {
        key: 'basicBehavior',
        title: 'Basic Behavior',
        summary: 'Turtles enjoy watching household activity but prefer minimal picking up.',
        tips: [
          'Support the bottom shell (plastron) gently with both hands when lifting is necessary.',
          'Watch for aggression/biting if housing multiple turtles—many do best alone.',
          'Basking with stretched-out back legs ("supermanning") is a sign of a happy, relaxed turtle.',
        ],
        ageSpecific: {
          young: 'Avoid startling hatchlings from directly overhead.',
          adult: 'Give individual basking space if co-housed.',
          senior: 'Keep basking schedules steady year-round.',
        },
      },
      {
        key: 'vaccinationAndPreventiveCare',
        title: 'Preventive Care',
        summary: 'UVB lighting + vitamin A/calcium balance prevent the most common turtle illnesses.',
        tips: [
          'Replace UVB bulbs every 6 months even if they still shine visible light (UVB output fades).',
          'Bubbles from nose, lopsided swimming, or loss of appetite signal respiratory infection—see a reptile vet.',
          'Never release pet turtles into wild lakes or parks; it harms native ecosystems and the pet.',
        ],
        ageSpecific: {
          young: 'Prevent metabolic bone disease with daily UVB and calcium.',
          adult: 'Annual reptile vet checkup.',
          senior: 'Monitor females for egg-binding restlessness in spring.',
        },
      },
      {
        key: 'travelAndSafetyTips',
        title: 'Travel & Safety Tips',
        summary: 'Transport aquatic turtles dry on damp towels—never in a sloshing water tank.',
        tips: [
          'Place turtle in a ventilated secure box lined with a damp (not soaked) soft towel for vet trips.',
          'Keep travel container insulated between 22–26°C.',
          'Wash hands before and after transport.',
        ],
        ageSpecific: {
          young: 'Keep travel time short and warm.',
          adult: 'Pad container walls so heavy turtles do not slide.',
          senior: 'Bring recent water temperature & UVB bulb notes to vet visits.',
        },
      },
    ],
    firstTimeOwnerChecklist: [
      'Large tank/stock tub (10 gal per inch of adult shell) + oversized filter',
      'Dry basking dock + reptile UVB bulb + basking heat bulb + timers',
      'Submersible water heater with guard + two thermometers (water & dock)',
      'Water dechlorinator + siphon + aquarium-only bucket',
      'Turtle pellets, safe leafy greens, and calcium/cuttlebone',
      'Reptile/exotic veterinarian saved in PawConnect',
    ],
    emergencyPreparednessChecklist: [
      'Ventilated plastic transport tote + clean cotton towels',
      'Bottled spring water & water conditioner',
      'Hand warmers (wrapped in towel) for cold weather outages',
      '3-day pellet supply & reptile vet contact',
    ],
  },
];

export default CARE_GUIDES_SEED;

