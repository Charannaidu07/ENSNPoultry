"""Idempotent reference catalog seeder for ENSN Poultry Market.

STRICT PRODUCTION GUARANTEE:
This module ONLY seeds static reference tables (states, districts, priority markets,
poultry categories/products, proposed companies, and data source definitions).
It NEVER inserts fabricated, random, or sample market prices!
"""
from sqlalchemy.orm import Session

from models import (
    Category,
    Company,
    DataSource,
    District,
    Market,
    Product,
    State,
)


STATES_AND_UTS = [
    ("Andhra Pradesh", "AP", "state", 1),
    ("Tamil Nadu", "TN", "state", 1),
    ("Telangana", "TS", "state", 2),
    ("Karnataka", "KA", "state", 2),
    ("Kerala", "KL", "state", 2),
    ("Puducherry", "PY", "ut", 2),
    ("Maharashtra", "MH", "state", 3),
    ("Gujarat", "GJ", "state", 3),
    ("Rajasthan", "RJ", "state", 3),
    ("Madhya Pradesh", "MP", "state", 3),
    ("Uttar Pradesh", "UP", "state", 3),
    ("Delhi", "DL", "ut", 3),
    ("Punjab", "PB", "state", 3),
    ("Haryana", "HR", "state", 3),
    ("West Bengal", "WB", "state", 3),
    ("Odisha", "OD", "state", 3),
    ("Bihar", "BR", "state", 3),
    ("Jharkhand", "JH", "state", 3),
    ("Chhattisgarh", "CG", "state", 3),
    ("Assam", "AS", "state", 3),
    ("Goa", "GA", "state", 3),
    ("Himachal Pradesh", "HP", "state", 3),
    ("Uttarakhand", "UK", "state", 3),
    ("Jammu and Kashmir", "JK", "ut", 3),
    ("Ladakh", "LA", "ut", 3),
    ("Chandigarh", "CH", "ut", 3),
    ("Arunachal Pradesh", "AR", "state", 3),
    ("Manipur", "MN", "state", 3),
    ("Meghalaya", "ML", "state", 3),
    ("Mizoram", "MZ", "state", 3),
    ("Nagaland", "NL", "state", 3),
    ("Sikkim", "SK", "state", 3),
    ("Tripura", "TR", "state", 3),
    ("Andaman and Nicobar Islands", "AN", "ut", 3),
    ("Dadra and Nagar Haveli and Daman and Diu", "DN", "ut", 3),
    ("Lakshadweep", "LD", "ut", 3),
]

