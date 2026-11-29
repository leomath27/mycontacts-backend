const { buildContactQuery, escapeRegex, DEFAULT_LIMIT, MAX_LIMIT } = require("../utils/contactQuery");

describe("buildContactQuery", () => {
    test("defaults: only the user's contacts, newest first, first page", () => {
        expect(buildContactQuery({}, "u1")).toEqual({
            filter: { user_id: "u1" }, sort: { createdAt: -1 }, skip: 0, limit: DEFAULT_LIMIT, page: 1,
        });
    });

    test("search covers name, email and phone, case-insensitively", () => {
        const { filter } = buildContactQuery({ q: "Ann" }, "u1");
        expect(filter.user_id).toBe("u1");
        expect(filter.$or).toHaveLength(3);
        expect(filter.$or[0].name.test("joANNa")).toBe(true);
    });

    test("regex metacharacters in the search are escaped, not executed", () => {
        const { filter } = buildContactQuery({ q: ".*" }, "u1");
        const rx = filter.$or[0].name;
        expect(rx.test("anything")).toBe(false);
        expect(rx.test("a.*b")).toBe(true);
        expect(escapeRegex("a+b(c)")).toBe("a\\+b\\(c\\)");
    });

    test("blank or over-long search input is handled", () => {
        expect(buildContactQuery({ q: "   " }, "u1").filter.$or).toBeUndefined();
        const long = buildContactQuery({ q: "x".repeat(500) }, "u1").filter.$or[0].name.source;
        expect(long.length).toBe(100);
    });

    test.each([["name", { name: 1 }], ["-name", { name: -1 }], ["-createdAt", { createdAt: -1 }]])(
        "sort %s", (sort, expected) => expect(buildContactQuery({ sort }, "u").sort).toEqual(expected));

    test("unknown sort fields fall back to the default (no arbitrary field access)", () => {
        expect(buildContactQuery({ sort: "password" }, "u").sort).toEqual({ createdAt: -1 });
        expect(buildContactQuery({ sort: "$where" }, "u").sort).toEqual({ createdAt: -1 });
    });

    test("paging maths and limits", () => {
        expect(buildContactQuery({ page: "3", limit: "10" }, "u")).toMatchObject({ skip: 20, limit: 10, page: 3 });
        expect(buildContactQuery({ limit: "100000" }, "u").limit).toBe(MAX_LIMIT);
        expect(buildContactQuery({ page: "-4", limit: "abc" }, "u")).toMatchObject({ page: 1, skip: 0, limit: DEFAULT_LIMIT });
    });
});
