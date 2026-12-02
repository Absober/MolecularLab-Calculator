import dnaBasePairing from '../assets/understanding/dna-base-pairing.svg'
import dnaReplicationFork from '../assets/understanding/dna-replication-fork.svg'
import centralDogmaFlow from '../assets/understanding/central-dogma-flow.svg'
import pcrCycles from '../assets/understanding/pcr-cycles.svg'
import gelElectrophoresis from '../assets/understanding/gel-electrophoresis.svg'
import sangerSequencing from '../assets/understanding/sanger-sequencing.svg'
import qpcrAmplification from '../assets/understanding/qpcr-amplification.svg'
import ngsWorkflow from '../assets/understanding/ngs-workflow.svg'
import crisprCas9 from '../assets/understanding/crispr-cas9.svg'
import molecularCloning from '../assets/understanding/molecular-cloning.svg'
import restrictionDigest from '../assets/understanding/restriction-digest.svg'
import sampleQuality from '../assets/understanding/sample-quality.svg'
import buffersAndPh from '../assets/understanding/buffers-and-ph.svg'
import controlsAndContamination from '../assets/understanding/controls-and-contamination.svg'
import experimentDesign from '../assets/understanding/experiment-design.svg'
import dnaDoubleHelix from '../assets/understanding/dna-double-helix.jpg'
import dnaReplicationPhoto from '../assets/understanding/dna-replication.png'
import centralDogmaPhoto from '../assets/understanding/central-dogma.jpg'

export type UnderstandingLevel = 'beginner' | 'intermediate' | 'advanced'

export const levelLabels: Record<UnderstandingLevel, string> = {
  beginner: 'Beginner',
  intermediate: 'Intermediate',
  advanced: 'Advanced',
}

export interface UnderstandingImage {
  id: string
  title: string
  caption: string
  level: UnderstandingLevel
  category: string
  src: string
  alt: string
  credit: string
  href?: string
  kind: 'diagram' | 'photograph'
}