MARKETS_SEED = [
    # Priority 1 - Andhra Pradesh
    ("chittoor", "Chittoor", "AP", "Chittoor", 1, 13.2172, 79.1003),
    ("palamaner", "Palamaner", "AP", "Chittoor", 1, 13.2000, 78.7500),
    ("punganur", "Punganur", "AP", "Chittoor", 1, 13.3667, 78.5833),
    ("kuppam", "Kuppam", "AP", "Chittoor", 1, 12.7486, 78.3422),
    ("madanapalle", "Madanapalle", "AP", "Annamayya", 1, 13.5503, 78.5029),
    ("tirupati", "Tirupati", "AP", "Tirupati", 1, 13.6288, 79.4192),
    ("nagari", "Nagari", "AP", "Chittoor", 1, 13.3189, 79.5858),
    ("puttur", "Puttur", "AP", "Tirupati", 1, 13.4414, 79.5531),
    ("srikalahasti", "Srikalahasti", "AP", "Tirupati", 1, 13.7498, 79.6984),
    ("kadapa", "Kadapa", "AP", "YSR Kadapa", 1, 14.4673, 78.8242),
    ("nellore", "Nellore", "AP", "SPSR Nellore", 1, 14.4426, 79.9865),
    ("anantapur", "Anantapur", "AP", "Anantapur", 1, 14.6819, 77.6006),
    ("vijayawada", "Vijayawada", "AP", "NTR", 1, 16.5062, 80.6480),
    ("guntur", "Guntur", "AP", "Guntur", 1, 16.3067, 80.4365),
    # Priority 1 - Tamil Nadu
    ("vellore", "Vellore", "TN", "Vellore", 1, 12.9165, 79.1325),
    ("gudiyatham", "Gudiyatham", "TN", "Vellore", 1, 12.9444, 78.8732),
    ("ambur", "Ambur", "TN", "Tirupattur", 1, 12.7904, 78.7166),
    ("ranipet", "Ranipet", "TN", "Ranipet", 1, 12.9277, 79.3330),
    ("arcot", "Arcot", "TN", "Ranipet", 1, 12.9056, 79.3204),
    ("tirupattur", "Tirupattur", "TN", "Tirupattur", 1, 12.4950, 78.5678),
    ("krishnagiri", "Krishnagiri", "TN", "Krishnagiri", 1, 12.5186, 78.2137),
    ("hosur", "Hosur", "TN", "Krishnagiri", 1, 12.7409, 77.8253),
    ("namakkal", "Namakkal", "TN", "Namakkal", 1, 11.2189, 78.1674),
    ("palladam", "Palladam", "TN", "Tiruppur", 1, 10.9912, 77.2865),
    ("salem", "Salem", "TN", "Salem", 1, 11.6643, 78.1460),
    ("coimbatore", "Coimbatore", "TN", "Coimbatore", 1, 11.0168, 76.9558),
    ("erode", "Erode", "TN", "Erode", 1, 11.3410, 77.7172),
    ("chennai", "Chennai", "TN", "Chennai", 1, 13.0827, 80.2707),
    # Priority 2 - South India
    ("hyderabad", "Hyderabad", "TS", "Hyderabad", 2, 17.3850, 78.4867),
    ("warangal", "Warangal", "TS", "Warangal", 2, 17.9689, 79.5941),
    ("visakhapatnam", "Visakhapatnam", "AP", "Visakhapatnam", 2, 17.6868, 83.2185),
    ("bengaluru", "Bengaluru", "KA", "Bengaluru Urban", 2, 12.9716, 77.5946),
    ("mysuru", "Mysuru", "KA", "Mysuru", 2, 12.2958, 76.6394),
    ("hospet", "Hospet", "KA", "Vijayanagara", 2, 15.2689, 76.3909),
    ("kochi", "Kochi", "KL", "Ernakulam", 2, 9.9312, 76.2673),
    ("puducherry", "Puducherry", "PY", "Puducherry", 2, 11.9416, 79.8083),
    # Priority 3 - Key All-India hubs
    ("pune", "Pune", "MH", "Pune", 3, 18.5204, 73.8567),
    ("mumbai", "Mumbai", "MH", "Mumbai", 3, 19.0760, 72.8777),
    ("nashik", "Nashik", "MH", "Nashik", 3, 19.9975, 73.7898),
    ("barwala", "Barwala", "HR", "Panchkula", 3, 30.5567, 76.9422),
    ("delhi", "Delhi", "DL", "New Delhi", 3, 28.6139, 77.2090),
    ("kolkata", "Kolkata", "WB", "Kolkata", 3, 22.5726, 88.3639),
    ("ahmedabad", "Ahmedabad", "GJ", "Ahmedabad", 3, 23.0225, 72.5714),
    ("indore", "Indore", "MP", "Indore", 3, 22.7196, 75.8577),
]

