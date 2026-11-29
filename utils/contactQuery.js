// Turns ?q=&sort=&page=&limit= into a Mongo filter/sort/skip/limit. Pure, so it is unit-tested without a database.
const SORTABLE = ["name", "email", "phone", "createdAt"];
const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const toPositiveInt = (value, fallback) => {
    const n = Number.parseInt(value, 10);
    return Number.isFinite(n) && n > 0 ? n : fallback;
};

function buildContactQuery(params = {}, userId) {
    const filter = { user_id: userId };

    const q = typeof params.q === "string" ? params.q.trim().slice(0, 100) : "";
    if (q) {
        // escape user input: otherwise ?q=.* or a catastrophic pattern becomes a regex injection
        const rx = new RegExp(escapeRegex(q), "i");
        filter.$or = [{ name: rx }, { email: rx }, { phone: rx }];
    }

    let sort = { createdAt: -1 };
    if (typeof params.sort === "string" && params.sort) {
        const desc = params.sort.startsWith("-");
        const field = desc ? params.sort.slice(1) : params.sort;
        if (SORTABLE.includes(field)) sort = { [field]: desc ? -1 : 1 };
    }

    const limit = Math.min(toPositiveInt(params.limit, DEFAULT_LIMIT), MAX_LIMIT);
    const page = toPositiveInt(params.page, 1);
    return { filter, sort, skip: (page - 1) * limit, limit, page };
}

module.exports = { buildContactQuery, escapeRegex, SORTABLE, DEFAULT_LIMIT, MAX_LIMIT };