export const understandingImages: UnderstandingImage[] = [
  {
    id: 'dna-base-pairing',
    title: 'DNA double helix and base pairing',
    caption: 'The antiparallel sugar-phosphate backbones and the A–T / G–C pairing rules that make DNA sequence information copyable.',
    level: 'beginner',
    category: 'Core concepts',
    src: dnaBasePairing,
    alt: 'Diagram of a DNA double helix with A–T and G–C base pairs labelled',
    credit: 'MCWP educational illustration',
    kind: 'diagram',
  },
  {
    id: 'dna-replication-fork',
    title: 'The DNA replication fork',
    caption: 'Helicase, primase, polymerase and ligase cooperate to copy both strands during cell division.',
    level: 'beginner',
    category: 'Core concepts',
    src: dnaReplicationFork,
    alt: 'Diagram of a replication fork showing helicase and leading and lagging strands',
    credit: 'MCWP educational illustration',
    kind: 'diagram',
  },
  {
    id: 'central-dogma-flow',
    title: 'Transcription and translation',
    caption: 'How DNA is copied to messenger RNA and how ribosomes translate mRNA codons into protein.',
    level: 'beginner',
    category: 'Core concepts',
    src: centralDogmaFlow,
    alt: 'Flow diagram from DNA to mRNA to protein',
    credit: 'MCWP educational illustration',
    kind: 'diagram',
  },
  {
    id: 'pcr-cycles',
    title: 'How PCR amplifies DNA',
    caption: 'Denaturation, annealing and extension are repeated so a target sequence grows exponentially.',
    level: 'beginner',
    category: 'Core techniques',
    src: pcrCycles,
    alt: 'Diagram of the three PCR steps and exponential amplification',
    credit: 'MCWP educational illustration',
    kind: 'diagram',
  },
  {
    id: 'gel-electrophoresis',
    title: 'Reading an agarose gel',
    caption: 'Negatively charged DNA migrates toward the anode; fragment size is estimated against a ladder.',
    level: 'beginner',
    category: 'Core techniques',
    src: gelElectrophoresis,
    alt: 'Schematic agarose gel with lanes, DNA bands and electrodes',
    credit: 'MCWP educational illustration',
    kind: 'diagram',
  },
  {
    id: 'sanger-sequencing',
    title: 'Sanger sequencing',
    caption: 'Chain-terminating ddNTPs generate fragments whose sizes reveal the order of bases.',
    level: 'intermediate',
    category: 'Core techniques',
    src: sangerSequencing,
    alt: 'Diagram of four Sanger reactions and a capillary electropherogram',
    credit: 'MCWP educational illustration',
    kind: 'diagram',
  },
  {
    id: 'qpcr-amplification',
    title: 'Real-time qPCR amplification',
    caption: 'Fluorescence measured each cycle gives a Cq value that tracks the starting amount of template.',
    level: 'intermediate',
    category: 'Core techniques',
    src: qpcrAmplification,
    alt: 'qPCR amplification curves with a threshold and Cq values marked',
    credit: 'MCWP educational illustration',
    kind: 'diagram',
  },
  {
    id: 'ngs-workflow',
    title: 'Next-generation sequencing workflow',
    caption: 'Library preparation, massively parallel sequencing and bioinformatic analysis form one pipeline.',
    level: 'advanced',
    category: 'Advanced applications',
    src: ngsWorkflow,
    alt: 'Workflow diagram from sample to library to sequencing to analysis',
    credit: 'MCWP educational illustration',
    kind: 'diagram',
  },
  {
    id: 'crispr-cas9',
    title: 'CRISPR-Cas9 genome editing',
    caption: 'A guide RNA directs Cas9 to a matching sequence, creating a break that cells repair.',
    level: 'advanced',
    category: 'Advanced applications',
    src: crisprCas9,
    alt: 'Diagram of guide RNA directing Cas9 to a DNA target next to a PAM',
    credit: 'MCWP educational illustration',
    kind: 'diagram',
  },
  {
    id: 'molecular-cloning',
    title: 'Molecular cloning',
    caption: 'An insert is ligated into a plasmid, transformed into host cells and verified.',
    level: 'intermediate',
    category: 'Advanced applications',
    src: molecularCloning,
    alt: 'Diagram of a plasmid vector receiving a DNA insert and being transformed',
    credit: 'MCWP educational illustration',
    kind: 'diagram',
  },
  {
    id: 'restriction-digest',
    title: 'Restriction enzymes and DNA maps',
    caption: 'Sequence-specific cuts produce predictable fragments used for cloning and mapping.',
    level: 'intermediate',
    category: 'Advanced applications',
    src: restrictionDigest,
    alt: 'Linear DNA map with EcoRI, BamHI and HindIII cut sites',
    credit: 'MCWP educational illustration',
    kind: 'diagram',
  },
  {
    id: 'sample-quality',
    title: 'Sample quality and quantification',
    caption: 'Purity ratios and concentration determine how much template enters downstream reactions.',
    level: 'beginner',
    category: 'Good laboratory practice',
    src: sampleQuality,
    alt: 'Spectrophotometry schematic and A260/280 purity guide',
    credit: 'MCWP educational illustration',
    kind: 'diagram',
  },
  {
    id: 'buffers-and-ph',
    title: 'Buffers, pH and reaction chemistry',
    caption: 'Buffers resist pH change, while magnesium and salt concentrations strongly affect enzymes.',
    level: 'intermediate',
    category: 'Good laboratory practice',
    src: buffersAndPh,
    alt: 'Buffer pH curve and a list of reaction components',
    credit: 'MCWP educational illustration',
    kind: 'diagram',
  },
  {
    id: 'controls-and-contamination',
    title: 'Controls and contamination prevention',
    caption: 'Positive, negative and no-template controls separate real signal from contamination and inhibition.',
    level: 'beginner',
    category: 'Good laboratory practice',
    src: controlsAndContamination,
    alt: 'List of experimental controls and contamination-prevention notes',
    credit: 'MCWP educational illustration',
    kind: 'diagram',
  },
  {
    id: 'experiment-design',
    title: 'Designing a defensible experiment',
    caption: 'Biological replicates, randomisation and a pre-specified analysis plan protect your conclusions.',
    level: 'intermediate',
    category: 'Good laboratory practice',
    src: experimentDesign,
    alt: 'Four-step experiment design framework',
    credit: 'MCWP educational illustration',
    kind: 'diagram',
  },
  {
    id: 'dna-double-helix-photo',
    title: 'DNA double helix (photograph)',
    caption: 'A public-domain illustration of the DNA double helix from the National Human Genome Research Institute.',
    level: 'beginner',
    category: 'Core concepts',
    src: dnaDoubleHelix,
    alt: 'Illustration of the DNA double helix',
    credit: 'National Human Genome Research Institute / NIH, public domain',
    href: 'https://commons.wikimedia.org/wiki/File:DNA_Double_Helix_by_NHGRI.jpg',
    kind: 'photograph',
  },
  {
    id: 'dna-replication-photo',
    title: 'DNA replication (illustration)',
    caption: 'A public-domain DNA replication diagram by Mariana Ruiz (LadyofHats).',
    level: 'beginner',
    category: 'Core concepts',
    src: dnaReplicationPhoto,
    alt: 'DNA replication illustration',
    credit: 'Mariana Ruiz (LadyofHats), public domain',
    href: 'https://commons.wikimedia.org/wiki/File:DNA_replication_en.svg',
    kind: 'photograph',
  },
  {
    id: 'central-dogma-photo',
    title: 'The central dogma (illustration)',
    caption: 'A public-domain summary of the DNA → RNA → protein flow of biological information.',
    level: 'beginner',
    category: 'Core concepts',
    src: centralDogmaPhoto,
    alt: 'Central dogma of molecular biology illustration',
    credit: 'Gepsimos, public domain',
    href: 'https://commons.wikimedia.org/wiki/File:Central_dogma_of_molecular_biology_old.jpg',
    kind: 'photograph',
  },
]