CATEGORIES_AND_PRODUCTS = [
    ("broilers", "Broilers", "Live broiler paper, billing, farm lifting, wholesale & retail rates", "INR/kg", 1, [
        ("broiler-live", "Broiler Live Rate", "live", "INR/kg"),
        ("broiler-paper", "Broiler Paper Rate", "paper", "INR/kg"),
        ("broiler-billing", "Broiler Billing Rate", "billing", "INR/kg"),
        ("broiler-farm-lifting", "Farm Lifting / Loading Rate", "farm_lifting", "INR/kg"),
        ("broiler-wholesale", "Broiler Wholesale", "wholesale", "INR/kg"),
        ("broiler-retail", "Broiler Retail", "retail", "INR/kg"),
    ]),
    ("broiler-chicks", "Broiler Chicks", "Day-old chicks, company-wise and hatchery-wise prices", "INR/bird", 2, [
        ("doc-broiler", "Day-Old Chicks (DOC)", "doc", "INR/bird"),
        ("doc-company", "Company-Wise Chicks", "company", "INR/bird"),
        ("doc-hatchery", "Hatchery-Wise Chicks", "hatchery", "INR/bird"),
    ]),
    ("layers", "Layers", "Layer chicks, commercial layers and spent hens (cull birds)", "INR/kg", 3, [
        ("layer-chicks", "Layer Chicks", "doc", "INR/bird"),
        ("commercial-layers", "Commercial Layers", "bird", "INR/bird"),
        ("spent-hens", "Spent Hens (Cull Birds)", "cull", "INR/kg"),
    ]),
    ("parents", "Parents", "Parent chicks, breeder stock and spent parent birds", "INR/bird", 4, [
        ("parent-chicks", "Parent Chicks", "parent", "INR/bird"),
        ("breeder-stock", "Breeder Stock", "breeder", "INR/bird"),
        ("spent-parent-birds", "Spent Parent Birds", "cull", "INR/kg"),
    ]),
    ("eggs", "Eggs", "NECC, farm-gate, wholesale, retail and brown eggs", "INR/egg", 5, [
        ("egg-necc", "NECC Egg Rate", "necc", "INR/egg"),
        ("egg-farm-gate", "Farm-Gate Egg", "farm_gate", "INR/egg"),
        ("egg-wholesale", "Wholesale Egg", "wholesale", "INR/egg"),
        ("egg-retail", "Retail Egg", "retail", "INR/egg"),
        ("egg-brown", "Brown Egg", "brown", "INR/egg"),
    ]),
    ("hatching-eggs", "Hatching Eggs", "Broiler and layer hatching eggs", "INR/egg", 6, [
        ("hatching-broiler", "Broiler Hatching Eggs", "broiler_he", "INR/egg"),
        ("hatching-layer", "Layer Hatching Eggs", "layer_he", "INR/egg"),
    ]),
    ("country-chicken", "Country Chicken", "Desi chicks, live birds and dressed meat", "INR/kg", 7, [
        ("country-chicks", "Country Chicks", "doc", "INR/bird"),
        ("country-live", "Country Live Birds", "live", "INR/kg"),
        ("country-meat", "Country Chicken Meat", "meat", "INR/kg"),
    ]),
    ("feed", "Feed", "Pre-starter, starter, finisher, layer mash and breeder feed (50 kg bag)", "INR/bag", 8, [
        ("feed-pre-starter", "Broiler Pre-Starter (50kg)", "pre_starter", "INR/bag"),
        ("feed-starter", "Broiler Starter (50kg)", "starter", "INR/bag"),
        ("feed-finisher", "Broiler Finisher (50kg)", "finisher", "INR/bag"),
        ("feed-layer-mash", "Layer Mash (50kg)", "layer_mash", "INR/bag"),
        ("feed-breeder", "Breeder Feed (50kg)", "breeder_feed", "INR/bag"),
    ]),
    ("raw-materials", "Raw Materials", "Maize, soya DOC, rice bran, broken rice and poultry oil", "INR/quintal", 9, [
        ("raw-maize", "Maize", "commodity", "INR/quintal"),
        ("raw-soya-doc", "Soya DOC", "commodity", "INR/tonne"),
        ("raw-rice-bran", "Rice Bran (DORB)", "commodity", "INR/quintal"),
        ("raw-broken-rice", "Broken Rice", "commodity", "INR/quintal"),
        ("raw-oil", "Poultry Grade Oil", "commodity", "INR/kg"),
    ]),
    ("poultry-equipment", "Poultry Equipment", "Feeders, drinkers and brooders", "INR/unit", 10, [
        ("eq-feeder", "Hanging Feeder (10kg)", "equipment", "INR/unit"),
        ("eq-drinker", "Nipple / Bell Drinker", "equipment", "INR/unit"),
        ("eq-brooder", "Gas / Electric Brooder", "equipment", "INR/unit"),
    ]),
    ("poultry-waste", "Poultry Waste", "Poultry litter and manure", "INR/tonne", 11, [
        ("waste-litter", "Poultry Litter", "waste", "INR/tonne"),
        ("waste-manure", "Dry Poultry Manure", "waste", "INR/tonne"),
    ]),
    ("other-poultry", "Other Poultry", "Quail, ducks and turkey", "INR/kg", 12, [
        ("other-quail", "Japanese Quail", "live", "INR/bird"),
        ("other-duck", "Live Ducks", "live", "INR/kg"),
        ("other-turkey", "Live Turkey", "live", "INR/kg"),
    ]),
]

