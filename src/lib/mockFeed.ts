import { NormalizedArticle } from "./types";

function minutesAgoISO(mins: number): string {
  return new Date(Date.now() - mins * 60_000).toISOString();
}

export function getInstitutionalDemoArticles(): NormalizedArticle[] {
  return [
    {
      id: "wire_nvda_capex_01",
      title:
        "Hyperscale Cloud Capex Guidance Raised 24% Through Q2 as Next-Gen GPU Rack Shipments Accelerate Ahead of Street Consensus",
      snippet:
        "Supply chain checks across Taiwan foundry and liquid-cooling ODMs confirm full allocation of next-generation compute clusters, prompting three Wall Street desks to lift data-center revenue estimates.",
      url: "https://www.reuters.com/technology/artificial-intelligence/",
      imageUrl:
        "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=1000&q=80",
      publishedAt: minutesAgoISO(3),
      readTimeMin: 4,
      source: {
        name: "Reuters",
        domain: "reuters.com",
        oprScore: 9.4,
        countryCode: "US",
        tier: "Tier-1 Institutional",
      },
      sentiment: {
        polarity: "positive",
        score: 0.86,
        confidence: 94,
        marketSignal: "STRONG BULLISH",
      },
      entities: [
        { name: "NVIDIA", ticker: "NVDA", type: "organization", count: 4 },
        { name: "TSMC", ticker: "TSM", type: "organization", count: 3 },
        { name: "Microsoft", ticker: "MSFT", type: "organization", count: 2 },
        { name: "Broadcom", ticker: "AVGO", type: "organization", count: 1 },
      ],
      categories: ["Semiconductors", "Cloud Capex", "Equities"],
      catalystType: "Capex & Supply Chain",
      alphaTakeaway:
        "Upward hyperscaler capex revisions have preceded +4.2% 10-day relative outperformance across Tier-1 foundry and optical interconnect names over the past six earnings cycles.",
      bullCase:
        "Sold-out CoWoS packaging and liquid-cooled rack backlog lock in multi-quarter gross margin stability above 74% with zero hyperscaler order deferrals.",
      bearCase:
        "Elevated customer concentration among four cloud buyers leaves multiple vulnerable if enterprise downstream software ROI slows in 2H.",
      coverage: {
        outletCount: 18,
        bullishPct: 72,
        neutralPct: 17,
        bearishPct: 11,
        blindspotLabel: "Consensus",
        outlets: ["Reuters", "Bloomberg", "Nikkei Asia", "Barron's", "CNBC"],
      },
    },
    {
      id: "wire_fed_rates_02",
      title:
        "Treasury Term Premiums Edge Higher After Core Services Print Prompts Swap Desks to Trim Rate-Cut Odds",
      snippet:
        "Overnight index swaps pared near-term easing probabilities by 14 bps following sticky shelter and insurance components, steepening the 2s10s curve in morning New York trading.",
      url: "https://www.bloomberg.com/markets/rates-bonds",
      imageUrl:
        "https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?auto=format&fit=crop&w=1000&q=80",
      publishedAt: minutesAgoISO(9),
      readTimeMin: 3,
      source: {
        name: "Bloomberg",
        domain: "bloomberg.com",
        oprScore: 9.5,
        countryCode: "US",
        tier: "Tier-1 Institutional",
      },
      sentiment: {
        polarity: "negative",
        score: -0.58,
        confidence: 89,
        marketSignal: "BEARISH",
      },
      entities: [
        { name: "JPMorgan", ticker: "JPM", type: "organization", count: 3 },
        { name: "Goldman Sachs", ticker: "GS", type: "organization", count: 2 },
      ],
      categories: ["Macro & Rates", "Treasuries"],
      catalystType: "Macro & Rates",
      alphaTakeaway:
        "Higher front-end real yields compress multiples on unprofitable long-duration growth while expanding net interest income tailwinds for money-center banks.",
      bullCase:
        "Large-cap banks (JPM, GS) benefit from steeper curve carry and resilient corporate debt underwriting pipelines.",
      bearCase:
        "10-year yields pushing above 4.35% historically trigger mechanical risk-parity de-grossing in high-beta software.",
      coverage: {
        outletCount: 24,
        bullishPct: 18,
        neutralPct: 24,
        bearishPct: 58,
        blindspotLabel: "Retail Divergence",
        outlets: ["Bloomberg", "WSJ", "FT", "MarketWatch"],
      },
    },
    {
      id: "wire_lly_glp1_03",
      title:
        "Oral Small-Molecule GLP-1 Phase 3 Trial Clears Primary Endpoint With Placebo-Like Tolerability",
      snippet:
        "Top-line readout demonstrated 16.8% mean weight reduction at week 52 without cold-chain peptide manufacturing constraints, clearing path for global regulatory submissions.",
      url: "https://www.statnews.com/category/pharma/",
      imageUrl:
        "https://images.unsplash.com/photo-1579154204601-01588f351e67?auto=format&fit=crop&w=1000&q=80",
      publishedAt: minutesAgoISO(16),
      readTimeMin: 5,
      source: {
        name: "STAT News",
        domain: "statnews.com",
        oprScore: 8.5,
        countryCode: "US",
        tier: "Tier-1 Institutional",
      },
      sentiment: {
        polarity: "positive",
        score: 0.91,
        confidence: 96,
        marketSignal: "STRONG BULLISH",
      },
      entities: [
        { name: "Eli Lilly", ticker: "LLY", type: "organization", count: 5 },
        { name: "Novo Nordisk", ticker: "NVO", type: "organization", count: 3 },
      ],
      categories: ["Healthcare", "Biotech Catalysts"],
      catalystType: "Clinical Readout",
      alphaTakeaway:
        "Oral small-molecule synthesis removes sterile injector bottlenecks, materially expanding primary-care prescription volume and gross margin ceiling.",
      bullCase:
        "Scalable tablet manufacturing unlocks international payer coverage at price points injectable competitors cannot match.",
      bearCase:
        "Liver-enzyme monitoring across broader post-marketing cohorts remains a key FDA label watch item.",
      coverage: {
        outletCount: 15,
        bullishPct: 81,
        neutralPct: 13,
        bearishPct: 6,
        blindspotLabel: "Institutional Blindspot",
        outlets: ["STAT News", "Reuters", "FT", "FiercePharma"],
      },
    },
    {
      id: "wire_panw_ma_04",
      title:
        "Identity Security Leader Weighs $14.5B Acquisition to Consolidate Enterprise Cloud Access Controls",
      snippet:
        "Advisors led by Morgan Stanley are finalizing diligence terms at a reported 31% premium to the 30-day volume-weighted average price.",
      url: "https://www.ft.com/mergers-acquisitions",
      imageUrl:
        "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1000&q=80",
      publishedAt: minutesAgoISO(24),
      readTimeMin: 4,
      source: {
        name: "Financial Times",
        domain: "ft.com",
        oprScore: 9.2,
        countryCode: "UK",
        tier: "Tier-1 Institutional",
      },
      sentiment: {
        polarity: "positive",
        score: 0.74,
        confidence: 91,
        marketSignal: "BULLISH",
      },
      entities: [
        { name: "Palo Alto Networks", ticker: "PANW", type: "organization", count: 4 },
        { name: "CrowdStrike", ticker: "CRWD", type: "organization", count: 2 },
      ],
      categories: ["M&A", "Cybersecurity"],
      catalystType: "M&A / Deal Flow",
      alphaTakeaway:
        "Strategic buyout multiples above 11x forward ARR put a valuation floor under mid-cap identity and zero-trust software peers.",
      bullCase:
        "Platform cross-sell across Fortune 500 CISOs accelerates net retention above 122% within two quarters of close.",
      bearCase:
        "FTC second-request review and stock-based dilution could weigh on near-term acquirer free-cash-flow margins.",
      coverage: {
        outletCount: 11,
        bullishPct: 64,
        neutralPct: 27,
        bearishPct: 9,
        blindspotLabel: "Institutional Blindspot",
        outlets: ["Financial Times", "WSJ", "CRN", "Bloomberg"],
      },
    },
    {
      id: "wire_tsla_auto_05",
      title:
        "European EV Registrations Fall 9.4% YoY as Dealer Incentives and Import Tariffs Squeeze Auto Margins",
      snippet:
        "Monthly registration filings across Germany and France show aggressive Q4 discounting to clear lot inventory, raising scrutiny over fourth-quarter automotive gross margins.",
      url: "https://www.wsj.com/business/autos",
      imageUrl:
        "https://images.unsplash.com/photo-1593941707882-a5bba14938c7?auto=format&fit=crop&w=1000&q=80",
      publishedAt: minutesAgoISO(31),
      readTimeMin: 4,
      source: {
        name: "Wall Street Journal",
        domain: "wsj.com",
        oprScore: 9.3,
        countryCode: "US",
        tier: "Tier-1 Institutional",
      },
      sentiment: {
        polarity: "negative",
        score: -0.76,
        confidence: 92,
        marketSignal: "HIGH-RISK BEARISH",
      },
      entities: [
        { name: "Tesla", ticker: "TSLA", type: "organization", count: 5 },
      ],
      categories: ["Automotive", "Earnings Risk"],
      catalystType: "Earnings & Guidance",
      alphaTakeaway:
        "Sustained European promotional financing historically trims 120–180 bps from quarterly auto ex-credits gross margin.",
      bullCase:
        "Energy storage megapack deployments growing >90% YoY partially offset passenger-vehicle pricing pressure.",
      bearCase:
        "Consensus Q4 delivery estimates remain 4% above run-rate European and China weekly insurance registration data.",
      coverage: {
        outletCount: 29,
        bullishPct: 21,
        neutralPct: 14,
        bearishPct: 65,
        blindspotLabel: "Retail Divergence",
        outlets: ["WSJ", "Reuters", "Handelsblatt", "CNBC", "Electrek"],
      },
    },
    {
      id: "wire_btc_etf_06",
      title:
        "Spot Bitcoin ETFs Post $890M Single-Session Net Inflow as State Pension & Treasury Allocations Expand",
      snippet:
        "13F custody disclosures confirm three public retirement systems initiated regulated spot ETF positions alongside corporate balance-sheet buyers.",
      url: "https://www.coindesk.com/markets/",
      imageUrl:
        "https://images.unsplash.com/photo-1518546305927-5a555bb7020d?auto=format&fit=crop&w=1000&q=80",
      publishedAt: minutesAgoISO(39),
      readTimeMin: 3,
      source: {
        name: "CoinDesk",
        domain: "coindesk.com",
        oprScore: 8.1,
        countryCode: "US",
        tier: "Tier-1 Institutional",
      },
      sentiment: {
        polarity: "positive",
        score: 0.79,
        confidence: 88,
        marketSignal: "STRONG BULLISH",
      },
      entities: [
        { name: "Bitcoin", ticker: "BTC", type: "brand", count: 5 },
        { name: "BlackRock", ticker: "BLK", type: "organization", count: 3 },
        { name: "Coinbase", ticker: "COIN", type: "organization", count: 3 },
      ],
      categories: ["Digital Assets", "ETF Flows"],
      catalystType: "Capital Allocation",
      alphaTakeaway:
        "Spot ETF daily net creations exceeding 5x daily mined supply tighten exchange float and lift prime custody fee run-rates.",
      bullCase:
        "Institutional RIA model-portfolio inclusion (1%–3% sleeve) provides steady passive bid independent of retail leverage.",
      bearCase:
        "CME basis funding rates above 14% annualized indicate crowded leveraged carry trades vulnerable to sharp liquidations.",
      coverage: {
        outletCount: 19,
        bullishPct: 74,
        neutralPct: 16,
        bearishPct: 10,
        blindspotLabel: "Consensus",
        outlets: ["CoinDesk", "Bloomberg", "The Block", "Reuters"],
      },
    },
    {
      id: "wire_orcl_cloud_07",
      title:
        "Multi-Cloud Database RPO Backlog Tops $98B on Federal Defense and Sovereign Compute Contracts",
      snippet:
        "Remaining performance obligations jumped 33% YoY as regulated healthcare and defense workloads migrated legacy clusters to dedicated cloud regions.",
      url: "https://www.cnbc.com/technology/",
      imageUrl:
        "https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1000&q=80",
      publishedAt: minutesAgoISO(48),
      readTimeMin: 3,
      source: {
        name: "CNBC",
        domain: "cnbc.com",
        oprScore: 8.9,
        countryCode: "US",
        tier: "Tier-1 Institutional",
      },
      sentiment: {
        polarity: "positive",
        score: 0.69,
        confidence: 87,
        marketSignal: "BULLISH",
      },
      entities: [
        { name: "Oracle", ticker: "ORCL", type: "organization", count: 4 },
        { name: "Amazon", ticker: "AMZN", type: "organization", count: 2 },
        { name: "Palantir", ticker: "PLTR", type: "organization", count: 2 },
      ],
      categories: ["Cloud Infrastructure", "Defense Tech"],
      catalystType: "Earnings & Guidance",
      alphaTakeaway:
        "Contracted multi-year sovereign cloud RPO insulates top-line acceleration from short-cycle seat-based enterprise software slowdowns.",
      bullCase:
        "Database-on-hyperscaler partnerships turn former cloud rivals into high-margin distribution channels.",
      bearCase:
        "Data-center buildout capex pushes near-term free cash flow conversion below 5-year historical averages.",
      coverage: {
        outletCount: 14,
        bullishPct: 68,
        neutralPct: 22,
        bearishPct: 10,
        blindspotLabel: "Institutional Blindspot",
        outlets: ["CNBC", "Barron's", "Reuters", "Nextgov"],
      },
    },
    {
      id: "wire_ceg_power_08",
      title:
        "Independent Nuclear Generators Lock In 15-Year Hyperscaler Power Agreements at 38% Premium to Forward Curve",
      snippet:
        "PJM and ERCOT grid interconnection queues exceeding five years are forcing cloud operators to sign long-term baseload nuclear PPAs.",
      url: "https://www.reuters.com/business/energy/",
      imageUrl:
        "https://images.unsplash.com/photo-1473341304170-971dccb5ac1e?auto=format&fit=crop&w=1000&q=80",
      publishedAt: minutesAgoISO(57),
      readTimeMin: 4,
      source: {
        name: "Reuters Energy",
        domain: "reuters.com",
        oprScore: 9.4,
        countryCode: "US",
        tier: "Tier-1 Institutional",
      },
      sentiment: {
        polarity: "positive",
        score: 0.64,
        confidence: 85,
        marketSignal: "BULLISH",
      },
      entities: [
        { name: "Constellation Energy", ticker: "CEG", type: "organization", count: 4 },
        { name: "Microsoft", ticker: "MSFT", type: "organization", count: 2 },
        { name: "Meta", ticker: "META", type: "organization", count: 1 },
      ],
      categories: ["Energy & Power", "Utilities"],
      catalystType: "Capital Allocation",
      alphaTakeaway:
        "Inflation-indexed 24/7 carbon-free PPAs re-rate merchant nuclear fleets from cyclical utilities toward contracted infrastructure multiples.",
      bullCase:
        "Behind-the-meter co-location contracts command premium $/MWh spreads with investment-grade counterparties.",
      bearCase:
        "FERC colocation tariff rulings could require incremental transmission cost-sharing.",
      coverage: {
        outletCount: 12,
        bullishPct: 70,
        neutralPct: 20,
        bearishPct: 10,
        blindspotLabel: "Institutional Blindspot",
        outlets: ["Reuters", "Utility Dive", "Bloomberg", "WSJ"],
      },
    },
    {
      id: "wire_aapl_reg_09",
      title:
        "Competition Regulators Issue Formal Information Requests Over Mobile App-Store Payment Steering Rules",
      snippet:
        "Antitrust officials requested internal fee-tier documentation across US and EU digital marketplaces ahead of Q1 services revenue guidance.",
      url: "https://www.politico.com/technology",
      imageUrl:
        "https://images.unsplash.com/photo-1512941937669-90a1b58e7e9c?auto=format&fit=crop&w=1000&q=80",
      publishedAt: minutesAgoISO(71),
      readTimeMin: 3,
      source: {
        name: "Politico",
        domain: "politico.com",
        oprScore: 8.6,
        countryCode: "US",
        tier: "Tier-1 Institutional",
      },
      sentiment: {
        polarity: "negative",
        score: -0.44,
        confidence: 83,
        marketSignal: "BEARISH",
      },
      entities: [
        { name: "Apple", ticker: "AAPL", type: "organization", count: 4 },
        { name: "Alphabet", ticker: "GOOGL", type: "organization", count: 3 },
      ],
      categories: ["Regulatory", "Mega-Cap Tech"],
      catalystType: "Regulatory / Legal",
      alphaTakeaway:
        "Direct EPS exposure to EU/US steering remedies is estimated at <3% of consolidated operating income, though headline overhang caps multiple expansion.",
      bullCase:
        "Installed-base hardware upgrade cycle and on-device services attach rates remain resilient.",
      bearCase:
        "High-margin App Store take-rate compression directly impacts the highest-multiple segment of the business.",
      coverage: {
        outletCount: 22,
        bullishPct: 16,
        neutralPct: 32,
        bearishPct: 52,
        blindspotLabel: "Consensus",
        outlets: ["Politico", "FT", "The Verge", "Bloomberg"],
      },
    },
    {
      id: "wire_mu_hbm_10",
      title:
        "DRAM Contract Pricing Stabilizes as HBM3E & HBM4 Qualification Shipments Ramp Across GPU Vendors",
      snippet:
        "Channel checks show legacy PC/smartphone DDR5 inventory normalizing while high-bandwidth memory lines remain 100% booked through calendar year-end.",
      url: "https://asia.nikkei.com/Business/Tech/Semiconductors",
      imageUrl:
        "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1000&q=80",
      publishedAt: minutesAgoISO(88),
      readTimeMin: 4,
      source: {
        name: "Nikkei Asia",
        domain: "asia.nikkei.com",
        oprScore: 8.7,
        countryCode: "JP",
        tier: "Tier-1 Institutional",
      },
      sentiment: {
        polarity: "positive",
        score: 0.38,
        confidence: 82,
        marketSignal: "BULLISH",
      },
      entities: [
        { name: "Micron", ticker: "MU", type: "organization", count: 4 },
        { name: "NVIDIA", ticker: "NVDA", type: "organization", count: 2 },
        { name: "AMD", ticker: "AMD", type: "organization", count: 2 },
      ],
      categories: ["Semiconductors", "Memory"],
      catalystType: "Capex & Supply Chain",
      alphaTakeaway:
        "HBM wafer-trade ratios (3:1 vs standard DDR5) structurally constrain industry bit supply and protect blended DRAM gross margins.",
      bullCase:
        "Mix shift toward high-ASP HBM stacks drives record data-center revenue share above 50%.",
      bearCase:
        "Consumer PC and Android handset unit sluggishness weighs on non-HBM commodity NAND pricing.",
      coverage: {
        outletCount: 9,
        bullishPct: 56,
        neutralPct: 33,
        bearishPct: 11,
        blindspotLabel: "Institutional Blindspot",
        outlets: ["Nikkei Asia", "TrendForce", "Reuters"],
      },
    },
  ];
}
