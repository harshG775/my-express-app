// src/index.ts
import express from "express";
import { z } from "zod";
import { extendZodWithOpenApi, OpenApiGeneratorV3 } from "@asteasolutions/zod-to-openapi";
import { apiReference } from "@scalar/express-api-reference";
import { registry } from "./api.js";

extendZodWithOpenApi(z);

const app = express();

// query schema
const zParams = z.object({
    id: z.string().min(1, "User ID is required").openapi({
        example: "usr_12345",
        description: "The unique identifier for the user",
    }),
});

const zBody = z.object({
    name: z.string().min(2, "Name must be at least 2 characters long").openapi({
        example: "Jane Doe",
        description: "Full name of the user",
    }),
});

const ZQuery = z.object({
    q: z.string().optional().openapi({
        example: "typescript",
        description: "Search keyword for filtering results",
    }),
});

// response schema
const ZResp = z.object({
    message: z.string().openapi({
        example: "Operation successful",
        description: "A human-readable status message",
    }),
});

type params = z.infer<typeof zParams>;
type body = z.infer<typeof zBody>;
type query = z.infer<typeof ZQuery>;
type resp = z.infer<typeof ZResp>;

app.post<"/test", params, resp, body, query, Record<string, any>>("/test", (req, res) => {
    //

    if (req.params) {
        //
    }
    if (req.body) {
        //
    }
    if (req.query) {
        //
    }
    //
    console.log(req.params.id); //typed
    console.log(req.body.name); //typed
    console.log(req.query.q); //typed

    res.json({
        message: "Successfully processed wrapper test",
    });
});

const validator = () => {};
app.post("/test", validator, () => {});

app.get("/openapi.json", (req, res) => {
    const generator = new OpenApiGeneratorV3(registry.definitions);
    const openApiDoc = generator.generateDocument({
        openapi: "3.0.0",
        info: {
            version: "1.0.0",
            title: "My Hono-style Express API",
        },
    });
    res.json(openApiDoc);
});

// Attach Scalar
app.use(
    "/reference",
    apiReference({
        url: "/openapi.json",
        theme: "kepler",
        defaultHttpClient: { targetKey: "js", clientKey: "axios" },
    }),
);

const host = "localhost";
const port = 5000;
app.listen(port, () => {
    console.log(`Server is running on http://${host}:${port}`);
    console.log(`Scalar docs available at http://${host}:${port}/reference`);
});