COMPANIES_SEED = [
    ("suguna-foods", "Suguna Foods", "integrator", ["chicks", "broilers", "feed"], "Coimbatore, TN"),
    ("venkys", "Venkateshwara Hatcheries (Venky's)", "integrator", ["chicks", "parent_stock", "feed"], "Pune, MH"),
    ("srinivasa-farms", "Srinivasa Farms", "integrator", ["chicks", "layers", "breeders"], "Hyderabad, TS"),
    ("sneha-farms", "Sneha Farms", "integrator", ["broilers", "chicks", "feed"], "Hyderabad, TS"),
    ("srinivasa-hatcheries", "Srinivasa Hatcheries", "hatchery", ["chicks", "breeder_stock"], "Vijayawada, AP"),
    ("skylark", "Skylark", "integrator", ["chicks", "feed", "broilers"], "Jind, HR"),
    ("ib-group", "IB Group", "integrator", ["chicks", "feed", "broilers"], "Rajnandgaon, CG"),
    ("godrej-agrovet", "Godrej Agrovet", "feed_mill", ["feed"], "Mumbai, MH"),
    ("local-hatcheries", "Local Hatcheries", "local_hatchery", ["chicks", "hatching_eggs"], "Chittoor & Vellore Region"),
]

DATA_SOURCES_SEED = [
    {
        "slug": "e2necc",
        "name": "NECC Official Egg Prices",
        "source_type": "official_html",
        "base_url": "https://www.e2necc.com/home/eggprice",
        "access_method": "Public HTTP GET (current month) + POST form (monthly historical archive)",
        "collection_interval_minutes": 15,
        "reliability_score": 0.98,
        "is_authorised": True,
        "is_active": True,
        "limitations": "NECC egg rates only (₹/100 eggs converted to INR/egg). Does not publish broiler, chick, or feed rates. robots.txt returned HTTP 500.",
    },
    {
        "slug": "eggandchickenrates",
        "name": "Egg & Chicken Rates (eggandchickenrates.in)",
        "source_type": "html_scraper",
        "base_url": "https://eggandchickenrates.in/",
        "access_method": "Public HTTP GET HTML tables (robots.txt allows User-agent: *)",
        "collection_interval_minutes": 15,
        "reliability_score": 0.85,
        "is_authorised": True,
        "is_active": True,
        "limitations": "Publishes live broiler (paper/reference), cull bird (spent hen), and NECC egg rates for ~35 markets. Does not separate billing vs paper, chicks, parents, or feed.",
    },
    {
        "slug": "poultrybazaar",
        "name": "Poultry Bazaar Daily Rate Sheet",
        "source_type": "html_scraper",
        "base_url": "https://www.poultrybazaar.net/daily-rate-sheet/",
        "access_method": "Dynamic JS / Login-protected table (requires authorised account)",
        "collection_interval_minutes": 30,
        "reliability_score": 0.90,
        "is_authorised": False,
        "is_active": False,
        "limitations": "Static HTML returns empty rate table headers; actual rows load dynamically behind login/subscription. Not scraped without authorised credentials.",
    },
    {
        "slug": "papaak",
        "name": "Papaak Poultry Rates",
        "source_type": "api",
        "base_url": "https://papaak.com/",
        "access_method": "Paid SMS / Membership portal (login required)",
        "collection_interval_minutes": 30,
        "reliability_score": 0.90,
        "is_authorised": False,
        "is_active": False,
        "limitations": "Both papaak.com and papaak.co.in require paid membership login. Not scraped without authorised credentials or feed agreement.",
    },
    {
        "slug": "enam_agmarknet",
        "name": "e-NAM / Agmarknet (Govt. of India)",
        "source_type": "api",
        "base_url": "https://enam.gov.in/dashboard/agmarknet",
        "access_method": "Dashboard export endpoint (requires commodity/state session parameters)",
        "collection_interval_minutes": 60,
        "reliability_score": 0.95,
        "is_authorised": False,
        "is_active": False,
        "limitations": "Covers raw feed ingredients (maize, soyabean) rather than live broilers/eggs. Requires authorised API key (data.gov.in) or verified e-NAM API spec.",
    },
    {
        "slug": "whatsapp_authorised",
        "name": "Authorised WhatsApp Business Webhook",
        "source_type": "whatsapp",
        "base_url": None,
        "access_method": "WhatsApp Business Cloud API webhook (authorised supplier opt-in)",
        "collection_interval_minutes": 15,
        "reliability_score": 0.88,
        "is_authorised": True,
        "is_active": True,
        "limitations": "Does not scrape personal chats or arbitrary groups; suppliers must send rates to the official business number.",
    },
    {
        "slug": "trader_network",
        "name": "Verified Trader Network",
        "source_type": "trader",
        "base_url": None,
        "access_method": "Authenticated app submission + admin verification",
        "collection_interval_minutes": 15,
        "reliability_score": 0.80,
        "is_authorised": True,
        "is_active": True,
        "limitations": "Requires human verification before promoting from 'reported' to 'verified'.",
    },
    {
        "slug": "admin_manual",
        "name": "Admin Emergency Update",
        "source_type": "admin",
        "base_url": None,
        "access_method": "Authenticated admin endpoint with full audit log",
        "collection_interval_minutes": 60,
        "reliability_score": 1.00,
        "is_authorised": True,
        "is_active": True,
        "limitations": "Emergency manual corrections only; logged permanently in audit_logs.",
    },
]