export interface UnderstandingVideo {
  id: string
  title: string
  channel: string
  level: UnderstandingLevel
  description: string
}

export const understandingVideos: UnderstandingVideo[] = [
  {
    id: 'a5jmdh9AnS4',
    title: 'PCR (Polymerase Chain Reaction)',
    channel: 'Amoeba Sisters',
    level: 'beginner',
    description: 'A friendly, visual introduction to what PCR does and why it matters.',
  },
  {
    id: 'TNKWgcFPHqw',
    title: 'DNA replication — 3D',
    channel: 'yourgenome',
    level: 'beginner',
    description: 'A short 3D tour of the replication machinery at the fork.',
  },
  {
    id: 'ZDZUAleWX78',
    title: 'Gel Electrophoresis',
    channel: 'Amoeba Sisters',
    level: 'beginner',
    description: 'How charged DNA fragments separate in an agarose gel.',
  },
  {
    id: 'X9566yI2cBo',
    title: 'Sanger Sequencing Explained',
    channel: 'ClevaLab',
    level: 'intermediate',
    description: 'The original chain-termination method and how traces are read.',
  },
  {
    id: '0rQFnbcEsog',
    title: 'PCR: Polymerase Chain Reaction',
    channel: 'MITK12Videos',
    level: 'intermediate',
    description: 'A paced explanation of the reaction from an MIT outreach team.',
  },
  {
    id: '3XPAp6dgl14',
    title: 'How does PCR work?',
    channel: 'miniPCR bio',
    level: 'beginner',
    description: 'A compact explanation designed for students new to the technique.',
  },
  {
    id: 'KTstRrDTmWI',
    title: 'Sanger sequencing',
    channel: 'Quick Biochemistry Basics',
    level: 'intermediate',
    description: 'A concise walkthrough of the sequencing chemistry.',
  },
  {
    id: 'Ua4bh9Dr6QE',
    title: 'Gel Electrophoresis Explained in 2 minutes',
    channel: 'yourgenome',
    level: 'beginner',
    description: 'A rapid refresher on running and reading a DNA gel.',
  },
  {
    id: 'OIVJppcZ6L8',
    title: 'CRISPR Cas9',
    channel: 'YouTube educational video',
    level: 'advanced',
    description: 'A visual overview of CRISPR-Cas9 genome editing.',
  },
  {
    id: 'avM1Yg5oEu0',
    title: 'CRISPR-Cas9 gene editing — with Jennifer Doudna',
    channel: 'UC Berkeley',
    level: 'advanced',
    description: 'A co-discoverer of CRISPR-Cas9 explains how the system works.',
  },
]

export interface UnderstandingBook {
  title: string
  author: string
  publisher: string
  level: UnderstandingLevel
  access: 'free' | 'paid'
  description: string
  href: string
  isbn?: string
}

