import { createHash } from "node:crypto";
import { query, transaction } from "./db";

type StarterQuestion = {
  module: "Molecular" | "Musculoskeletal";
  discipline: "Anatomy" | "Physiology";
  topic: string;
  stem: string;
  options: string[];
  answer: number;
  explanation: string;
};

const STARTER_COURSES: Array<{
  module: "Molecular" | "Musculoskeletal";
  discipline: "Anatomy" | "Physiology";
}> = [
  { module: "Molecular", discipline: "Anatomy" },
  { module: "Molecular", discipline: "Physiology" },
  { module: "Musculoskeletal", discipline: "Anatomy" },
  { module: "Musculoskeletal", discipline: "Physiology" },
];

const STARTER_QUESTIONS: StarterQuestion[] = [
  // ===================== MOLECULAR — ANATOMY =====================
  {
    module: "Molecular",
    discipline: "Anatomy",
    topic: "Cell Junctions",
    stem: "A biopsy of intestinal absorptive epithelium is examined under electron microscopy. Which intercellular junction forms a continuous belt-like seal near the apical border to restrict paracellular diffusion of solutes?",
    options: [
      "Desmosome (macula adherens)",
      "Tight junction (zonula occludens)",
      "Gap junction (nexus)",
      "Hemidesmosome",
    ],
    answer: 1,
    explanation:
      "Tight junctions (zonula occludens), built from claudins and occludins, seal the apical paracellular space and maintain apical-basolateral membrane polarity. Desmosomes provide spot mechanical adhesion, gap junctions mediate ionic coupling via connexons, and hemidesmosomes anchor basal cells to the basement membrane.",
  },
  {
    module: "Molecular",
    discipline: "Anatomy",
    topic: "Organelles & Ultrastructure",
    stem: "Pancreatic acinar cells synthesize and export large quantities of digestive zymogens. Which ultrastructural combination is most prominently developed in these cells?",
    options: [
      "Abundant smooth endoplasmic reticulum and lipid droplets",
      "Extensive basal rough endoplasmic reticulum and prominent Golgi apparatus",
      "Dense bundles of intermediate filaments and few ribosomes",
      "Large peroxisomes and absent secretory granules",
    ],
    answer: 1,
    explanation:
      "Cells specialized for protein secretion contain abundant basal rough endoplasmic reticulum (giving basophilic staining) for translation, a supranuclear Golgi complex for packaging/modification, and apical zymogen granules. Smooth ER and lipid droplets characterize steroid-secreting cells.",
  },
  {
    module: "Molecular",
    discipline: "Anatomy",
    topic: "Cytoskeleton & Cilia",
    stem: "A young adult presents with chronic sinusitis, bronchiectasis, and situs inversus. Ultrastructural analysis of respiratory cilia reveals absence of the motor protein arms linking outer microtubule doublets. Which structure is defective?",
    options: [
      "Kinesin motor domain",
      "Dynein arms",
      "Actin microfilaments",
      "Lamin A/C nuclear fibers",
    ],
    answer: 1,
    explanation:
      "Primary ciliary dyskinesia (Kartagener syndrome) most commonly results from mutations affecting axonemal dynein arms, preventing sliding of the 9+2 microtubule doublets needed for mucociliary clearance and embryonic nodal flow.",
  },
  {
    module: "Molecular",
    discipline: "Anatomy",
    topic: "Nucleus & Chromatin",
    stem: "On transmission electron microscopy of a metabolically active hepatocyte nucleus, which chromatin state appears electron-lucent and represents regions undergoing active transcription?",
    options: [
      "Heterochromatin",
      "Euchromatin",
      "Barr body chromatin",
      "Centromeric satellite chromatin",
    ],
    answer: 1,
    explanation:
      "Euchromatin is loosely packed, lightly stained (electron-lucent), and transcriptionally active. Heterochromatin is tightly condensed, electron-dense, typically concentrated along the inner nuclear envelope, and largely transcriptionally silent.",
  },
  {
    module: "Molecular",
    discipline: "Anatomy",
    topic: "Extracellular Matrix",
    stem: "Which collagen type is the principal structural component forming the meshwork scaffold of epithelial basement membranes (basal lamina)?",
    options: [
      "Type I collagen",
      "Type II collagen",
      "Type III collagen",
      "Type IV collagen",
    ],
    answer: 3,
    explanation:
      "Type IV collagen forms a non-fibrillar sheet-like network within the basal lamina alongside laminin, nidogen, and perlecan. Type I predominates in bone and tendon, Type II in hyaline cartilage, and Type III in reticular fibers.",
  },
  {
    module: "Molecular",
    discipline: "Anatomy",
    topic: "Mitochondrial Ultrastructure",
    stem: "Cardiomyocytes require continuous ATP production for contraction. Where within the mitochondrion are the protein complexes of the electron transport chain and ATP synthase embedded?",
    options: [
      "Outer mitochondrial membrane",
      "Intermembrane space",
      "Inner mitochondrial membrane (cristae)",
      "Mitochondrial matrix granules",
    ],
    answer: 2,
    explanation:
      "The inner mitochondrial membrane folds into cristae to expand surface area for oxidative phosphorylation complexes (I–IV) and ATP synthase, while maintaining an impermeable proton gradient across the membrane.",
  },
  {
    module: "Molecular",
    discipline: "Anatomy",
    topic: "Epithelial Specializations",
    stem: "How do intestinal microvilli differ structurally from motile respiratory cilia at the molecular level?",
    options: [
      "Microvilli have a core of cross-linked actin filaments rather than a 9+2 microtubule axoneme",
      "Microvilli are anchored by basal bodies composed of nine microtubule triplets",
      "Microvilli beat actively using ATP-dependent dynein motors",
      "Microvilli are lined by intermediate keratin filaments without plasma membrane",
    ],
    answer: 0,
    explanation:
      "Microvilli are non-motile apical projections supported by parallel bundles of actin microfilaments cross-linked by villin and fimbrin, rooted in the terminal web. Motile cilia contain a 9+2 microtubule axoneme anchored to a basal body.",
  },
  {
    module: "Molecular",
    discipline: "Anatomy",
    topic: "Lysosomes & Trafficking",
    stem: "In inclusion-cell (I-cell) disease, newly synthesized acid hydrolases are secreted outside the cell instead of reaching lysosomes. Failure to attach which targeting tag in the Golgi apparatus causes this defect?",
    options: [
      "Ubiquitin chain",
      "Mannose-6-phosphate",
      "Signal recognition particle peptide",
      "Glycosylphosphatidylinositol (GPI) anchor",
    ],
    answer: 1,
    explanation:
      "Deficiency of N-acetylglucosamine-1-phosphotransferase prevents phosphorylation of mannose residues to mannose-6-phosphate in the cis-Golgi, so lysosomal enzymes cannot bind M6P receptors and default to constitutive secretion.",
  },

  // ===================== MOLECULAR — PHYSIOLOGY =====================
  {
    module: "Molecular",
    discipline: "Physiology",
    topic: "Membrane Transport",
    stem: "Sodium-glucose cotransporter 1 (SGLT1) on the apical membrane of enterocytes moves glucose into the cell against its concentration gradient. What directly powers this transport mechanism?",
    options: [
      "Direct hydrolysis of ATP by SGLT1",
      "Inward electrochemical gradient of Na+ maintained by the basolateral Na+/K+-ATPase",
      "Passive facilitated diffusion down a glucose gradient",
      "Vesicular pinocytosis of luminal fluid",
    ],
    answer: 1,
    explanation:
      "SGLT1 performs secondary active symport: it couples uphill glucose entry to downhill Na+ influx, which is continuously maintained by primary active pumping of the basolateral Na+/K+-ATPase.",
  },
  {
    module: "Molecular",
    discipline: "Physiology",
    topic: "Resting Membrane Potential",
    stem: "Under normal physiological conditions, why is the resting membrane potential of most excitable cells (around −70 to −90 mV) closest to the equilibrium potential for potassium (K+)?",
    options: [
      "Intracellular Na+ concentration exceeds intracellular K+ concentration",
      "The resting plasma membrane has much greater permeability to K+ than to Na+ via leak channels",
      "Voltage-gated Ca2+ channels remain continuously open at rest",
      "Chloride ions cannot cross the lipid bilayer",
    ],
    answer: 1,
    explanation:
      "Per the Goldman-Hodgkin-Katz equation, each ion's contribution to resting potential is weighted by its membrane permeability. Because K+ leak channels dominate resting conductance, membrane potential sits close to E_K (~−90 mV).",
  },
  {
    module: "Molecular",
    discipline: "Physiology",
    topic: "Signal Transduction",
    stem: "Activation of a Gq-coupled receptor on vascular smooth muscle stimulates phospholipase C-beta. Which pair of second messengers is directly generated from phosphatidylinositol 4,5-bisphosphate (PIP2)?",
    options: [
      "cAMP and protein kinase A",
      "IP3 and diacylglycerol (DAG)",
      "cGMP and nitric oxide",
      "JAK2 and STAT3",
    ],
    answer: 1,
    explanation:
      "Phospholipase C cleaves membrane PIP2 into inositol 1,4,5-trisphosphate (IP3), which triggers Ca2+ release from the endoplasmic/sarcoplasmic reticulum, and diacylglycerol (DAG), which activates protein kinase C.",
  },
  {
    module: "Molecular",
    discipline: "Physiology",
    topic: "Enzyme Kinetics",
    stem: "A competitive inhibitor is added to an enzyme-catalyzed reaction in vitro. How do the apparent Michaelis constant (Km) and maximum reaction velocity (Vmax) change?",
    options: [
      "Km increases while Vmax remains unchanged",
      "Km decreases while Vmax decreases",
      "Km remains unchanged while Vmax decreases",
      "Both Km and Vmax increase proportionally",
    ],
    answer: 0,
    explanation:
      "A competitive inhibitor binds reversibly to the active site, requiring a higher substrate concentration to reach half-maximal velocity (increased apparent Km), but high substrate levels outcompete it so Vmax is unchanged.",
  },
  {
    module: "Molecular",
    discipline: "Physiology",
    topic: "Action Potential",
    stem: "During the absolute refractory period of a neuronal action potential, why can no second stimulus—regardless of strength—trigger another action potential?",
    options: [
      "Extracellular Na+ is completely depleted",
      "Voltage-gated Na+ channels are locked in the inactivated state until the membrane repolarizes",
      "Delayed rectifier K+ channels are permanently closed",
      "The Na+/K+-ATPase stops working during depolarization",
    ],
    answer: 1,
    explanation:
      "Shortly after opening, voltage-gated Na+ channels enter an inactivated state (h-gate closed) that cannot reopen until repolarization resets them to the closed-ready state, enforcing unidirectional propagation.",
  },
  {
    module: "Molecular",
    discipline: "Physiology",
    topic: "Osmosis & Tonicity",
    stem: "Red blood cells suspended in an aqueous solution of 150 mM urea (membrane-permeable solute, reflection coefficient near 0) will undergo which immediate change?",
    options: [
      "Shrink (crenation) due to water efflux",
      "Maintain normal volume because 150 mM urea is isotonic",
      "Swell and lyse because urea enters the cell followed by water",
      "Remain unchanged because urea cannot cross aquaporins",
    ],
    answer: 2,
    explanation:
      "Because urea readily permeates the red cell membrane, it exerts virtually zero effective osmotic pressure (tonicity). Water enters along with urea down its osmotic gradient, causing cell swelling and hemolysis.",
  },
  {
    module: "Molecular",
    discipline: "Physiology",
    topic: "Na+/K+-ATPase",
    stem: "In each catalytic cycle, the plasma membrane Na+/K+-ATPase hydrolyzes one molecule of ATP to transport ions in which stoichiometry?",
    options: [
      "2 Na+ out and 3 K+ in",
      "3 Na+ out and 2 K+ in",
      "3 Na+ in and 2 K+ out",
      "1 Na+ out and 1 K+ in",
    ],
    answer: 1,
    explanation:
      "The Na+/K+-ATPase is electrogenic, exporting 3 Na+ ions out of the cell and importing 2 K+ ions into the cell per ATP hydrolyzed, helping preserve cell volume and resting ion gradients.",
  },
  {
    module: "Molecular",
    discipline: "Physiology",
    topic: "Protein Folding & Chaperones",
    stem: "Heat-shock proteins such as Hsp70 assist nascent polypeptides emerging from ribosomes. What is their primary physiological function?",
    options: [
      "Cleaving peptide bonds to degrade misfolded proteins into amino acids",
      "Preventing improper aggregation and assisting ATP-dependent folding into native conformations",
      "Catalyzing transcription of ribosomal RNA inside the nucleolus",
      "Synthesizing phospholipids for the outer leaflet of the plasma membrane",
    ],
    answer: 1,
    explanation:
      "Molecular chaperones like Hsp70 bind exposed hydrophobic segments of unfolded polypeptides and use cycles of ATP binding and hydrolysis to shield them from aggregation and guide proper folding.",
  },

  // ===================== MUSCULOSKELETAL — ANATOMY =====================
  {
    module: "Musculoskeletal",
    discipline: "Anatomy",
    topic: "Brachial Plexus & Upper Limb",
    stem: "A patient sustains a midshaft fracture of the humerus and subsequently develops wrist drop with diminished sensation over the dorsal first web space. Which nerve is most likely injured?",
    options: [
      "Axillary nerve",
      "Median nerve",
      "Radial nerve",
      "Ulnar nerve",
    ],
    answer: 2,
    explanation:
      "The radial nerve travels directly in the radial (spiral) groove along the posterior midshaft of the humerus. Injury paralyzes wrist and finger extensors (wrist drop) and impairs sensation over the dorsal lateral hand.",
  },
  {
    module: "Musculoskeletal",
    discipline: "Anatomy",
    topic: "Shoulder & Rotator Cuff",
    stem: "A 46-year-old painter reports shoulder pain when initiating abduction of the arm during the first 15 degrees. Which rotator cuff muscle initiates humeral abduction and is most commonly impinged under the coracoacromial arch?",
    options: [
      "Subscapularis",
      "Supraspinatus",
      "Infraspinatus",
      "Teres minor",
    ],
    answer: 1,
    explanation:
      "The supraspinatus (innervated by the suprascapular nerve) initiates the first 15 degrees of shoulder abduction before the deltoid takes over; its tendon passes directly beneath the acromion, making it prone to impingement and tears.",
  },
  {
    module: "Musculoskeletal",
    discipline: "Anatomy",
    topic: "Carpal Tunnel & Hand",
    stem: "Which anatomical structures pass deep to the flexor retinaculum within the carpal tunnel?",
    options: [
      "Ulnar nerve, ulnar artery, and flexor carpi ulnaris tendon",
      "Median nerve and nine flexor tendons (4 FDS, 4 FDP, and flexor pollicis longus)",
      "Radial artery, superficial radial nerve, and palmaris longus tendon",
      "Median nerve, ulnar nerve, and radial artery",
    ],
    answer: 1,
    explanation:
      "The carpal tunnel houses ten structures: the median nerve plus the four tendons of flexor digitorum superficialis, four tendons of flexor digitorum profundus, and the tendon of flexor pollicis longus. The ulnar nerve and artery pass through Guyon canal.",
  },
  {
    module: "Musculoskeletal",
    discipline: "Anatomy",
    topic: "Hip & Gluteal Region",
    stem: "When a patient stands on the right leg alone, the left side of the pelvis drops markedly (positive Trendelenburg sign). Weakness of which muscle group on the right side explains this finding?",
    options: [
      "Right gluteus maximus",
      "Right gluteus medius and minimus (superior gluteal nerve)",
      "Right iliopsoas",
      "Right adductor longus and magnus",
    ],
    answer: 1,
    explanation:
      "During single-leg stance, the stance-side gluteus medius and minimus (supplied by the superior gluteal nerve) abduct the hip to keep the contralateral pelvis level. Weakness causes the opposite hip to sag.",
  },
  {
    module: "Musculoskeletal",
    discipline: "Anatomy",
    topic: "Knee Joint",
    stem: "A footballer twists a planted knee during a pivot and hears a pop, followed by rapid hemarthrosis and excessive anterior translation of the tibia on the femur (positive Lachman test). Which ligament is torn?",
    options: [
      "Posterior cruciate ligament (PCL)",
      "Anterior cruciate ligament (ACL)",
      "Lateral collateral ligament (LCL)",
      "Patellar ligament",
    ],
    answer: 1,
    explanation:
      "The anterior cruciate ligament runs from the anterior intercondylar area of the tibia to the medial aspect of the lateral femoral condyle and is the primary restraint against anterior tibial translation.",
  },
  {
    module: "Musculoskeletal",
    discipline: "Anatomy",
    topic: "Lower Limb Nerves",
    stem: "A tight cast compressing the neck of the fibula results in foot drop, loss of eversion, and sensory loss over the dorsum of the foot. Which nerve is compressed?",
    options: [
      "Tibial nerve",
      "Common fibular (peroneal) nerve",
      "Obturator nerve",
      "Saphenous nerve",
    ],
    answer: 1,
    explanation:
      "The common fibular nerve winds superficially around the fibular neck before dividing into deep (anterior compartment dorsiflexors) and superficial (lateral compartment evertors) branches, making it vulnerable to lateral compression.",
  },
  {
    module: "Musculoskeletal",
    discipline: "Anatomy",
    topic: "Vertebral Column",
    stem: "A posterolateral intervertebral disc herniation at the L4–L5 level typically compresses which descending nerve root in the lumbar spinal canal?",
    options: [
      "L3 nerve root",
      "L4 nerve root",
      "L5 nerve root",
      "S2 nerve root",
    ],
    answer: 2,
    explanation:
      "In the lumbar spine, each nerve root exits superiorly beneath its corresponding pedicle, so the L4 root has already exited above the L4–L5 disc; a posterolateral L4–L5 herniation therefore compresses the traversing L5 nerve root.",
  },
  {
    module: "Musculoskeletal",
    discipline: "Anatomy",
    topic: "Bone Microanatomy",
    stem: "In compact (cortical) bone, which transverse vascular channels connect adjacent Haversian (central) canals to one another and to the periosteum?",
    options: [
      "Canaliculi",
      "Volkmann (perforating) canals",
      "Howship lacunae",
      "Epiphyseal plates",
    ],
    answer: 1,
    explanation:
      "Volkmann canals run perpendicular or oblique to osteons, linking blood vessels and nerves between periosteum, endosteum, and longitudinal Haversian canals. Canaliculi connect osteocyte lacunae.",
  },

  // ===================== MUSCULOSKELETAL — PHYSIOLOGY =====================
  {
    module: "Musculoskeletal",
    discipline: "Physiology",
    topic: "Neuromuscular Junction",
    stem: "At the skeletal neuromuscular junction, arrival of a motor neuron action potential opens voltage-gated Ca2+ channels at the presynaptic terminal. What is the immediate downstream consequence?",
    options: [
      "Direct diffusion of Ca2+ into the muscle sarcoplasm through gap junctions",
      "Exocytosis of acetylcholine vesicles into the synaptic cleft to activate nicotinic receptors",
      "Release of norepinephrine onto beta-2 receptors of the sarcolemma",
      "Hyperpolarization of the motor end plate via chloride influx",
    ],
    answer: 1,
    explanation:
      "Presynaptic Ca2+ influx triggers SNARE-mediated fusion of synaptic vesicles containing acetylcholine, which binds ligand-gated nicotinic Na+/K+ channels on the motor end plate to generate an end-plate potential.",
  },
  {
    module: "Musculoskeletal",
    discipline: "Physiology",
    topic: "Excitation-Contraction Coupling",
    stem: "In skeletal muscle excitation-contraction coupling, how does depolarization traveling down the T-tubule trigger Ca2+ release from the sarcoplasmic reticulum?",
    options: [
      "Direct mechanical coupling between T-tubule dihydropyridine (DHP) receptors and SR ryanodine (RyR1) channels",
      "Mandatory influx of extracellular Ca2+ to activate calcium-induced calcium release",
      "Activation of IP3 receptors by acetylcholine inside the sarcoplasm",
      "Opening of ATP-sensitive potassium channels on the Z-disc",
    ],
    answer: 0,
    explanation:
      "Unlike cardiac muscle, skeletal muscle does not require extracellular Ca2+ entry; conformational change of the voltage-sensing DHP receptor in the T-tubule mechanically pulls open the linked RyR1 Ca2+ release channel on the terminal cisternae.",
  },
  {
    module: "Musculoskeletal",
    discipline: "Physiology",
    topic: "Sarcomere Mechanics",
    stem: "During active shortening of a skeletal muscle sarcomere according to the sliding filament model, which zone or band maintains a constant width?",
    options: [
      "I band",
      "H zone",
      "A band",
      "Distance between adjacent Z discs",
    ],
    answer: 2,
    explanation:
      "The A band corresponds to the full length of the thick myosin filaments, which do not change length during contraction. As thin actin filaments slide inward, the I band, H zone, and Z-to-Z sarcomere length all shorten.",
  },
  {
    module: "Musculoskeletal",
    discipline: "Physiology",
    topic: "Cross-Bridge Cycle",
    stem: "In the skeletal muscle cross-bridge cycle, which step directly causes the myosin head to detach from the actin binding site?",
    options: [
      "Release of inorganic phosphate (Pi)",
      "Binding of a new ATP molecule to the myosin head",
      "Calcium binding to troponin C",
      "Dissociation of ADP from myosin",
    ],
    answer: 1,
    explanation:
      "Binding of fresh ATP lowers myosin's affinity for actin, releasing the cross-bridge. Without ATP (as occurs post-mortem), myosin remains tightly bound to actin, producing rigor mortis.",
  },
  {
    module: "Musculoskeletal",
    discipline: "Physiology",
    topic: "Muscle Fiber Types",
    stem: "Marathon runners rely heavily on Type I (slow oxidative) skeletal muscle fibers. Which physiological profile best characterizes Type I fibers?",
    options: [
      "Low myoglobin, sparse mitochondria, fast fatigue, anaerobic glycolysis",
      "High myoglobin, rich capillary density, abundant mitochondria, high fatigue resistance",
      "Largest fiber diameter, fastest myosin ATPase, highest peak glycolytic power",
      "Absence of sarcoplasmic reticulum and absence of Z discs",
    ],
    answer: 1,
    explanation:
      "Type I (red, slow-twitch) fibers have high mitochondrial density, abundant myoglobin, dense capillarization, and slow myosin ATPase activity, sustaining prolonged aerobic posture and endurance exercise without rapid fatigue.",
  },
  {
    module: "Musculoskeletal",
    discipline: "Physiology",
    topic: "Smooth Muscle Physiology",
    stem: "Smooth muscle lacks troponin. Instead, how does rising intracellular Ca2+ initiate cross-bridge cycling in smooth muscle cells?",
    options: [
      "Ca2+ binds directly to tropomyosin to uncover actin",
      "Ca2+ binds calmodulin, activating myosin light-chain kinase (MLCK) to phosphorylate myosin light chains",
      "Ca2+ activates SERCA to hydrolyze actin filaments",
      "Ca2+ binds dystrophin to shorten dense bodies",
    ],
    answer: 1,
    explanation:
      "In smooth muscle, Ca2+-calmodulin activates MLCK, which phosphorylates the 20-kDa regulatory myosin light chain, enabling myosin ATPase interaction with actin. Relaxation occurs when myosin light-chain phosphatase dephosphorylates myosin.",
  },
  {
    module: "Musculoskeletal",
    discipline: "Physiology",
    topic: "Bone Remodeling",
    stem: "How does parathyroid hormone (PTH) promote osteoclastic bone resorption at the cellular level?",
    options: [
      "PTH binds receptors directly on mature osteoclasts to trigger immediate acid secretion",
      "PTH acts on osteoblasts/osteocytes to increase RANKL expression and decrease osteoprotegerin (OPG), stimulating osteoclast differentiation",
      "PTH stimulates calcitonin secretion from thyroid parafollicular cells",
      "PTH inhibits renal 1-alpha-hydroxylase to lower active vitamin D",
    ],
    answer: 1,
    explanation:
      "Mature osteoclasts lack PTH receptors. Continuous PTH signals through osteoblasts to upregulate RANKL (which binds RANK on osteoclast precursors) and suppress the decoy receptor OPG, increasing bone resorption.",
  },
  {
    module: "Musculoskeletal",
    discipline: "Physiology",
    topic: "Proprioception & Reflexes",
    stem: "When a muscle generates excessive tension during heavy isometric loading, which sensory receptor fires Ib afferents to inhibit the homonymous alpha motor neuron and protect the tendon from tearing?",
    options: [
      "Muscle spindle nuclear bag fiber (Ia afferent)",
      "Golgi tendon organ (Ib afferent)",
      "Pacinian corpuscle (A-beta afferent)",
      "Free nociceptive nerve ending (C fiber)",
    ],
    answer: 1,
    explanation:
      "Golgi tendon organs lie in series with extrafusal muscle fibers at the musculotendinous junction and detect tension. High tension activates Ib afferents, exciting inhibitory interneurons that suppress the homonymous alpha motor neuron (inverse myotatic reflex).",
  },
];

