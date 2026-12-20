<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import PageContainer from '../components/common/PageContainer.vue'
import { ApiClientError } from '../services/api/client'
import { getAccessRecords } from '../services/api/access-records-api'
import { useAppStore } from '../stores/app'
import {
  formatCountry,
  formatRegion,
  formatCity,
} from '../utils/location-zh'
import type {
  AccessRecordItem,
  AccessRecordsResponse,
} from '../types/analytics'

const store = useAppStore()
const route = useRoute()
const router = useRouter()

const currentPage = ref(1)
const pageSize = ref(10)

const loading = ref(false)
const errorMessage = ref('')

const recordsData = ref<AccessRecordItem[]>([])
const recordsMeta = ref<AccessRecordsResponse | null>(null)

function toQueryString(value: unknown): string {
  return typeof value === 'string' ? value : ''
}

const queryParams = computed(() => {
  const siteId = toQueryString(route.query.site_id) || store.siteId
  const range = toQueryString(route.query.range) || undefined
  const start = toQueryString(route.query.start) || undefined
  const end = toQueryString(route.query.end) || undefined
  const dimension = toQueryString(route.query.dimension) || undefined

  let dimensionKey = toQueryString(route.query.dimension_key) || undefined

  // 地域维度通过独立参数传递，避免 URL 中直接出现 | 被网关或代理处理
  if (!dimensionKey && dimension === 'location') {
    const country = toQueryString(route.query.country)
    const region = toQueryString(route.query.region)
    const city = toQueryString(route.query.city)
    const parts = [country, region, city]

    if (parts.some((part) => part.length > 0)) {
      dimensionKey = parts.join('|')
    }
  }

  return {
    site_id: siteId,
    range,
    start,
    end,
    dimension,
    dimension_key: dimensionKey,
  }
})

const dimensionValueText = computed(() => {
  const { dimension, dimension_key: dimensionKey } = queryParams.value

  if (!dimensionKey) {
    return ''
  }

  if (dimension !== 'location') {
    return dimensionKey
  }

  const [country, region, city] = dimensionKey.split('|')
  const parts: string[] = []

  if (country) parts.push(formatCountry(country))
  if (region) parts.push(formatRegion(region))
  if (city) parts.push(formatCity(city, region))

  return parts.length > 0 ? parts.join(' / ') : dimensionKey
})

const dimensionLabel = computed(() => {
  const labels: Record<string, string> = {
    page_path: '页面路径',
    browser: '浏览器',
    os: '操作系统',
    referrer_host: '来源域名',
    utm_source: 'UTM 来源',
    utm_medium: 'UTM 中介',
    utm_campaign: 'UTM 活动',
    location: '地域',
  }
  return labels[queryParams.value.dimension ?? ''] ?? '维度'
})

function getRequestErrorMessage(error: unknown): string {
  if (error instanceof ApiClientError) {
    switch (error.kind) {
      case 'TIMEOUT':
        return '请求超时，请检查网络后重试。'
      case 'NETWORK_ERROR':
        return '网络连接失败，请检查网络后重试。'
      case 'INVALID_RESPONSE':
        return '服务器返回的数据格式异常，请稍后重试。'
      case 'ABORTED':
        return '请求已取消。'
    }
  }

  if (error instanceof Error) {
    return error.message || '获取访问详情失败，请稍后重试。'
  }

  return '获取访问详情失败，请稍后重试。'
}

function isValidAccessRecordsResponse(
  data: unknown,
): data is AccessRecordsResponse {
  if (
    typeof data !== 'object' ||
    data === null ||
    Array.isArray(data)
  ) {
    return false
  }

  const result = data as Record<string, unknown>

  if (!Array.isArray(result.items)) {
    return false
  }

  return result.items.every((item: unknown) => {
    if (
      typeof item !== 'object' ||
      item === null ||
      Array.isArray(item)
    ) {
      return false
    }

    const record = item as Record<string, unknown>

    return (
      typeof record.event_id === 'string' &&
      record.event_id.trim().length > 0 &&
      typeof record.page_path === 'string' &&
      record.page_path.trim().length > 0 &&
      (record.page_title === null || typeof record.page_title === 'string') &&
      (record.referrer_host === null ||
        typeof record.referrer_host === 'string') &&
      (record.utm_source === null ||
        typeof record.utm_source === 'string') &&
      typeof record.occurred_at === 'string' &&
      typeof record.visitor_key === 'string' &&
      record.visitor_key.trim().length > 0 &&
      typeof record.session_key === 'string' &&
      record.session_key.trim().length > 0 &&
      (record.browser === null || typeof record.browser === 'string') &&
      (record.os === null || typeof record.os === 'string') &&
      (record.device_type === null ||
        typeof record.device_type === 'string') &&
      (record.country_code === null ||
        typeof record.country_code === 'string') &&
      (record.region === null || typeof record.region === 'string') &&
      (record.city === null || typeof record.city === 'string')
    )
  })
}

