process.env.ACCESS_TOKEN_SECRET = "test-secret";
const request = require("supertest");
const jwt = require("jsonwebtoken");

jest.mock("../models/contactModel", () => ({
    find: jest.fn(), countDocuments: jest.fn(), findById: jest.fn(), findByIdAndUpdate: jest.fn(),
    create: jest.fn(), deleteOne: jest.fn(),
}));
const Contact = require("../models/contactModel");
const app = require("../app");

const tokenFor = (id) => jwt.sign({ user: { id, email: `${id}@x.io`, username: id } }, "test-secret", { expiresIn: "5m" });
const auth = (id = "u1") => ({ Authorization: `Bearer ${tokenFor(id)}` });
const chain = (rows) => { const c = { sort: jest.fn(() => c), skip: jest.fn(() => c), limit: jest.fn(() => c), then: (r) => r(rows) }; return c; };

beforeEach(() => jest.resetAllMocks());

describe("authentication", () => {
    test("no Authorization header answers 401 instead of hanging", async () => {
        const res = await request(app).get("/api/contacts");
        expect(res.status).toBe(401);
        expect(res.body.title).toBe("Unauthorized");
    });
    test("garbage and expired tokens are 401", async () => {
        expect((await request(app).get("/api/contacts").set("Authorization", "Bearer nope")).status).toBe(401);
        const expired = jwt.sign({ user: { id: "u1" } }, "test-secret", { expiresIn: -10 });
        expect((await request(app).get("/api/contacts").set("Authorization", `Bearer ${expired}`)).status).toBe(401);
    });
    test("wrong scheme is rejected", async () => {
        expect((await request(app).get("/api/contacts").set("Authorization", `Basic ${tokenFor("u1")}`)).status).toBe(401);
    });
});

describe("GET /api/contacts", () => {
    test("applies search/sort/paging scoped to the caller and reports totals in headers", async () => {
        const rows = [{ name: "Ann" }];
        const c = chain(rows);
        Contact.find.mockReturnValue(c);
        Contact.countDocuments.mockResolvedValue(45);
        const res = await request(app).get("/api/contacts?q=ann&sort=-name&page=2&limit=20").set(auth("u1"));
        expect(res.status).toBe(200);
        expect(res.body).toEqual(rows);
        expect(Contact.find.mock.calls[0][0].user_id).toBe("u1");
        expect(c.sort).toHaveBeenCalledWith({ name: -1 });
        expect(c.skip).toHaveBeenCalledWith(20);
        expect(c.limit).toHaveBeenCalledWith(20);
        expect(res.headers["x-total-count"]).toBe("45");
        expect(res.headers["x-total-pages"]).toBe("3");
        expect(res.headers["x-page"]).toBe("2");
    });
});

describe("ownership", () => {
    test("reading someone else's contact is 403 (it used to be readable by any logged-in user)", async () => {
        Contact.findById.mockResolvedValue({ user_id: { toString: () => "owner" }, name: "Secret" });
        const res = await request(app).get("/api/contacts/abc").set(auth("intruder"));
        expect(res.status).toBe(403);
        expect(JSON.stringify(res.body)).not.toContain("Secret");
    });
    test("owner can read", async () => {
        Contact.findById.mockResolvedValue({ user_id: { toString: () => "u1" }, name: "Mine" });
        const res = await request(app).get("/api/contacts/abc").set(auth("u1"));
        expect(res.status).toBe(200);
        expect(res.body.name).toBe("Mine");
    });
    test("missing contact is 404", async () => {
        Contact.findById.mockResolvedValue(null);
        expect((await request(app).get("/api/contacts/zzz").set(auth())).status).toBe(404);
    });
});

describe("PUT /api/contacts/:id", () => {
    test("only name/email/phone can change: user_id in the body is ignored", async () => {
        Contact.findById.mockResolvedValue({ user_id: { toString: () => "u1" } });
        Contact.findByIdAndUpdate.mockResolvedValue({ name: "New" });
        const res = await request(app).put("/api/contacts/abc").set(auth("u1"))
            .send({ name: "New", user_id: "attacker", _id: "other" });
        expect(res.status).toBe(200);
        expect(Contact.findByIdAndUpdate.mock.calls[0][1]).toEqual({ name: "New" });
    });
});

describe("error handler", () => {
    test("one JSON response with a title; stack traces only outside production", async () => {
        Contact.findById.mockResolvedValue(null);
        let res = await request(app).get("/api/contacts/x").set(auth());
        expect(res.body).toMatchObject({ title: "Not Found", message: "contact not Found" });
        expect(res.body.stackTrace).toBeDefined();
        process.env.NODE_ENV = "production";
        res = await request(app).get("/api/contacts/x").set(auth());
        process.env.NODE_ENV = "test";
        expect(res.body.stackTrace).toBeUndefined();
    });
    test("unexpected errors are 500, not 200", async () => {
        Contact.findById.mockRejectedValue(new Error("db down"));
        const res = await request(app).get("/api/contacts/x").set(auth());
        expect(res.status).toBe(500);
        expect(res.body.title).toBe("Server Error");
    });
});

test("health endpoint", async () => {
    expect((await request(app).get("/health")).body).toEqual({ status: "ok" });
});
