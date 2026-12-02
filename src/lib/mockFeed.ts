import { NormalizedArticle } from "./types";

function minutesAgoISO(mins: number): string {
  return new Date(Date.now() - mins * 60_000).toISOString();
}

export function getInstitutionalDemoArticles(): NormalizedArticle[] {
  return [
    {
      id: "apitube_demo_nvda_01",
      title:
        "Hyperscale Cloud Capex Guidance Raised 24% Through Q2 as Next-Gen AI Rack Shipments Accelerate Ahead of Consensus",
      snippet:
        "Supply chain checks across Taiwan foundry and liquid-cooling ODMs confirm full allocation of next-generation GPU clusters, prompting three Wall Street desks to lift data-center revenue estimates.",
      url: "https://www.reuters.com/technology/artificial-intelligence/",
      publishedAt: minutesAgoISO(4),
      source: {
        name: "Reuters Financial Wire",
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
      categories: ["Semiconductors", "AI Infrastructure", "Equities"],
      catalystType: "Capex & Supply Chain",
      alphaTakeaway:
        "Sustained hyperscaler capex revisions historically precede +4.2% 10-day relative outperformance across Tier-1 semiconductor equipment and optical interconnect suppliers.",
    },
    {
      id: "apitube_demo_fed_02",
      title:
        "Treasury Term Premiums Edge Higher After Core Services Inflation Prints Above Median Desk Forecast",
      snippet:
        "Swap markets pared implied near-term rate-cut probabilities by 14 bps following sticky shelter and financial services components, steepening the 2s10s curve in morning New York trade.",
      url: "https://www.bloomberg.com/markets/rates-bonds",
      publishedAt: minutesAgoISO(11),
      source: {
        name: "Bloomberg Markets",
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
        { name: "Federal Reserve", ticker: "DXY", type: "organization", count: 5 },
        { name: "JPMorgan", ticker: "JPM", type: "organization", count: 2 },
        { name: "Goldman Sachs", ticker: "GS", type: "organization", count: 1 },
      ],
      categories: ["Macro & Rates", "Fixed Income", "Central Banks"],
      catalystType: "Macro & Rates",
      alphaTakeaway:
        "Hawkish repricing on the front end pressures long-duration unprofitable SaaS multiples while supporting net interest income guidance for money-center banks.",
    },
    {
      id: "apitube_demo_ma_03",
      title:
        "Cybersecurity Identity Leader Explores $14.5B Strategic Acquisition to Consolidate Autonomous Agent Access Controls",
      snippet:
        "People familiar with the matter report late-stage diligence led by Morgan Stanley advisors, targeting a 31% premium over the 30-day volume-weighted average price.",
      url: "https://www.ft.com/mergers-acquisitions",
      publishedAt: minutesAgoISO(19),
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
        { name: "Palo Alto Networks", ticker: "PANW", type: "organization", count: 3 },
        { name: "CrowdStrike", ticker: "CRWD", type: "organization", count: 2 },
        { name: "Morgan Stanley", ticker: "MS", type: "organization", count: 2 },
      ],
      categories: ["M&A", "Enterprise Software", "Cybersecurity"],
      catalystType: "M&A / Deal Flow",
      alphaTakeaway:
        "Strategic M&A multiples above 11x NTM ARR signal renewed enterprise software consolidation; watch sympathy re-rating across mid-cap identity security peers.",
    },
    {
      id: "apitube_demo_ev_04",
      title:
        "European EV Registrations Contract 9.4% YoY Amid Tariff Friction and Margin Compression Warnings",
      snippet:
        "Automakers accelerated dealer incentives across Germany and France to clear Q4 inventory, raising analyst scrutiny over fourth-quarter automotive gross margins.",
      url: "https://www.wsj.com/business/autos",
      publishedAt: minutesAgoISO(28),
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
        { name: "Tesla", ticker: "TSLA", type: "organization", count: 4 },
        { name: "Volkswagen", ticker: "VWAGY", type: "organization", count: 2 },
      ],
      categories: ["Automotive", "Global Trade", "Earnings Risk"],
      catalystType: "Earnings & Guidance",
      alphaTakeaway:
        "High-conviction negative polarity cluster across Tier-1 European auto bureaus; monitor put-skew expansion ahead of monthly delivery prints.",
    },
    {
      id: "apitube_demo_btc_05",
      title:
        "Institutional Spot Digital Asset ETFs Record $890M Single-Session Net Inflow Led by Sovereign & Pension Allocations",
      snippet:
        "Custody filings show three newly onboarded state pension mandates increasing regulated ETF exposure alongside corporate treasury reserve diversification.",
      url: "https://www.coindesk.com/markets",
      publishedAt: minutesAgoISO(37),
      source: {
        name: "CoinDesk Institutional",
        domain: "coindesk.com",
        oprScore: 7.9,
        countryCode: "US",
        tier: "Tier-2 Verified",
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
        { name: "Coinbase", ticker: "COIN", type: "organization", count: 2 },
      ],
      categories: ["Crypto & Digital Assets", "ETF Flows", "Institutional"],
      catalystType: "Capital Allocation",
      alphaTakeaway:
        "Multi-session spot ETF net inflows above $750M correlate strongly with exchange custody fee expansion and shrinking liquid float.",
    },
    {
      id: "apitube_demo_bio_06",
      title:
        "Next-Gen Oral GLP-1 Phase 3 Trial Clears Primary Endpoint With Superior Tolerability Profile",
      snippet:
        "Top-line readout demonstrated 16.8% mean weight reduction at week 52 with discontinuation rates matching placebo, de-risking commercial launch timelines.",
      url: "https://www.statnews.com/pharma",
      publishedAt: minutesAgoISO(46),
      source: {
        name: "STAT Biotech Intelligence",
        domain: "statnews.com",
        oprScore: 8.4,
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
        { name: "Eli Lilly", ticker: "LLY", type: "organization", count: 4 },
        { name: "Novo Nordisk", ticker: "NVO", type: "organization", count: 3 },
      ],
      categories: ["Biotech & Pharma", "Clinical Catalysts"],
      catalystType: "Product Catalyst",
      alphaTakeaway:
        "Clean tolerability removes manufacturing bottleneck concerns compared to peptide injectables, expanding addressable primary-care TAM.",
    },
    {
      id: "apitube_demo_cloud_07",
      title:
        "Enterprise Database Bookings Surge 33% on Multi-Cloud Sovereign AI Workloads and Federal Contracts",
      snippet:
        "Remaining performance obligations topped $98 billion as regulated healthcare and defense agencies migrated legacy on-prem clusters to dedicated AI regions.",
      url: "https://www.cnbc.com/technology",
      publishedAt: minutesAgoISO(55),
      source: {
        name: "CNBC Pro",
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
        { name: "Alphabet", ticker: "GOOGL", type: "organization", count: 2 },
      ],
      categories: ["Cloud Infrastructure", "Enterprise IT", "AI Infrastructure"],
      catalystType: "Earnings & Guidance",
      alphaTakeaway:
        "Accelerating RPO backlog conversion provides multi-quarter revenue visibility insulated from short-cycle seat-based SaaS headwinds.",
    },
    {
      id: "apitube_demo_energy_08",
      title:
        "Grid Interconnection Bottlenecks Spur 15-Year Nuclear & Baseload Power Purchase Agreements From Tech Majors",
      snippet:
        "Independent power producers secured inflation-escalated PPA pricing 38% above merchant forward curves to guarantee 24/7 carbon-free gigawatt capacity.",
      url: "https://www.reuters.com/business/energy",
      publishedAt: minutesAgoISO(68),
      source: {
        name: "Reuters Energy Desk",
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
        { name: "Constellation Energy", ticker: "CEG", type: "organization", count: 3 },
        { name: "Microsoft", ticker: "MSFT", type: "organization", count: 2 },
        { name: "Meta", ticker: "META", type: "organization", count: 1 },
      ],
      categories: ["Energy & Utilities", "Power Grid", "AI Infrastructure"],
      catalystType: "Capital Allocation",
      alphaTakeaway:
        "Long-dated hyperscaler PPAs transform merchant generation assets into contracted infrastructure cash flows with re-rating upside.",
    },
    {
      id: "apitube_demo_reg_09",
      title:
        "Antitrust Regulators Open Formal Inquiry Into App-Store Payment Routing Fees Across Digital Marketplaces",
      snippet:
        "Competition authorities issued civil investigative demands seeking internal fee-structure documents, introducing headline overhang ahead of Q1 services guidance.",
      url: "https://www.politico.com/technology",
      publishedAt: minutesAgoISO(82),
      source: {
        name: "Politico Pro",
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
        "Historically manageable EPS impact (<2.5% services gross profit), but headline velocity often caps near-term multiple expansion.",
    },
    {
      id: "apitube_demo_semi_10",
      title:
        "Memory Spot Pricing Stabilizes as High-Bandwidth HBM4 Qualification Samples Ship to Lead GPU Partners",
      snippet:
        "Channel inventory normalization in legacy DDR5 paired with sold-out HBM capacity keeps blended DRAM gross margins near cycle highs.",
      url: "https://asia.nikkei.com/Business/Tech/Semiconductors",
      publishedAt: minutesAgoISO(96),
      source: {
        name: "Nikkei Asia",
        domain: "asia.nikkei.com",
        oprScore: 8.7,
        countryCode: "JP",
        tier: "Tier-1 Institutional",
      },
      sentiment: {
        polarity: "neutral",
        score: 0.14,
        confidence: 80,
        marketSignal: "NEUTRAL",
      },
      entities: [
        { name: "Micron", ticker: "MU", type: "organization", count: 3 },
        { name: "NVIDIA", ticker: "NVDA", type: "organization", count: 2 },
        { name: "AMD", ticker: "AMD", type: "organization", count: 2 },
      ],
      categories: ["Semiconductors", "Hardware"],
      catalystType: "Capex & Supply Chain",
      alphaTakeaway:
        "Balanced spot-market pricing mixed with HBM mix-shift supports consensus gross margin floors without triggering cyclical oversupply alarms.",
    },
  ];
}
