// src/api.ts
import { OpenAPIRegistry, type RouteConfig } from "@asteasolutions/zod-to-openapi";
import type { Express, NextFunction, Request, RequestHandler, Response } from "express";
import { z, type ZodType } from "zod";

export const registry = new OpenAPIRegistry();

function toOpenApiPath(expressPath: string) {
    return expressPath.replace(/:([a-zA-Z0-9_]+)/g, "{$1}");
}

function buildValidationMiddleware(config: Omit<RouteConfig, "method" | "path">): RequestHandler {
    const { request } = config;

    return (req: Request, res: Response, next: NextFunction) => {
        if (!request) return next();

        const errors: Record<string, unknown> = {};

        if (request.params) {
            const result = (request.params as ZodType).safeParse(req.params);
            if (!result.success) errors.params = result.error.flatten().fieldErrors;
            else req.params = result.data as Record<string, string>;
        }

        if (request.query) {
            const result = (request.query as ZodType).safeParse(req.query);
            if (!result.success) errors.query = result.error.flatten().fieldErrors;
            else req.query = result.data as Record<string, string>;
        }

        if (request.body) {
            const bodySchema = request.body as { content?: Record<string, { schema: ZodType }> } | ZodType;

            // Handle both: z.object({}) directly, or { content: { "application/json": { schema: z.object({}) } } }
            let schema: ZodType | undefined;
            if (bodySchema instanceof z.ZodType) {
                schema = bodySchema;
            } else if ("content" in bodySchema) {
                schema = bodySchema.content?.["application/json"]?.schema;
            }

            if (schema) {
                const result = schema.safeParse(req.body);
                if (!result.success) errors.body = result.error.flatten().fieldErrors;
                else req.body = result.data;
            }
        }

        if (Object.keys(errors).length > 0) {
            res.status(422).json({ message: "Validation failed", errors });
            return;
        }

        next();
    };
}

export function createApi(app: Express) {
    function register(
        method: "get" | "post" | "put" | "delete" | "patch",
        path: string,
        config: Omit<RouteConfig, "method" | "path">,
        handler: RequestHandler,
    ) {
        registry.registerPath({ method, path: toOpenApiPath(path), ...config });
        app[method](path, buildValidationMiddleware(config), handler);
    }

    return {
        get: (path: string, config: Omit<RouteConfig, "method" | "path">, handler: RequestHandler) =>
            register("get", path, config, handler),
        post: (path: string, config: Omit<RouteConfig, "method" | "path">, handler: RequestHandler) =>
            register("post", path, config, handler),
        put: (path: string, config: Omit<RouteConfig, "method" | "path">, handler: RequestHandler) =>
            register("put", path, config, handler),
        delete: (path: string, config: Omit<RouteConfig, "method" | "path">, handler: RequestHandler) =>
            register("delete", path, config, handler),
        patch: (path: string, config: Omit<RouteConfig, "method" | "path">, handler: RequestHandler) =>
            register("patch", path, config, handler),
        raw: app,
    };
}