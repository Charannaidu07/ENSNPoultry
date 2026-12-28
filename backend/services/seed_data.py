"""Seed database with realistic geographical hierarchy, 12 poultry categories,
9 proposed companies, authorised/demo sources, 60 days of clearly labelled
sample/illustrative historical rates, and one sample optional farm batch.
"""
from datetime import date, datetime, timedelta
import math
import random
from sqlalchemy.orm import Session

from models import (
    Batch,
    Category,
    Company,
    DailyRate,
    DataSource,
    District,
    Expense,
    Farm,
    FeedRecord,
    Market,
    MortalityRecord,
    Product,
    RateHistory,
    Sale,
    ScraperLog,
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
    # Priority 1 - Tamil Nadu
    ("vellore", "Vellore", "TN", "Vellore", 1, 12.9165, 79.1325),
    ("gudiyatham", "Gudiyatham", "TN", "Vellore", 1, 12.9444, 78.8732),
    ("ambur", "Ambur", "TN", "Tirupattur", 1, 12.7904, 78.7166),
    ("ranipet", "Ranipet", "TN", "Ranipet", 1, 12.9277, 79.3330),
    ("arcot", "Arcot", "TN", "Ranipet", 1, 12.9056, 79.3204),
    ("tirupattur", "Tirupattur", "TN", "Tirupattur", 1, 12.4950, 78.5678),
    ("krishnagiri", "Krishnagiri", "TN", "Krishnagiri", 1, 12.5186, 78.2137),
    ("hosur", "Hosur", "TN", "Krishnagiri", 1, 12.7409, 77.8253),
    ("palladam", "Palladam", "TN", "Tiruppur", 1, 10.9912, 77.2865),
    ("namakkal", "Namakkal", "TN", "Namakkal", 1, 11.2189, 78.1674),
    ("salem", "Salem", "TN", "Salem", 1, 11.6643, 78.1460),
    ("coimbatore", "Coimbatore", "TN", "Coimbatore", 1, 11.0168, 76.9558),
    # Priority 2 - South India
    ("hyderabad", "Hyderabad", "TS", "Hyderabad", 2, 17.3850, 78.4867),
    ("vijayawada", "Vijayawada", "AP", "NTR", 2, 16.5062, 80.6480),
    ("visakhapatnam", "Visakhapatnam", "AP", "Visakhapatnam", 2, 17.6868, 83.2185),
    ("chennai", "Chennai", "TN", "Chennai", 2, 13.0827, 80.2707),
    ("bengaluru", "Bengaluru", "KA", "Bengaluru Urban", 2, 12.9716, 77.5946),
    ("kochi", "Kochi", "KL", "Ernakulam", 2, 9.9312, 76.2673),
    ("puducherry", "Puducherry", "PY", "Puducherry", 2, 11.9416, 79.8083),
    # Priority 3 - Key All-India hubs
    ("pune", "Pune", "MH", "Pune", 3, 18.5204, 73.8567),
    ("mumbai", "Mumbai", "MH", "Mumbai", 3, 19.0760, 72.8777),
    ("barwala", "Barwala", "HR", "Panchkula", 3, 30.5567, 76.9422),
    ("delhi", "Delhi", "DL", "New Delhi", 3, 28.6139, 77.2090),
    ("kolkata", "Kolkata", "WB", "Kolkata", 3, 22.5726, 88.3639),
    ("ahmedabad", "Ahmedabad", "GJ", "Ahmedabad", 3, 23.0225, 72.5714),
    ("indore", "Indore", "MP", "Indore", 3, 22.7196, 75.8577),
]

