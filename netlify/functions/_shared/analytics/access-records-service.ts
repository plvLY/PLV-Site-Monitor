import type { Pool } from "pg";

export type AccessRecordSortBy = "occurred_at";
export type SortOrder = "asc" | "desc";

export type AccessRecordDimension =
  | "page_path"
  | "browser"
  | "os"
  | "referrer_host"
  | "utm_source"
  | "utm_medium"
  | "utm_campaign"
  | "location";

export interface AccessRecordItem {
  event_id: string;
  page_path: string;
  page_title: string | null;
  referrer_host: string | null;
  utm_source: string | null;
  occurred_at: string;
  visitor_key: string;
  session_key: string;
  browser: string | null;
  os: string | null;
  device_type: string | null;
  country_code: string | null;
  region: string | null;
  city: string | null;
}

export interface AccessRecordResult {
  items: AccessRecordItem[];
  total: number;
}

interface AccessRecordRow {
  event_id: string;
  page_path: string;
  page_title: string | null;
  referrer_host: string | null;
  utm_source: string | null;
  occurred_at: string;
  visitor_id: string;
  session_id: string;
  browser: string | null;
  os: string | null;
  device_type: string | null;
  country_code: string | null;
  region: string | null;
  city: string | null;
}

interface TotalRow {
  total: string | number;
}

interface GetAccessRecordsOptions {
  database: Pick<Pool, "query">;
  siteId: string;
  start: Date;
  end: Date;
  dimension: AccessRecordDimension;
  dimensionKey: string;
  page: number;
  pageSize: number;
  sortBy?: AccessRecordSortBy;
  sortOrder?: SortOrder;
}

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

const DIMENSION_COLUMNS: Record<AccessRecordDimension, string> = {
  page_path: "page_path",
  browser: "browser",
  os: "os",
  referrer_host: "referrer_host",
  utm_source: "utm_source",
  utm_medium: "utm_medium",
  utm_campaign: "utm_campaign",
  // location 为组合字段，下方单独处理
  location: "location",
};

function validateDimension(dimension: string): AccessRecordDimension {
  if (!ALLOWED_DIMENSIONS.includes(dimension as AccessRecordDimension)) {
    throw new Error(
      `Invalid dimension: ${dimension}. Allowed: ${ALLOWED_DIMENSIONS.join(", ")}.`,
    );
  }
  return dimension as AccessRecordDimension;
}

function toNumber(value: string | number): number {
  return Number(value);
}

function buildLocationWhere(
  dimensionKey: string,
  paramIndex: number,
): { sql: string; params: unknown[] } {
  const parts = dimensionKey.split("|");
  if (parts.length !== 3) {
    throw new Error(
      "location dimension_key must be in format 'country_code|region|city'.",
    );
  }

  const [countryCode, region, city] = parts;
  const params: unknown[] = [];

  const conditions: string[] = [];
  if (countryCode.length > 0) {
    params.push(countryCode);
    conditions.push(`country_code = $${paramIndex + params.length - 1}`);
  }
  if (region.length > 0) {
    params.push(region);
    conditions.push(`region = $${paramIndex + params.length - 1}`);
  }
  if (city.length > 0) {
    params.push(city);
    conditions.push(`city = $${paramIndex + params.length - 1}`);
  }

  if (conditions.length === 0) {
    throw new Error(
      "location dimension_key must contain at least one non-empty part.",
    );
  }

  return {
    sql: conditions.join(" AND "),
    params,
  };
}

export async function getAccessRecords(
  options: GetAccessRecordsOptions,
): Promise<AccessRecordResult> {
  const {
    database,
    siteId,
    start,
    end,
    dimension,
    dimensionKey,
    page,
    pageSize,
    sortBy = "occurred_at",
    sortOrder = "desc",
  } = options;

  validateDimension(dimension);

  if (start.getTime() >= end.getTime()) {
    throw new Error("Access records start must be earlier than end.");
  }

  if (!Number.isInteger(page) || page < 1) {
    throw new Error("Page must be an integer greater than or equal to 1.");
  }

  if (
    !Number.isInteger(pageSize) ||
    pageSize < 1 ||
    pageSize > 100
  ) {
    throw new Error("Page size must be an integer between 1 and 100.");
  }

  if (sortOrder !== "asc" && sortOrder !== "desc") {
    throw new Error("Invalid sort order.");
  }

  const offset = (page - 1) * pageSize;
  const direction = sortOrder.toUpperCase();

  // 基础参数：siteId, start, end
  const baseParams: unknown[] = [siteId, start, end];
  let nextParam = 4;

  // 构造维度过滤条件
  let dimensionWhereSql = "";
  const dimensionParams: unknown[] = [];

  if (dimension === "location") {
    const { sql, params } = buildLocationWhere(dimensionKey, nextParam);
    dimensionWhereSql = sql;
    dimensionParams.push(...params);
    nextParam += params.length;
  } else {
    const column = DIMENSION_COLUMNS[dimension];
    dimensionParams.push(dimensionKey);
    dimensionWhereSql = `${column} = $${nextParam}`;
    nextParam += 1;
  }

  const allParams = [...baseParams, ...dimensionParams, pageSize, offset];

  // 统计查询只使用基础参数与维度参数，不包含分页参数
  const countParams = [...baseParams, ...dimensionParams];

  // 查询总数
  const countResult = await database.query<TotalRow>(
    `
      SELECT COUNT(*) AS total
      FROM page_events
      WHERE site_id = $1::uuid
        AND event_type = 'page_view'
        AND received_at >= $2::timestamptz
        AND received_at < $3::timestamptz
        AND ${dimensionWhereSql}
    `,
    countParams,
  );

  // 查询明细
  const result = await database.query<AccessRecordRow>(
    `
      SELECT
        event_id,
        page_path,
        page_title,
        referrer_host,
        utm_source,
        occurred_at,
        visitor_id,
        session_id,
        browser,
        os,
        device_type,
        country_code,
        region,
        city
      FROM page_events
      WHERE site_id = $1::uuid
        AND event_type = 'page_view'
        AND received_at >= $2::timestamptz
        AND received_at < $3::timestamptz
        AND ${dimensionWhereSql}
      ORDER BY occurred_at ${direction}, event_id ASC
      LIMIT $${allParams.length - 1}
      OFFSET $${allParams.length}
    `,
    allParams,
  );

  return {
    items: result.rows.map((row) => ({
      event_id: row.event_id,
      page_path: row.page_path,
      page_title: row.page_title,
      referrer_host: row.referrer_host,
      utm_source: row.utm_source,
      occurred_at: row.occurred_at,
      visitor_key: row.visitor_id,
      session_key: row.session_id,
      browser: row.browser,
      os: row.os,
      device_type: row.device_type,
      country_code: row.country_code,
      region: row.region,
      city: row.city,
    })),
    total: toNumber(countResult.rows[0]?.total ?? 0),
  };
}
