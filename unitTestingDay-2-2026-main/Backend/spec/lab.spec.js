
const request = require("supertest");
const app = require("..");
const { clearDatabase, closeDatabase } = require("../db.connection");

const req = request(app);

describe("lab testing:", () => {
    let token1;
    let token2;
    let todo1;
    let user2;

    beforeAll(async () => {
        const firstUser = {
            name: "lab user",
            email: "lab.user@example.com",
            password: "abc123",
        };

        const secondUser = {
            name: "lab user 2",
            email: "lab.user2@example.com",
            password: "abc123",
        };

        await req.post("/user/signup").send(firstUser);
        const loginRes1 = await req.post("/user/login").send({
            email: firstUser.email,
            password: firstUser.password,
        });
        token1 = loginRes1.body.token;

        const todoRes = await req
            .post("/todo")
            .send({ title: "lab todo" })
            .set({ authorization: token1 });
        todo1 = todoRes.body.data;

        const resUser2 = await req.post("/user/signup").send(secondUser);
        user2 = resUser2.body.data;
        const loginRes2 = await req.post("/user/login").send({
            email: secondUser.email,
            password: secondUser.password,
        });
        token2 = loginRes2.body.token;
    });

    describe("users routes:", () => {
        it("req to get(/search) ,expect to get the correct user with his name", async () => {
            const res = await req.get("/user/search").query({ name: "lab user" });
            expect(res.status).toBe(200);
            expect(res.body.data).toBeDefined();
            expect(res.body.data.name).toBe("lab user");
        });

        it("req to get(/search) with invalid name ,expect res status and res message to be as expected", async () => {
            const res = await req.get("/user/search").query({ name: "unknown user" });
            expect(res.status).toBe(200);
            expect(res.body.message).toBe("There is no user with name: unknown user");
        });

        it("req to delete(/) ,expect res status to be 200 and a message sent in res", async () => {
            const res = await req.delete("/user");
            expect(res.status).toBe(200);
            expect(res.body.message).toBe("users have been deleted successfully");
        });
    });

    describe("todos routes:", () => {
        it("req to patch(/) with id only ,expect res status and res message to be as expected", async () => {
            const res = await req.patch(`/todo/${todo1._id}`).set({ authorization: token1 });
            expect(res.status).toBe(400);
            expect(res.body.message).toBe("must provide title and id to edit todo");
        });

        it("req to patch(/) with id and title ,expect res status and res to be as expected", async () => {
            const res = await req
                .patch(`/todo/${todo1._id}`)
                .set({ authorization: token1 })
                .send({ title: "updated lab todo" });
            expect(res.status).toBe(200);
            expect(res.body.data).toBeDefined();
            expect(res.body.data.title).toBe("updated lab todo");
        });

        it("req to get( /user) ,expect to get all user's todos", async () => {
            const res = await req.get("/todo/user").set({ authorization: token1 });
            expect(res.status).toBe(200);
            expect(Array.isArray(res.body.data)).toBe(true);
            expect(res.body.data.length).toBeGreaterThanOrEqual(1);
            expect(res.body.data[0]._id).toBe(todo1._id);
        });

        it("req to get( /user) ,expect to not get any todos for user hasn't any todo", async () => {
            const res = await req.get("/todo/user").set({ authorization: token2 });
            expect(res.status).toBe(200);
            expect(res.body.message).toContain("Couldn't find any todos for");
            expect(res.body.message).toContain(user2._id);
        });
    });

    afterAll(async () => {
        await clearDatabase();
        await closeDatabase();
    });
});