async function loadAccessRecords() {
  const { site_id, dimension, dimension_key } = queryParams.value

  if (!site_id) {
    errorMessage.value = '缺少站点 ID，无法加载访问详情。'
    return
  }

  if (!dimension || !dimension_key) {
    errorMessage.value = '缺少维度参数，无法加载访问详情。'
    return
  }

  loading.value = true
  errorMessage.value = ''

  try {
    const response = await getAccessRecords({
      site_id,
      range: queryParams.value.range,
      start: queryParams.value.start,
      end: queryParams.value.end,
      dimension,
      dimension_key,
      page: currentPage.value,
      page_size: pageSize.value,
    })

    if (!isValidAccessRecordsResponse(response.data)) {
      throw new Error('访问详情接口返回的数据格式异常，请检查 API 响应。')
    }

    recordsData.value = response.data.items
    recordsMeta.value = response.data
  } catch (error) {
    errorMessage.value = getRequestErrorMessage(error)
  } finally {
    loading.value = false
  }
}

const accessRecords = computed(() => recordsData.value)

const accessMeta = computed(() => recordsMeta.value)

const hasData = computed(() => accessRecords.value.length > 0)

function formatDateTime(isoString: string): string {
  return new Date(isoString).toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
}

function changePage(page: number) {
  const totalPages = accessMeta.value?.total_pages ?? 0

  if (
    loading.value ||
    !Number.isInteger(page) ||
    page < 1 ||
    page > totalPages ||
    page === currentPage.value
  ) {
    return
  }

  currentPage.value = page
  void loadAccessRecords()
}

function goBack() {
  // 优先返回上一页（如来源列表），直接进入本页时才回到总览
  if (typeof window !== 'undefined' && window.history.state?.back) {
    router.back()
    return
  }

  router.push('/overview')
}

// 初始加载
watch(
  () => [queryParams.value.dimension, queryParams.value.dimension_key],
  () => {
    currentPage.value = 1
    void loadAccessRecords()
  },
  { immediate: true },
)

void loadAccessRecords()
</script>

<template>
  <PageContainer
    title="访问详情"
    description="查看选定维度下的访问明细记录。"
  >
    <div class="access-detail-header">
      <button
        type="button"
        class="back-button"
        @click="goBack"
      >
        ← 返回
      </button>

      <div class="access-detail-title">
        <span class="access-detail-dimension">
          {{ dimensionLabel }}：
          <strong>{{ dimensionValueText }}</strong>
        </span>
      </div>
    </div>

    <div v-if="loading" class="access-state">
      <p>正在加载访问明细...</p>
    </div>

    <div v-else-if="errorMessage" class="access-state access-error">
      <p>{{ errorMessage }}</p>
      <button type="button" @click="loadAccessRecords">重新加载</button>
    </div>

    <div v-else-if="!hasData" class="access-state access-empty">
      <p>所选时间范围内暂无访问明细记录</p>
      <span>
        当该维度产生访问记录后，这里将展示每条访问的详细信息。
      </span>
    </div>

    <div v-else class="access-result">
      <div class="access-data-summary">
        <div>
          <span>记录总数</span>
          <strong>{{ (accessMeta?.total ?? 0).toLocaleString() }}</strong>
        </div>
        <div>
          <span>当前页</span>
          <strong>
            {{ accessMeta?.page ?? 1 }} / {{ accessMeta?.total_pages ?? 0 }}
          </strong>
        </div>
        <div>
          <span>每页条数</span>
          <strong>{{ accessMeta?.page_size ?? pageSize }}</strong>
        </div>
      </div>

      <div class="access-table-scroll">
        <table class="access-table">
        <thead>
          <tr>
            <th>访问时间</th>
            <th>页面路径</th>
            <th>页面标题</th>
            <th>来源域名</th>
            <th>浏览器 / 设备</th>
            <th>操作系统</th>
            <th>地域</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="item in accessRecords" :key="item.event_id">
            <td class="datetime-cell">
              {{ formatDateTime(item.occurred_at) }}
            </td>
            <td class="path-cell">{{ item.page_path }}</td>
            <td class="title-cell">
              {{ item.page_title ?? '—' }}
            </td>
            <td class="referrer-cell">
              {{ item.referrer_host ?? '直接访问' }}
            </td>
            <td class="device-cell">
              {{
                item.browser ?? '未知'
              }}
              {{
                item.device_type
                  ? `（${item.device_type}）`
                  : ''
              }}
            </td>
            <td class="os-cell">{{ item.os ?? '未知' }}</td>
            <td class="location-cell">
              {{
                formatCountry(item.country_code)
              }}
              {{
                item.region
                  ? ` / ${formatRegion(item.region)}`
                  : ''
              }}
              {{
                item.city ? ` / ${formatCity(item.city, item.region)}` : ''
              }}
            </td>
          </tr>
        </tbody>
      </table>
      </div>

      <div class="access-pagination">
        <span class="pagination-info">
          共 {{ accessMeta?.total ?? 0 }} 条记录
        </span>

        <div class="pagination-controls">
          <button
            type="button"
            :disabled="loading || currentPage <= 1"
            @click="changePage(currentPage - 1)"
          >
            上一页
          </button>

          <span class="pagination-current">
            {{ currentPage }} / {{ accessMeta?.total_pages ?? 0 }}
          </span>

          <button
            type="button"
            :disabled="
              loading ||
              currentPage >= (accessMeta?.total_pages ?? 0)
            "
            @click="changePage(currentPage + 1)"
          >
            下一页
          </button>
        </div>
      </div>
    </div>
  </PageContainer>
