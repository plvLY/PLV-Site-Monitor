import { apiClient } from './client'
import type {
  AccessRecordsResponse,
  AccessRecordsMeta,
} from '../../types/analytics'

/**
 * 查询指定维度 ID 在指定站点与时间范围内的访问明细记录。
 */
export function getAccessRecords(
  params: {
    site_id: string
    range?: string
    start?: string
    end?: string
    dimension: string
    dimension_key: string
    page?: number
    page_size?: number
    sort_order?: 'asc' | 'desc'
  },
) {
  return apiClient.get<
    AccessRecordsResponse,
    AccessRecordsMeta
  >('/api/analytics/access-records', params)
}