def seed_reference_catalog(db: Session) -> None:
    """Idempotently populate reference tables ONLY — zero fake market rates."""
    state_map = {s.code: s for s in db.query(State).all()}
    for name, code, rtype, prio in STATES_AND_UTS:
        if code not in state_map:
            s = State(name=name, code=code, region_type=rtype, priority=prio)
            db.add(s)
            db.flush()
            state_map[code] = s

    district_map = {(d.state_id, d.name): d for d in db.query(District).all()}
    existing_markets = {m.slug for m in db.query(Market).all()}
    for slug, name, scode, dname, prio, lat, lon in MARKETS_SEED:
        if slug in existing_markets:
            continue
        state = state_map[scode]
        dkey = (state.id, dname)
        if dkey not in district_map:
            d = District(state_id=state.id, name=dname)
            db.add(d)
            db.flush()
            district_map[dkey] = d
        db.add(Market(
            slug=slug,
            name=name,
            state_id=state.id,
            district_id=district_map[dkey].id,
            priority=prio,
            latitude=lat,
            longitude=lon,
            discovered_from="catalog_seed",
        ))

    existing_cats = {c.slug: c for c in db.query(Category).all()}
    existing_prods = {p.slug for p in db.query(Product).all()}
    for cslug, cname, cdesc, cunit, corder, products in CATEGORIES_AND_PRODUCTS:
        cat = existing_cats.get(cslug)
        if not cat:
            cat = Category(slug=cslug, name=cname, description=cdesc, default_unit=cunit, display_order=corder)
            db.add(cat)
            db.flush()
            existing_cats[cslug] = cat
        for pslug, pname, rtype, punit in products:
            if pslug not in existing_prods:
                db.add(Product(category_id=cat.id, slug=pslug, name=pname, rate_type=rtype, unit=punit))
                existing_prods.add(pslug)

    existing_comps = {c.slug for c in db.query(Company).all()}
    for slug, name, ctype, cats, hq in COMPANIES_SEED:
        if slug not in existing_comps:
            db.add(Company(
                slug=slug,
                name=name,
                company_type=ctype,
                covered_categories=cats,
                headquarters=hq,
                is_verified_partner=False,
                notes="Proposed company coverage — not a confirmed data partner.",
            ))

    existing_srcs = {s.slug for s in db.query(DataSource).all()}
    for sdata in DATA_SOURCES_SEED:
        if sdata["slug"] not in existing_srcs:
            db.add(DataSource(**sdata))

    db.commit()


# Backward-compat alias (never creates fake rates!)
def seed_database(db: Session, history_days: int = 0) -> None:
    seed_reference_catalog(db)