export const understandingBooks: UnderstandingBook[] = [
  {
    title: 'Molecular Biology of the Cell',
    author: 'Bruce Alberts et al.',
    publisher: 'W. W. Norton / Garland Science',
    level: 'advanced',
    access: 'free',
    description: 'The reference cell and molecular biology textbook, searchable on the NCBI Bookshelf.',
    href: 'https://www.ncbi.nlm.nih.gov/books/NBK21054/',
    isbn: '978-0815344322',
  },
  {
    title: 'Molecular Biology of the Gene',
    author: 'James D. Watson et al.',
    publisher: 'Pearson',
    level: 'advanced',
    access: 'paid',
    description: 'A classic gene-expression textbook with strong molecular detail.',
    href: 'https://www.pearson.com/store/p/molecular-biology-of-the-gene/P100000824283',
    isbn: '978-0321762436',
  },
  {
    title: 'Lewin’s Genes XII',
    author: 'Jocelyn E. Krebs, Elliott S. Goldstein, Stephen T. Kilpatrick',
    publisher: 'Jones & Bartlett Learning',
    level: 'advanced',
    access: 'paid',
    description: 'A comprehensive reference on gene structure, expression and regulation.',
    href: 'https://www.jblearning.com/catalog/productdetails/9781284104493',
    isbn: '978-1284104493',
  },
  {
    title: 'Molecular Cloning: A Laboratory Manual (4th edition)',
    author: 'Michael R. Green, Joseph Sambrook',
    publisher: 'Cold Spring Harbor Laboratory Press',
    level: 'advanced',
    access: 'paid',
    description: 'The standard bench manual for cloning, PCR and nucleic-acid methods.',
    href: 'https://cshlpress.org/link/molclon3.htm',
    isbn: '978-1936113415',
  },
  {
    title: 'PCR Protocols (Methods in Molecular Biology)',
    author: 'Edited by Daniel J. Park',
    publisher: 'Humana / Springer',
    level: 'intermediate',
    access: 'paid',
    description: 'Step-by-step PCR protocols with troubleshooting notes.',
    href: 'https://link.springer.com/book/10.1007/978-1-60761-944-4',
    isbn: '978-1607619437',
  },
  {
    title: 'Real-time PCR',
    author: 'M. Tevfik Dorak (editor)',
    publisher: 'Taylor & Francis',
    level: 'intermediate',
    access: 'paid',
    description: 'A practical guide to qPCR chemistry, instruments and data analysis.',
    href: 'https://www.taylorfrancis.com/books/edit/10.4324/9780203967317/real-time-pcr-tevfik-dorak',
    isbn: '978-0415377348',
  },
  {
    title: 'CRISPR-Cas: A Laboratory Manual',
    author: 'Jennifer Doudna, Prashant Mali (editors)',
    publisher: 'Cold Spring Harbor Laboratory Press',
    level: 'advanced',
    access: 'paid',
    description: 'Protocols and design guidance for CRISPR experiments.',
    href: 'https://cshlpress.org/default.tpl?--eqskudatarq=1074&action=full&newtitle=CRISPR-Cas%3A%20A%20Laboratory%20Manual',
    isbn: '978-1621821311',
  },
  {
    title: 'Biology 2e',
    author: 'Mary Ann Clark, Matthew Douglas, Jung Choi',
    publisher: 'OpenStax',
    level: 'beginner',
    access: 'free',
    description: 'An open textbook covering DNA structure, replication and gene expression.',
    href: 'https://openstax.org/details/books/biology-2e',
  },
  {
    title: 'Biochemistry Free For All',
    author: 'Kevin Ahern, Indira Rajagopal, Taralyn Tan',
    publisher: 'Oregon State University',
    level: 'intermediate',
    access: 'free',
    description: 'An open biochemistry text with clear nucleic-acid and enzyme chapters.',
    href: 'https://open.oregonstate.education/biochemfreeforall',
  },
]

export interface UnderstandingPresentation {
  title: string
  provider: string
  description: string
  href: string
}

export const understandingPresentations: UnderstandingPresentation[] = [
  {
    title: 'MIT 7.016 Introductory Biology',
    provider: 'MIT OpenCourseWare',
    description: 'Full lecture slides, videos and problem sets covering molecular biology fundamentals.',
    href: 'https://ocw.mit.edu/courses/7-016-introductory-biology-fall-2018/',
  },
  {
    title: 'MIT 7.28 Molecular Biology',
    provider: 'MIT OpenCourseWare',
    description: 'Advanced lectures and presentations on gene expression, replication and repair.',
    href: 'https://ocw.mit.edu/courses/7-28-molecular-biology-spring-2005/',
  },
  {
    title: 'iBiology — molecular biology seminars',
    provider: 'iBiology',
    description: 'Research seminars from leading scientists, many with downloadable slides.',
    href: 'https://www.ibiology.org/',
  },
  {
    title: 'HHMI BioInteractive — central dogma and PCR',
    provider: 'Howard Hughes Medical Institute',
    description: 'Classroom-ready animations, click-and-learn interactives and teaching resources.',
    href: 'https://www.biointeractive.org/classroom-resources',
  },
]