</template>

<style scoped>
.access-detail-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
  padding: 0 4px;
}

.back-button {
  padding: 6px 12px;
  color: #64748b;
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 6px;
  font-size: 13px;
  cursor: pointer;
}

.back-button:hover {
  color: #0f9488;
  border-color: #14b8a6;
}

.access-detail-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  color: #334155;
}

.access-detail-dimension {
  color: #64748b;
}

.access-detail-dimension strong {
  color: #0f9488;
  font-weight: 600;
}

.access-state {
  min-height: 200px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 32px;
  color: #89939e;
  background: #fff;
  border: 1px solid #e9eef2;
  border-radius: 12px;
  font-size: 13px;
  text-align: center;
}

.access-state p {
  margin: 0;
}

.access-state span {
  color: #94a3b8;
  font-size: 12px;
}

.access-error {
  color: #dc5252;
}

.access-error button {
  padding: 7px 14px;
  color: #0f766e;
  background: #eaf8f6;
  border: 0;
  border-radius: 6px;
  font-size: 12px;
  cursor: pointer;
}

.access-error button:hover {
  background: #d9f6f2;
}

.access-result {
  padding: 20px;
  background: #fff;
  border: 1px solid #e9eef2;
  border-radius: 12px;
}

.access-data-summary {
  display: flex;
  flex-wrap: wrap;
  gap: 32px;
  margin-bottom: 20px;
}

.access-data-summary > div {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.access-data-summary span {
  color: #94a3b8;
  font-size: 12px;
}

.access-data-summary strong {
  color: #334155;
  font-size: 19px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

.access-table-scroll {
  width: 100%;
  overflow-x: auto;
  overscroll-behavior-x: contain;
}

.access-table {
  width: 100%;
  min-width: 900px;
  border-collapse: collapse;
  text-align: left;
  font-size: 13px;
}

.access-table thead {
  background: #f8fafc;
}

.access-table th {
  height: 46px;
  padding: 0 12px;
  color: #64748b;
  border-bottom: 1px solid #edf1f4;
  font-size: 12px;
  font-weight: 600;
  white-space: nowrap;
}

.access-table td {
  height: 52px;
  padding: 8px 12px;
  color: #475569;
  border-bottom: 1px solid #f1f5f9;
  font-size: 13px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.access-table tbody tr:last-child td {
  border-bottom: 0;
}

.access-table tbody tr:hover {
  background: #f8fcfb;
}

.datetime-cell {
  min-width: 160px;
  font-variant-numeric: tabular-nums;
}

.path-cell {
  min-width: 180px;
  font-weight: 500;
}

.title-cell {
  min-width: 150px;
}

.referrer-cell {
  min-width: 130px;
}

.device-cell {
  min-width: 140px;
}

.os-cell {
  min-width: 110px;
}

.location-cell {
  min-width: 150px;
}

.access-pagination {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-top: 18px;
}

.pagination-info {
  color: #94a3b8;
  font-size: 12px;
}

.pagination-controls {
  display: flex;
  align-items: center;
  gap: 12px;
}

.pagination-controls button {
  padding: 7px 12px;
  color: #475569;
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 6px;
  font-size: 12px;
  cursor: pointer;
}

.pagination-controls button:hover:not(:disabled) {
  color: #0f9488;
  border-color: #14b8a6;
}

.pagination-controls button:disabled {
  color: #cbd5e1;
  background: #f8fafc;
  cursor: not-allowed;
}

.pagination-current {
  color: #475569;
  font-size: 12px;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
</style>
