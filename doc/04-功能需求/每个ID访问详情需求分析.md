# 每个 ID 访问详情需求分析

## 1. 需求概述

### 1.1 背景
PLV Site Monitor 目前提供 Overview、Trends、Pages、Sources、Devices、Locations 六个统计页面。各维度页面仅展示聚合后的 PV/UV 排行榜（如每个浏览器、每个页面路径、每个城市的访问量），列表行不可点击，无法进一步查看该维度值（即“每个 ID”）背后的具体访问记录。运营人员无法从聚合指标下钻到单条访问明细，影响流量异常排查与访客行为分析。

### 1.2 目标
支持在 Pages / Sources / Devices / Locations 四个维度列表页点击任意一行（每个 ID），查看该 ID 在所选站点与时间范围内的访问明细列表，包括访问时间、页面、访客/会话、设备、地域、来源等字段，并支持分页。

### 1.3 范围
| 在内 | 不在内（本阶段） |
|---|---|
| 四个维度页面的行钻取入口 | 实时访客在线状态 |
| 新增访问明细查询 API | 访客画像 / 画像标签 |
| 新增明细查看页面或面板 | 明细数据导出（CSV） |
| 服务端权限与数据范围校验 | IP/UA 等敏感字段的长期留存变更 |
| 分页与排序 | 基于 session 的访问路径还原 |

## 2. 现状分析

- **现有 API**：`GET /api/analytics/pages \| devices \| sources \| locations` 仅返回聚合统计（item + pv/uv[+pv_share]），无明细接口。
- **前端交互**：Devices/Sources 仅展示名称 + PV/UV；Locations 展示国家/地区/城市 + PV/UV；Pages 展示路径 + PV/UV/占比；点击行无反应，无“查看详情”入口。
- **数据源**：`page_events` 原始事件表已记录 `visitor_id`/`session_id`/`page_path`/`referrer`/`device`/`location`/`occurred_at`，可直接用于明细查询；长期事实表 `analytics_event_facts` 设计上不保存 IP、UA、完整 URL，不适合作为明细展示主源。
- **安全模式**：所有分析接口需服务端校验管理员会话与站点访问权限（`createAdminAuthorization` + `requireSiteAccess`），不得仅依赖前端路由守卫。
- **留存约束**：`page_events.ipAddress` 注明“服务端获取，最长保留 30 天”，明细展示需受此时效性约束，超期字段返回 null/脱敏。
- **地区中文显示**：后端从 Netlify Geo 获取的 `country_code` / `region` / `city` 通常为英文或 ISO 代码，前端通过 `dashboard/src/utils/location-zh.ts` 提供常见地区的中文映射，未收录的值保持原样。

## 3. 功能需求

| ID | 需求描述 | 验收要点 |
|---|---|---|
| FR-1 | Pages / Sources / Devices / Locations 各列表项增加“查看详情”入口（行点击或操作列按钮），携带 `dimension` 与 `dimension_key`（即 ID）。 | 每行可进入对应 ID 的访问明细 |
| FR-2 | 明细列表展示该 ID 在选定站点与时间范围内的访问记录，每条包含：访问的具体时间（occurred_at，访客访问页面的时间点）、页面路径/标题、来源域名/UTM、访客 ID、会话 ID、浏览器/操作系统/设备类型、国家/地区/城市。 | 时间字段齐全、与所选 ID 一致 |
| FR-3 | 明细支持分页（默认 20 条/页，最大 100），返回 `total` / `total_pages`。 | 分页准确、上限遵守 |
| FR-4 | 明细沿用当前站点与所选时间范围（含自定义区间），跨站点数据隔离。 | 不泄露其他站点数据 |
| FR-5 | 明细接口必须在服务端校验管理员身份与站点访问权限。 | 未登录返回 UNAUTHORIZED，无权访问返回 403/404 |
| FR-6 | 参数合法性校验：`site_id` 必须为合法 UUID；`dimension` 必须在白名单内；`dimension_key` 不得为空；`page`/`page_size` 在允许范围内，否则返回 `INVALID_QUERY`。 | 非法参数返回结构化错误 |
| FR-7 | 接口返回格式与现有 API 保持一致：`{ success, data, meta }`；错误使用统一错误码（`INVALID_QUERY`、`SITE_NOT_FOUND`、`UNAUTHORIZED`、`INTERNAL_ERROR`）。 | 契约一致、前端可校验 |

## 4. 非功能需求

- **安全**：仅超级管理员可访问；服务端强制校验；IP/地理位置等敏感字段遵循 30 天保留策略，超期字段返回 null/脱敏。
- **性能**：明细查询基于 `page_events` 的 `(site_id, received_at)` 索引与对应维度列索引；分页上限 100 条避免全表扫描；大时间范围查询需评估响应时间。
- **兼容**：不修改现有聚合 API 契约；新增接口不影响已有页面。
- **可观测性**：后端异常记录结构化日志，前端统一错误提示与重试。

## 5. 接口设计