CATEGORIES_AND_PRODUCTS = [
    ("broilers", "Broilers", "Live broiler paper, billing, farm lifting, wholesale & retail rates", "INR/kg", 1, [
        ("broiler-paper", "Broiler Paper Rate", "paper", "INR/kg", 118.0),
        ("broiler-billing", "Broiler Billing Rate", "billing", "INR/kg", 112.0),
        ("broiler-farm-lifting", "Farm Lifting Rate", "farm_lifting", "INR/kg", 110.0),
        ("broiler-wholesale", "Broiler Wholesale", "wholesale", "INR/kg", 124.0),
        ("broiler-retail", "Broiler Retail", "retail", "INR/kg", 180.0),
    ]),
    ("broiler-chicks", "Broiler Chicks", "Day-old chicks, company-wise and hatchery-wise prices", "INR/bird", 2, [
        ("doc-broiler", "Day-Old Chicks (DOC)", "doc", "INR/bird", 35.0),
        ("doc-company", "Company-Wise Chicks", "company", "INR/bird", 38.0),
        ("doc-hatchery", "Hatchery-Wise Chicks", "hatchery", "INR/bird", 33.0),
    ]),
    ("layers", "Layers", "Layer chicks, commercial layers and spent hens", "INR/bird", 3, [
        ("layer-chicks", "Layer Chicks", "doc", "INR/bird", 44.0),
        ("commercial-layers", "Commercial Layers", "bird", "INR/bird", 265.0),
        ("spent-hens", "Spent Hens (Cull Birds)", "cull", "INR/kg", 76.0),
    ]),
    ("parents", "Parents", "Parent chicks, breeder stock and spent parent birds", "INR/bird", 4, [
        ("parent-chicks", "Parent Chicks", "parent", "INR/bird", 145.0),
        ("breeder-stock", "Breeder Stock", "breeder", "INR/bird", 420.0),
        ("spent-parent-birds", "Spent Parent Birds", "cull", "INR/kg", 88.0),
    ]),
    ("eggs", "Eggs", "NECC, farm-gate, wholesale, retail and brown eggs", "INR/egg", 5, [
        ("egg-necc", "NECC Egg Rate", "necc", "INR/egg", 5.65),
        ("egg-farm-gate", "Farm-Gate Egg", "farm_gate", "INR/egg", 5.45),
        ("egg-wholesale", "Wholesale Egg", "wholesale", "INR/egg", 5.90),
        ("egg-retail", "Retail Egg", "retail", "INR/egg", 6.50),
        ("egg-brown", "Brown Egg", "brown", "INR/egg", 7.80),
    ]),
    ("hatching-eggs", "Hatching Eggs", "Broiler and layer hatching eggs", "INR/egg", 6, [
        ("hatching-broiler", "Broiler Hatching Eggs", "broiler_he", "INR/egg", 24.5),
        ("hatching-layer", "Layer Hatching Eggs", "layer_he", "INR/egg", 16.0),
    ]),
    ("country-chicken", "Country Chicken", "Desi chicks, live birds and dressed meat", "INR/kg", 7, [
        ("country-chicks", "Country Chicks", "doc", "INR/bird", 32.0),
        ("country-live", "Country Live Birds", "live", "INR/kg", 245.0),
        ("country-meat", "Country Chicken Meat", "meat", "INR/kg", 380.0),
    ]),
    ("feed", "Feed", "Pre-starter, starter, finisher, layer mash and breeder feed (50 kg bag)", "INR/bag", 8, [
        ("feed-pre-starter", "Broiler Pre-Starter (50kg)", "pre_starter", "INR/bag", 2180.0),
        ("feed-starter", "Broiler Starter (50kg)", "starter", "INR/bag", 2090.0),
        ("feed-finisher", "Broiler Finisher (50kg)", "finisher", "INR/bag", 1980.0),
        ("feed-layer-mash", "Layer Mash (50kg)", "layer_mash", "INR/bag", 1620.0),
        ("feed-breeder", "Breeder Feed (50kg)", "breeder_feed", "INR/bag", 1840.0),
    ]),
    ("raw-materials", "Raw Materials", "Maize, soya DOC, rice bran, broken rice and poultry oil", "INR/quintal", 9, [
        ("raw-maize", "Maize", "commodity", "INR/quintal", 2380.0),
        ("raw-soya-doc", "Soya DOC", "commodity", "INR/tonne", 38500.0),
        ("raw-rice-bran", "Rice Bran (DORB)", "commodity", "INR/quintal", 1540.0),
        ("raw-broken-rice", "Broken Rice", "commodity", "INR/quintal", 2620.0),
        ("raw-oil", "Poultry Grade Oil", "commodity", "INR/kg", 96.0),
    ]),
    ("poultry-equipment", "Poultry Equipment", "Feeders, drinkers and brooders", "INR/unit", 10, [
        ("eq-feeder", "Hanging Feeder (10kg)", "equipment", "INR/unit", 420.0),
        ("eq-drinker", "Nipple / Bell Drinker", "equipment", "INR/unit", 360.0),
        ("eq-brooder", "Gas / Electric Brooder", "equipment", "INR/unit", 2850.0),
    ]),
    ("poultry-waste", "Poultry Waste", "Poultry litter and manure", "INR/tonne", 11, [
        ("waste-litter", "Poultry Litter", "waste", "INR/tonne", 1800.0),
        ("waste-manure", "Dry Poultry Manure", "waste", "INR/tonne", 2600.0),
    ]),
    ("other-poultry", "Other Poultry", "Quail, ducks and turkey", "INR/kg", 12, [
        ("other-quail", "Japanese Quail", "live", "INR/bird", 45.0),
        ("other-duck", "Live Ducks", "live", "INR/kg", 195.0),
        ("other-turkey", "Live Turkey", "live", "INR/kg", 260.0),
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

MARKET_OFFSETS = {
    "chittoor": 0.0,
    "palamaner": -1.5,
    "punganur": -2.0,
    "kuppam": 1.0,
    "madanapalle": -1.0,
    "tirupati": 2.0,
    "nagari": 1.5,
    "puttur": 1.0,
    "srikalahasti": 1.5,
    "kadapa": -2.5,
    "nellore": 1.0,
    "anantapur": -3.0,
    "vellore": 2.5,
    "gudiyatham": 1.5,
    "ambur": 2.0,
    "ranipet": 2.5,
    "arcot": 2.0,
    "tirupattur": 1.0,
    "krishnagiri": 0.5,
    "hosur": 3.5,
    "palladam": -3.5,
    "namakkal": -4.0,
    "salem": -2.0,
    "coimbatore": 0.0,
    "hyderabad": 4.0,
    "bengaluru": 5.0,
    "chennai": 6.0,
    "vijayawada": 2.0,
    "visakhapatnam": 3.0,
    "kochi": 8.0,
    "puducherry": 3.0,
}


def seed_database(db: Session, history_days: int = 60) -> None:
    """Idempotently populate reference data and illustrative demonstration rates."""
    if db.query(State).count() > 0:
        return

    rng = random.Random(42)

    state_map = {}
    for name, code, rtype, prio in STATES_AND_UTS:
        s = State(name=name, code=code, region_type=rtype, priority=prio)
        db.add(s)
        db.flush()
        state_map[code] = s

    district_map = {}
    market_map = {}
    for slug, name, scode, dname, prio, lat, lon in MARKETS_SEED:
        state = state_map[scode]
        dkey = (state.id, dname)
        if dkey not in district_map:
            d = District(state_id=state.id, name=dname)
            db.add(d)
            db.flush()
            district_map[dkey] = d
        m = Market(
            slug=slug,
            name=name,
            state_id=state.id,
            district_id=district_map[dkey].id,
            priority=prio,
            latitude=lat,
            longitude=lon,
        )
        db.add(m)
        db.flush()
        market_map[slug] = m

    product_map = {}
    base_prices = {}
    for cslug, cname, cdesc, cunit, corder, products in CATEGORIES_AND_PRODUCTS:
        cat = Category(slug=cslug, name=cname, description=cdesc, default_unit=cunit, display_order=corder)
        db.add(cat)
        db.flush()
        for pslug, pname, rtype, punit, bprice in products:
            prod = Product(category_id=cat.id, slug=pslug, name=pname, rate_type=rtype, unit=punit)
            db.add(prod)
            db.flush()
            product_map[pslug] = prod
            base_prices[pslug] = bprice

    company_map = {}
    for slug, name, ctype, cats, hq in COMPANIES_SEED:
        comp = Company(
            slug=slug,
            name=name,
            company_type=ctype,
            covered_categories=cats,
            headquarters=hq,
            is_verified_partner=False,
            notes="Proposed company coverage — not a confirmed data partner.",
        )
        db.add(comp)
        db.flush()
        company_map[slug] = comp

    demo_source = DataSource(
        name="ENSN Demo / Illustrative Seed",
        source_type="demo",
        reliability_score=0.5,
        is_authorised=True,
        is_active=True,
        last_success_at=datetime.utcnow(),
        config={"label": "demo", "note": "Illustrative sample rates for demonstration and testing"},
    )
    wa_source = DataSource(
        name="Authorised WhatsApp Business Webhook",
        source_type="whatsapp",
        reliability_score=0.9,
        is_authorised=True,
        is_active=True,
        config={"requires_sender_whitelist": True},
    )
    necc_scraper = DataSource(
        name="NECC Egg Rate Collector",
        source_type="scraper",
        base_url="https://www.e2necc.com/",
        reliability_score=0.95,
        is_authorised=False,
        is_active=False,
        config={"note": "Enable only after verifying terms and authorised access"},
    )
    trader_source = DataSource(
        name="Verified Trader Network",
        source_type="trader",
        reliability_score=0.82,
        is_authorised=True,
        is_active=True,
    )
    admin_source = DataSource(
        name="Admin Emergency Update",
        source_type="admin",
        reliability_score=1.0,
        is_authorised=True,
        is_active=True,
    )
    db.add_all([demo_source, wa_source, necc_scraper, trader_source, admin_source])
    db.flush()

    today = date.today()
    # Core Priority-1 + key hub markets get full historical series for broilers, chicks, eggs, feed
    core_markets = [
        "chittoor", "vellore", "palamaner", "punganur", "madanapalle",
        "tirupati", "kadapa", "nellore", "namakkal", "palladam",
        "krishnagiri", "hosur", "hyderabad", "bengaluru", "chennai",
    ]
    history_products = ["broiler-paper", "broiler-billing", "broiler-farm-lifting", "doc-broiler", "egg-necc", "egg-farm-gate"]

    daily_rows = []
    hist_rows = []

    for mslug in core_markets:
        market = market_map[mslug]
        offset = MARKET_OFFSETS.get(mslug, 0.0)
        for pslug in history_products:
            prod = product_map[pslug]
            base = base_prices[pslug]
            prev_val = None
            for day_offset in range(history_days - 1, -1, -1):
                d = today - timedelta(days=day_offset)
                wave = math.sin((history_days - day_offset) / 7.0) * (base * 0.045)
                trend = ((history_days - day_offset) / history_days) * (base * 0.03)
                noise = rng.uniform(-base * 0.02, base * 0.02)
                if pslug.startswith("broiler"):
                    val = round(max(base * 0.72, base + offset + wave + trend + noise), 0)
                elif pslug.startswith("egg"):
                    val = round(max(3.5, base + (offset * 0.04) + (wave * 0.5) + (noise * 0.4)), 2)
                else:
                    val = round(max(base * 0.6, base + (offset * 0.4) + wave + noise), 0)

                # Pin Chittoor latest broiler & doc values to match the clean illustrative dashboard
                if mslug == "chittoor" and day_offset == 0:
                    if pslug == "broiler-paper":
                        val = 118.0
                    elif pslug == "broiler-billing":
                        val = 112.0
                    elif pslug == "doc-broiler":
                        val = 35.0
                if mslug == "chittoor" and day_offset == 1:
                    if pslug == "broiler-paper":
                        val = 115.0
                    elif pslug == "broiler-billing":
                        val = 108.0
                if mslug == "vellore" and day_offset == 0:
                    if pslug == "broiler-paper":
                        val = 120.0
                    elif pslug == "broiler-billing":
                        val = 115.0

                pub_dt = datetime.combine(d, datetime.min.time()) + timedelta(hours=7, minutes=15)
                dr = DailyRate(
                    market_id=market.id,
                    product_id=prod.id,
                    source_id=demo_source.id,
                    effective_date=d,
                    rate_value=val,
                    min_rate=round(val * 0.98, 2) if pslug == "broiler-billing" else None,
                    max_rate=round(val * 1.02, 2) if pslug == "broiler-billing" else None,
                    previous_rate=prev_val,
                    unit=prod.unit,
                    rate_type=prod.rate_type,
                    verification_status="sample",
                    source_label="demo (illustrative)",
                    published_at=pub_dt,
                    updated_at=pub_dt,
                )
                daily_rows.append(dr)
                hist_rows.append(RateHistory(
                    market_id=market.id,
                    product_id=prod.id,
                    effective_date=d,
                    rate_value=val,
                    previous_rate=prev_val,
                    revision_number=1,
                    change_reason="initial illustrative seed",
                    source_label="demo (illustrative)",
                    verification_status="sample",
                    recorded_at=pub_dt,
                ))
                prev_val = val

    # Ensure ALL 12 categories have today's illustrative rates in Chittoor & Vellore
    for mslug in ["chittoor", "vellore", "namakkal"]:
        market = market_map[mslug]
        offset = MARKET_OFFSETS.get(mslug, 0.0)
        for pslug, prod in product_map.items():
            if pslug in history_products:
                continue
            base = base_prices[pslug]
            adj = offset * (0.04 if prod.unit == "INR/egg" else (1.0 if prod.unit == "INR/kg" else 0.0))
            val = round(base + adj + rng.uniform(-base * 0.015, base * 0.015), 2 if prod.unit == "INR/egg" else 0)
            prev = round(val * rng.uniform(0.97, 1.02), 2 if prod.unit == "INR/egg" else 0)
            pub_dt = datetime.combine(today, datetime.min.time()) + timedelta(hours=7, minutes=30)
            daily_rows.append(DailyRate(
                market_id=market.id,
                product_id=prod.id,
                source_id=demo_source.id,
                effective_date=today,
                rate_value=val,
                previous_rate=prev,
                unit=prod.unit,
                rate_type=prod.rate_type,
                verification_status="sample",
                source_label="demo (illustrative)",
                published_at=pub_dt,
                updated_at=pub_dt,
            ))

    # Add company-wise chick & feed illustrative rows in Chittoor
    company_samples = [
        ("suguna-foods", "doc-company", 38.0, 36.5, 500, 1.0),
        ("venkys", "doc-company", 40.0, 39.0, 1000, 1.5),
        ("srinivasa-hatcheries", "doc-company", 36.0, 35.0, 500, 1.0),
        ("sneha-farms", "doc-company", 37.0, 36.0, 500, 1.0),
        ("skylark", "doc-company", 35.5, 34.0, 1000, 1.5),
        ("ib-group", "doc-company", 36.5, 35.5, 500, 1.25),
        ("local-hatcheries", "doc-hatchery", 33.0, 32.0, 200, 0.5),
        ("godrej-agrovet", "feed-starter", 2110.0, 2090.0, 20, 40.0),
        ("suguna-foods", "feed-starter", 2090.0, 2070.0, 20, 35.0),
        ("ib-group", "feed-finisher", 1970.0, 1960.0, 20, 35.0),
    ]
    chittoor = market_map["chittoor"]
    for cslug, pslug, val, prev, moq, delivery in company_samples:
        prod = product_map[pslug]
        comp = company_map[cslug]
        daily_rows.append(DailyRate(
            market_id=chittoor.id,
            product_id=prod.id,
            company_id=comp.id,
            source_id=demo_source.id,
            effective_date=today,
            rate_value=val,
            previous_rate=prev,
            unit=prod.unit,
            rate_type=prod.rate_type,
            min_order_qty=moq,
            delivery_charge=delivery,
            transaction_conditions="Illustrative sample — verify directly with supplier",
            verification_status="sample",
            source_label="demo (illustrative)",
            published_at=datetime.utcnow(),
            updated_at=datetime.utcnow(),
        ))

    # Remaining Priority-1 markets get today's paper & billing broiler rates
    for mslug, _name, _scode, _dname, prio, _lat, _lon in MARKETS_SEED:
        if prio == 1 and mslug not in core_markets:
            market = market_map[mslug]
            offset = MARKET_OFFSETS.get(mslug, 0.0)
            for pslug, base_v in [("broiler-paper", 118.0), ("broiler-billing", 112.0), ("doc-broiler", 35.0), ("egg-necc", 5.65)]:
                prod = product_map[pslug]
                val = round(base_v + (offset * (0.04 if pslug == "egg-necc" else 1.0)), 2 if pslug == "egg-necc" else 0)
                daily_rows.append(DailyRate(
                    market_id=market.id,
                    product_id=prod.id,
                    source_id=demo_source.id,
                    effective_date=today,
                    rate_value=val,
                    previous_rate=round(val - (0.05 if pslug == "egg-necc" else 2.0), 2),
                    unit=prod.unit,
                    rate_type=prod.rate_type,
                    verification_status="sample",
                    source_label="demo (illustrative)",
                    published_at=datetime.utcnow(),
                    updated_at=datetime.utcnow(),
                ))

    db.add_all(daily_rows)
    db.add_all(hist_rows)

    db.add(ScraperLog(
        source_id=demo_source.id,
        job_name="initial_seed_demo_data",
        status="success",
        records_fetched=len(daily_rows),
        records_saved=len(daily_rows),
        records_flagged=0,
        duration_ms=420,
        started_at=datetime.utcnow(),
        finished_at=datetime.utcnow(),
    ))

    # Optional sample farm so farm management works out of the box
    farm = Farm(
        name="ENSN Sample Broiler Farm",
        location="Chittoor, Andhra Pradesh",
        market_id=chittoor.id,
        farm_type="broiler",
        shed_count=2,
        capacity_birds=10000,
    )
    db.add(farm)
    db.flush()

    batch = Batch(
        farm_id=farm.id,
        batch_number="B-2026-01",
        shed_name="Shed 1",
        breed_or_company="Cobb 400 (Sample)",
        placement_date=today - timedelta(days=28),
        chicks_placed=5000,
        chick_cost_per_bird=35.0,
        status="active",
        notes="Sample demonstration batch",
    )
    db.add(batch)
    db.flush()

    db.add(MortalityRecord(batch_id=batch.id, record_date=today - timedelta(days=1), count=12, avg_weight_kg=1.65, cause="Heat stress (sample)"))
    db.add(MortalityRecord(batch_id=batch.id, record_date=today, count=6, avg_weight_kg=1.78, cause="Normal (sample)"))
    db.add(FeedRecord(batch_id=batch.id, record_date=today - timedelta(days=20), feed_type="pre_starter", action="purchased", bags=40, quantity_kg=2000, cost_total=87200, supplier="Sample Feed Mill"))
    db.add(FeedRecord(batch_id=batch.id, record_date=today - timedelta(days=1), feed_type="starter", action="consumed", bags=25, quantity_kg=1250, cost_total=52250, supplier="Sample Feed Mill"))
    db.add(Expense(farm_id=farm.id, batch_id=batch.id, expense_date=today - timedelta(days=10), category="medicine", description="Vaccination & electrolytes (sample)", amount=14500))
    db.add(Expense(farm_id=farm.id, batch_id=batch.id, expense_date=today - timedelta(days=5), category="electricity", description="EB bill - Shed 1", amount=8200))
    db.add(Sale(farm_id=farm.id, batch_id=batch.id, sale_date=today, product_name="Broiler Live Birds", buyer_name="Sample Trader", bird_count=500, total_weight_kg=950, rate_per_unit=112.0, unit="INR/kg", deductions=1200, total_amount=105200, payment_status="partial"))

    db.commit()