function deterministicUuid(seed: string): string {
  const hex = createHash("md5").update(seed).digest("hex");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-a${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}

const seededCohorts = new Set<string>();

export async function ensureStarterExamModules(
  cohortId: string,
  creatorId: string,
): Promise<void> {
  if (process.env.SKIP_AUTO_SEED === "1") return;
  if (!cohortId || !creatorId || seededCohorts.has(cohortId)) return;

  const existing = await query<{ count: number }>(
    `SELECT count(*)::integer AS count
     FROM class_courses
     WHERE cohort_id=$1
       AND ((module='Molecular' AND name IN ('Anatomy','Physiology'))
         OR (module='Musculoskeletal' AND name IN ('Anatomy','Physiology')))`,
    [cohortId],
  );
  if ((existing[0]?.count ?? 0) >= 4) {
    // Also verify starter questions are present for those courses
    const qCount = await query<{ count: number }>(
      `SELECT count(*)::integer AS count
       FROM mcq_questions q
       JOIN class_courses c ON c.id=q.course_id
       WHERE q.cohort_id=$1 AND c.module IN ('Molecular','Musculoskeletal')`,
      [cohortId],
    );
    if ((qCount[0]?.count ?? 0) >= STARTER_QUESTIONS.length) {
      seededCohorts.add(cohortId);
      return;
    }
  }

  await transaction(async (run) => {
    for (const item of STARTER_COURSES) {
      await run(
        `INSERT INTO class_courses (cohort_id, module, name)
         VALUES ($1, $2, $3)
         ON CONFLICT (cohort_id, module, name) DO NOTHING`,
        [cohortId, item.module, item.discipline],
      );
    }

    const courseRows = await run<{ id: string; module: string; name: string }>(
      `SELECT id, module, name
       FROM class_courses
       WHERE cohort_id=$1 AND module IN ('Molecular','Musculoskeletal')`,
      [cohortId],
    );
    const courseMap = new Map<string, string>();
    for (const row of courseRows) {
      courseMap.set(`${row.module}::${row.name}`, row.id);
    }

    for (let i = 0; i < STARTER_QUESTIONS.length; i++) {
      const q = STARTER_QUESTIONS[i];
      const courseId = courseMap.get(`${q.module}::${q.discipline}`);
      if (!courseId) continue;

      const questionId = deterministicUuid(
        `starter-mcq:${cohortId}:${q.module}:${q.discipline}:${i}:${q.stem}`,
      );
      const revisionId = deterministicUuid(`${questionId}:rev1`);

      await run(
        `INSERT INTO mcq_questions
           (id, cohort_id, course_id, topic, source, status, practice_enabled, created_by)
         VALUES ($1, $2, $3, $4, $5, 'published', true, $6)
         ON CONFLICT (id) DO NOTHING`,
        [
          questionId,
          cohortId,
          courseId,
          q.topic,
          "UCC SMS GEM Starter Bank",
          creatorId,
        ],
      );

      await run(
        `INSERT INTO mcq_revisions (id, question_id, stem, options, answer, explanation)
         VALUES ($1, $2, $3, $4::jsonb, $5, $6)
         ON CONFLICT (id) DO NOTHING`,
        [
          revisionId,
          questionId,
          q.stem,
          JSON.stringify(q.options),
          q.answer,
          q.explanation,
        ],
      );

      await run(
        `UPDATE mcq_questions
         SET current_revision=$2
         WHERE id=$1 AND current_revision IS NULL`,
        [questionId, revisionId],
      );
    }
  });

  seededCohorts.add(cohortId);
}