### 5.1 新增 API

**GET** `/api/analytics/access-records`

Query 参数：

| 参数 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `site_id` | string (UUID) | 是 | 站点 ID |
| `range` | string | 否 | 时间范围，默认 `7d`；`custom` 时需 `start`/`end` |
| `start`, `end` | string (ISO 8601) | 否 | 自定义区间，仅 `range=custom` 时有效 |
| `dimension` | string | 是 | 维度：`page_path` \| `browser` \| `os` \| `referrer_host` \| `utm_source` \| `utm_medium` \| `utm_campaign` \| `location` |
| `dimension_key` | string | 是 | 该维度下的 ID 值，如 `Chrome`、`/about`、referrer 域名，或 `US\|CA\|San Francisco` |
| `page` | int | 否 | 页码，默认 1，≥1 |
| `page_size` | int | 否 | 每页条数，默认 20，1–100 |
| `sort_by` | string | 否 | 排序字段，默认 `occurred_at` |
| `sort_order` | string | 否 | 排序方向，默认 `desc` |

响应体：

```json
{
  "success": true,
  "data": {
    "items": [
      {
        "event_id": "550e8400-e29b-41d4-a716-446655440000",
        "page_path": "/about",
        "page_title": "关于我们",
        "referrer_host": "example.com",
        "utm_source": null,
        "occurred_at": "2026-12-20T10:00:00+08:00",
        "visitor_key": "...",
        "session_key": "...",
        "browser": "Chrome",
        "os": "Windows",
        "device_type": "desktop",
        "country_code": "CN",
        "region": "北京",
        "city": "北京"
      }
    ],
    "total": 156,
    "page": 1,
    "page_size": 20,
    "total_pages": 8
  },
  "meta": {
    "site_id": "...",
    "range": "7d",
    "start": "...",
    "end": "...",
    "timezone": "Asia/Shanghai",
    "dimension": "browser",
    "dimension_key": "Chrome",
    "sort_by": "occurred_at",
    "sort_order": "desc"
  }
}
```

时间字段说明：
- `occurred_at`：访客访问页面的具体时间（客户端事件时间）。

### 5.2 数据查询设计

- 主表：`page_events`（原始事件，含完整访问上下文）。
- 查询条件：`site_id = $1` 且 `received_at` 在所选时间范围内，且目标维度列等于 `dimension_key`。
- `location` 维度按 `country_code` / `region` / `city` 组合匹配。
- 总数单独 `COUNT(*)`，明细按 `occurred_at DESC` 做 `LIMIT/OFFSET` 分页。
- 错误码复用现有 `AnalyticsError` 体系。

## 6. 前端设计

- **入口**：四个维度列表页（Pages/Sources/Devices/Locations）的每行增加“查看详情”操作，携带 `dimension`、`dimension_key` 与展示标题，跳转至新增路由 `/access-details`。
- **呈现方式**：新增 `AccessDetailsView` 页面，路由注册于 `dashboard/src/router/index.ts`，通过 Query 参数接收 `site_id`、`range`、`start`、`end`、`dimension`、`dimension_key`。
- **面板标题**：如“Chrome 访问明细”，顶部展示站点与时间范围，列表展示记录，底部分页。
- **空态**：该 ID 在所选范围内无访问记录，提示“无访问明细”。
- **错误与重试**：统一错误提示 + 重新加载按钮；会话过期自动跳转登录。
- **类型校验**：前端复用现有 `isValid*` 风格对响应做结构校验，再渲染。
- **地区中文**：前端通过 `location-zh.ts` 工具对 `country_code` / `region` / `city` 做中文映射显示，未收录的值保持原样。

## 7. 验收标准

1. Pages / Sources / Devices / Locations 列表页每行均可进入该 ID 的访问明细。
2. 明细仅返回当前站点、当前时间范围内属于该 ID 的记录；跨站点/越权访问返回 403/404。
3. 非法 `dimension` / `dimension_key` 为空 / 非法 `site_id` 返回 `INVALID_QUERY`。
4. 分页准确：`total` 与 `total_pages` 匹配，`page_size` 遵循 1–100 上限。
5. 接口返回 `{ success, data, meta }` 结构，前端数据校验通过。
6. 未登录/会话过期访问明细接口返回 `UNAUTHORIZED` 并跳转登录。
7. 后端类型检查通过（`typecheck:backend`），前端 `tsc` 通过；新增 service 与 handler 有单元测试覆盖。

## 8. 风险与依赖

- `page_events` 明细数据量大，需依赖现有索引，大时间范围下查询可能较慢；建议先限制最大时间范围，或为常用维度列添加索引。
- IP/UA 等字段 30 天保留，明细展示需说明数据时效性。
- 如后续需要访客级/会话级聚合明细（而非事件级），可基于 `analytics_session_facts` 扩展。

## 9. 后续建议（非本阶段）

- 明细数据导出（CSV）。
- 访客访问路径（Session 路径）还原。
- 异常/错误访问标记与筛选。
