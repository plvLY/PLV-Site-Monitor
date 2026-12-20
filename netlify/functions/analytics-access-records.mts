import type { Pool } from "pg";

import { pool } from "../../db/client";
import { createAdminAuthorization } from "./_shared/admin-auth/guard";
import { parseDateRange } from "./_shared/analytics/date-range.js";
import { AnalyticsError } from "./_shared/analytics/errors.js";
import {
  errorResponse,
  successResponse,
  methodNotAllowedResponse,
} from "./_shared/analytics/response.js";
import {
  getAccessRecords,
  type AccessRecordDimension,
} from "./_shared/analytics/access-records-service.js";

export const config = {
  path: "/api/analytics/access-records",
};

interface SiteAuthorization {
  requireSiteAccess(siteId: string): Promise<void> | void;
}

interface HandlerDependencies {
  database: Pick<Pool, "query">;
  resolveAuthorization(
    request: Request,
  ): Promise<SiteAuthorization>;
}

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const ALLOWED_QUERY_PARAMS = new Set([
  "site_id",
  "range",
  "start",
  "end",
  "dimension",
  "dimension_key",
  "page",
  "page_size",
  "sort_by",
  "sort_order",
]);

const ALLOWED_DIMENSIONS: readonly AccessRecordDimension[] = [
  "page_path",
  "browser",
  "os",
  "referrer_host",
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "location",
];

const ALLOWED_SORT_ORDERS = new Set<"asc" | "desc">(["asc", "desc"]);

function getSingleQueryParam(
  params: URLSearchParams,
  name: string,
): string | undefined {
  const values = params.getAll(name);

  if (values.length > 1) {
    throw new AnalyticsError(
      "INVALID_QUERY",
      `Query parameter '${name}' must not be repeated.`,
    );
  }

  return values[0];
}

function parsePositiveInteger(
  value: string | undefined,
  defaultValue: number,
  name: string,
  maximum?: number,
): number {
  if (value === undefined) {
    return defaultValue;
  }

  if (!/^\d+$/.test(value)) {
    throw new AnalyticsError(
      "INVALID_QUERY",
      `Query parameter '${name}' must be a positive integer.`,
    );
  }

  const parsed = Number(value);

  if (
    !Number.isSafeInteger(parsed) ||
    parsed < 1 ||
    (maximum !== undefined && parsed > maximum)
  ) {
    throw new AnalyticsError(
      "INVALID_QUERY",
      maximum === undefined
        ? `Query parameter '${name}' must be a positive integer.`
        : `Query parameter '${name}' must be between 1 and ${maximum}.`,
    );
  }

  return parsed;
}

function parseSortOrder(value: string | undefined): "asc" | "desc" {
  const sortOrder = (value ?? "desc") as "asc" | "desc";

  if (!ALLOWED_SORT_ORDERS.has(sortOrder)) {
    throw new AnalyticsError(
      "INVALID_QUERY",
      "sort_order must be either asc or desc.",
    );
  }

  return sortOrder;
}

export function createAccessRecordsHandler(
  dependencies: HandlerDependencies,
) {
  const { database, resolveAuthorization } = dependencies;

  return async (request: Request): Promise<Response> => {
    try {
      if (request.method !== "GET") {
        return methodNotAllowedResponse();
      }

      const authorization = await resolveAuthorization(request);

      const url = new URL(request.url);
      const params = url.searchParams;

      for (const key of params.keys()) {
        if (!ALLOWED_QUERY_PARAMS.has(key)) {
          throw new AnalyticsError(
            "INVALID_QUERY",
            `Unknown query parameter '${key}'.`,
          );
        }
      }

      const siteId = getSingleQueryParam(params, "site_id");
      const range = getSingleQueryParam(params, "range") ?? "7d";
      const start = getSingleQueryParam(params, "start");
      const end = getSingleQueryParam(params, "end");
      const dimension = getSingleQueryParam(params, "dimension");
      const dimensionKey = getSingleQueryParam(params, "dimension_key");

      const page = parsePositiveInteger(
        getSingleQueryParam(params, "page"),
        1,
        "page",
      );

      const pageSize = parsePositiveInteger(
        getSingleQueryParam(params, "page_size"),
        20,
        "page_size",
        100,
      );

      const sortOrder = parseSortOrder(
        getSingleQueryParam(params, "sort_order"),
      );

      if (!siteId || !UUID_PATTERN.test(siteId)) {
        throw new AnalyticsError(
          "INVALID_QUERY",
          "A valid site_id is required.",
        );
      }

      if (
        !dimension ||
        !ALLOWED_DIMENSIONS.includes(dimension as AccessRecordDimension)
      ) {
        throw new AnalyticsError(
          "INVALID_QUERY",
          `dimension must be one of: ${ALLOWED_DIMENSIONS.join(", ")}.`,
        );
      }

      if (!dimensionKey || dimensionKey.trim().length === 0) {
        throw new AnalyticsError(
          "INVALID_QUERY",
          "dimension_key is required and must not be empty.",
        );
      }

      if (range === "custom") {
        if (!start || !end) {
          throw new AnalyticsError(
            "INVALID_DATE_RANGE",
            "Custom range requires both start and end.",
          );
        }
      } else if (start !== undefined || end !== undefined) {
        throw new AnalyticsError(
          "INVALID_QUERY",
          "start and end can only be used with range=custom.",
        );
      }

      // Authorization must happen before reading site or analytics data.
      await authorization.requireSiteAccess(siteId);

      const siteResult = await database.query<{
        id: string;
        timezone: string;
      }>(
        `
          SELECT id, timezone
          FROM sites
          WHERE id = $1::uuid
          LIMIT 1
        `,
        [siteId],
      );

      const site = siteResult.rows[0];

      if (!site) {
        throw new AnalyticsError(
          "SITE_NOT_FOUND",
          "The requested site was not found.",
        );
      }

      const dateRange = parseDateRange({
        range,
        start,
        end,
        timeZone: site.timezone,
      });

      const result = await getAccessRecords({
        database,
        siteId,
        start: dateRange.start,
        end: dateRange.end,
        dimension: dimension as AccessRecordDimension,
        dimensionKey: dimensionKey.trim(),
        page,
        pageSize,
        sortOrder,
      });

      const totalPages = Math.ceil(result.total / pageSize);

      return successResponse(
        {
          items: result.items,
          total: result.total,
          page,
          page_size: pageSize,
          total_pages: totalPages,
        },
        {
          site_id: siteId,
          range: dateRange.range,
          start: dateRange.startIso,
          end: dateRange.endIso,
          timezone: dateRange.timeZone,
          dimension,
          dimension_key: dimensionKey.trim(),
          sort_by: "occurred_at",
          sort_order: sortOrder,
        },
      );
    } catch (error) {
      if (error instanceof AnalyticsError) {
        return errorResponse(error);
      }

      console.error("[analytics-access-records] Unexpected error:", error);

      return errorResponse(
        new AnalyticsError(
          "INTERNAL_ERROR",
          "An internal error occurred.",
        ),
      );
    }
  };
}

export default createAccessRecordsHandler({
  database: pool,
  resolveAuthorization: createAdminAuthorization,
});