export interface UnderstandingGlossaryEntry {
  term: string
  definition: string
  level: UnderstandingLevel
}

export const understandingGlossary: UnderstandingGlossaryEntry[] = [
  { term: 'A260/280', definition: 'The ratio of absorbance at 260 nm and 280 nm used to estimate nucleic-acid purity; about 1.8 for DNA and 2.0 for RNA.', level: 'beginner' },
  { term: 'Annealing', definition: 'The step in PCR where primers bind complementary template sequences at a defined temperature.', level: 'beginner' },
  { term: 'Cq (Ct)', definition: 'The PCR cycle at which fluorescence crosses the threshold; lower values indicate more starting template.', level: 'intermediate' },
  { term: 'Denaturation', definition: 'Separation of the DNA double helix into single strands, usually by heat.', level: 'beginner' },
  { term: 'dNTP', definition: 'A deoxynucleoside triphosphate (dATP, dTTP, dGTP, dCTP) used as a DNA building block.', level: 'beginner' },
  { term: 'Extension', definition: 'The PCR step in which DNA polymerase adds nucleotides to a primer.', level: 'beginner' },
  { term: 'gDNA', definition: 'Genomic DNA — the full chromosomal DNA content of a cell.', level: 'beginner' },
  { term: 'Ladder', definition: 'A mixture of DNA fragments of known sizes used to estimate sample fragment sizes on a gel.', level: 'beginner' },
  { term: 'Master mix', definition: 'A premixed solution containing buffer, polymerase, dNTPs and other shared reaction components.', level: 'beginner' },
  { term: 'Melting temperature (Tm)', definition: 'The temperature at which half of a DNA duplex is separated; guides primer annealing temperatures.', level: 'intermediate' },
  { term: 'Mg²⁺', definition: 'Magnesium ions required as a cofactor by DNA polymerases; concentration affects specificity and yield.', level: 'intermediate' },
  { term: 'NTC', definition: 'No-template control — a reaction with water instead of DNA that detects contamination.', level: 'beginner' },
  { term: 'PAM', definition: 'Protospacer-adjacent motif — a short sequence next to a CRISPR target that Cas enzymes recognise.', level: 'advanced' },
  { term: 'Primer', definition: 'A short single-stranded oligonucleotide that provides a starting point for DNA synthesis.', level: 'beginner' },
  { term: 'qPCR', definition: 'Quantitative real-time PCR — PCR monitored cycle by cycle with fluorescence.', level: 'intermediate' },
  { term: 'RT-PCR', definition: 'Reverse-transcription PCR — RNA is converted to cDNA before amplification.', level: 'intermediate' },
  { term: 'Sanger sequencing', definition: 'A chain-termination sequencing method that reads DNA one base at a time.', level: 'intermediate' },
  { term: 'Specificity', definition: 'The ability of an assay to detect only the intended target rather than related sequences.', level: 'intermediate' },
  { term: 'Template', definition: 'The nucleic-acid sample that a polymerase copies.', level: 'beginner' },
  { term: 'Wastage', definition: 'The extra reagent volume planned to cover pipetting losses and repeats.', level: 'beginner' },
]

export interface UnderstandingReference {
  label: string
  href: string
  note: string
}

export const understandingReferences: UnderstandingReference[] = [
  {
    label: 'NCBI Bookshelf — Molecular Biology of the Cell',
    href: 'https://www.ncbi.nlm.nih.gov/books/NBK21054/',
    note: 'Free, full-text reference for cell and molecular biology.',
  },
  {
    label: 'OpenStax Biology 2e',
    href: 'https://openstax.org/details/books/biology-2e',
    note: 'Free, peer-reviewed introductory textbook.',
  },
  {
    label: 'NEB — protocol library',
    href: 'https://www.neb.com/en/protocols',
    note: 'Manufacturer protocols; always confirm the current version before use.',
  },
  {
    label: 'Bio-Rad — PCR and qPCR resources',
    href: 'https://www.bio-rad.com/en-us/applications-technologies/pcr',
    note: 'Manufacturer application notes and instrument guidance.',
  },
]
