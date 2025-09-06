/**
 * HTTP请求输入过滤拦截器
 * 自动过滤HTTP请求数据，防止富文本输入攻击和XSS攻击
 */

import { filterInput, filterRichText, filterStrict } from './inputFilter'
import { isInputSafe } from './inputFilterInterceptor'

/**
 * HTTP请求过滤配置
 */
const HTTP_FILTER_CONFIG = {
  // 是否启用请求过滤
  enabled: true,

  // 过滤的请求方法
  methods: ['POST', 'PUT', 'PATCH'],

  // 不过滤的URL模式
  excludeUrls: [
    /\/upload\//,
    /\/file\//,
    /\/image\//,
    /\/download\//,
    /\/export\//,
    /\/import\//
  ],

  // 不过滤的请求头
  excludeHeaders: [
    'authorization',
    'content-type',
    'content-length',
    'accept',
    'user-agent'
  ],

  // 字段过滤配置
  fieldConfig: {
    // 严格过滤的字段
    strict: [
      'username', 'name', 'title', 'code', 'number', 'id', 'phone', 'mobile',
      'email', 'address', 'remark', 'note', 'description', 'memo'
    ],

    // 富文本过滤的字段
    rich: [
      'content', 'body', 'text', 'message', 'comment', 'reply', 'detail',
      'summary', 'introduction', 'instruction', 'help'
    ],

    // 基础过滤的字段
    basic: [
      'search', 'keyword', 'query', 'filter', 'sort', 'order', 'status',
      'type', 'category', 'tag', 'label', 'value', 'data'
    ]
  },

  // 过滤选项
  filterOptions: {
    basic: {
      maxLength: 200,
      removeHtmlTags: true,
      removeDangerousPatterns: true,
      removeHtmlEntities: true
    },
    rich: {
      maxLength: 5000,
      allowedTags: ['p', 'br', 'b', 'i', 'u', 'strong', 'em', 'span'],
      removeAttributes: true
    },
    strict: {
      maxLength: 200,
      removeSpecialChars: false,
      allowedChars: /[\u4e00-\u9fa5a-zA-Z0-9\s\-_.,!?@#$%^&*()+=[\]{}|\\:";'<>/]/
    }
  },

  // 日志配置
  logging: {
    enabled: true,
    logFiltered: true,
    logDangerous: true,
    logLevel: 'warn' // 'info', 'warn', 'error'
  }
}

/**
 * HTTP请求过滤拦截器类
 */
class HttpRequestFilterInterceptor {
  constructor(config = {}) {
    this.config = { ...HTTP_FILTER_CONFIG, ...config }
    this.filterStats = {
      totalRequests: 0,
      filteredRequests: 0,
      dangerousRequests: 0,
      lastFiltered: null
    }
  }

  /**
   * 请求拦截器
   */
  requestInterceptor(config) {
    if (!this.config.enabled) {
      return config
    }

    this.filterStats.totalRequests++

    // 检查是否需要过滤
    if (!this.shouldFilterRequest(config)) {
      return config
    }

    try {
      // 过滤请求数据
      const filteredConfig = this.filterRequestConfig(config)

      if (filteredConfig !== config) {
        this.filterStats.filteredRequests++
        this.filterStats.lastFiltered = {
          url: config.url,
          method: config.method,
          timestamp: new Date().toISOString()
        }

        if (this.config.logging.enabled && this.config.logging.logFiltered) {
          this.logFiltering(config, filteredConfig)
        }
      }

      return filteredConfig
    } catch (error) {
      this.logError('请求过滤失败', error, config)
      return config
    }
  }

  /**
   * 响应拦截器
   */
  responseInterceptor(response) {
    // 这里可以添加响应数据的过滤逻辑
    return response
  }

  /**
   * 错误拦截器
   */
  errorInterceptor(error) {
    // 这里可以添加错误处理逻辑
    return Promise.reject(error)
  }

  /**
   * 检查是否需要过滤请求
   */
  shouldFilterRequest(config) {
    // 检查请求方法
    if (!this.config.methods.includes((config.method && config.method.toUpperCase()) || '')) {
      return false
    }

    // 检查URL是否在排除列表中
    if (this.config.excludeUrls.some(pattern => pattern.test(config.url))) {
      return false
    }

    return true
  }

  /**
   * 过滤请求配置
   */
  filterRequestConfig(config) {
    const filteredConfig = { ...config }

    // 过滤请求数据
    if (config.data) {
      filteredConfig.data = this.filterRequestData(config.data)
    }

    // 过滤请求参数
    if (config.params) {
      filteredConfig.params = this.filterRequestData(config.params)
    }

    // 过滤请求头（可选）
    if (config.headers && this.config.filterHeaders) {
      filteredConfig.headers = this.filterRequestHeaders(config.headers)
    }

    return filteredConfig
  }

  /**
   * 过滤请求数据
   */
  filterRequestData(data) {
    if (!data) return data

    // 如果是字符串，尝试解析为JSON
    if (typeof data === 'string') {
      try {
        const parsedData = JSON.parse(data)
        const filteredData = this.filterObject(parsedData)
        return JSON.stringify(filteredData)
      } catch (error) {
        // 如果不是JSON，直接过滤字符串
        return this.filterString(data)
      }
    }

    // 如果是对象或数组，递归过滤
    if (typeof data === 'object') {
      return this.filterObject(data)
    }

    return data
  }

  /**
   * 过滤对象
   */
  filterObject(obj) {
    if (!obj || typeof obj !== 'object') {
      return obj
    }

    if (Array.isArray(obj)) {
      return obj.map(item => this.filterObject(item))
    }

    const filteredObj = { ...obj }

    Object.keys(filteredObj).forEach(key => {
      const value = filteredObj[key]

      if (typeof value === 'string') {
        // 检查是否包含危险内容
        if (!isInputSafe(value)) {
          this.filterStats.dangerousRequests++
          if (this.config.logging.enabled && this.config.logging.logDangerous) {
            this.logDangerousContent(key, value)
          }
        }

        // 过滤字符串值
        const filterMode = this.getFieldFilterMode(key)
        filteredObj[key] = this.filterString(value, filterMode)
      } else if (typeof value === 'object') {
        // 递归过滤对象
        filteredObj[key] = this.filterObject(value)
      }
    })

    return filteredObj
  }

  /**
   * 过滤字符串
   */
  filterString(str, mode = 'basic') {
    if (!str || typeof str !== 'string') {
      return str
    }

    const options = this.config.filterOptions[mode] || this.config.filterOptions.basic

    switch (mode) {
      case 'strict':
        return filterStrict(str, options)
      case 'rich':
        return filterRichText(str, options)
      case 'basic':
      default:
        return filterInput(str, options)
    }
  }

  /**
   * 过滤请求头
   */
  filterRequestHeaders(headers) {
    if (!headers || typeof headers !== 'object') {
      return headers
    }

    const filteredHeaders = { ...headers }

    Object.keys(filteredHeaders).forEach(key => {
      const lowerKey = key.toLowerCase()

      // 跳过排除的请求头
      if (this.config.excludeHeaders.includes(lowerKey)) {
        return
      }

      const value = filteredHeaders[key]
      if (typeof value === 'string') {
        filteredHeaders[key] = this.filterString(value, 'basic')
      }
    })

    return filteredHeaders
  }

  /**
   * 获取字段过滤模式
   */
  getFieldFilterMode(fieldName) {
    const lowerFieldName = fieldName.toLowerCase()

    // 检查严格过滤字段
    if (this.config.fieldConfig.strict.some(field => lowerFieldName.includes(field))) {
      return 'strict'
    }

    // 检查富文本过滤字段
    if (this.config.fieldConfig.rich.some(field => lowerFieldName.includes(field))) {
      return 'rich'
    }

    // 检查基础过滤字段
    if (this.config.fieldConfig.basic.some(field => lowerFieldName.includes(field))) {
      return 'basic'
    }

    // 默认使用基础过滤
    return 'basic'
  }

  /**
   * 记录过滤日志
   */
  logFiltering(originalConfig, filteredConfig) {
    const logData = {
      url: originalConfig.url,
      method: originalConfig.method,
      originalData: this.sanitizeForLog(originalConfig.data),
      filteredData: this.sanitizeForLog(filteredConfig.data),
      timestamp: new Date().toISOString()
    }

    this.log('请求数据已过滤', logData)
  }

  /**
   * 记录危险内容日志
   */
  logDangerousContent(fieldName, value) {
    const logData = {
      field: fieldName,
      value: this.sanitizeForLog(value),
      timestamp: new Date().toISOString()
    }

    this.log('检测到危险内容', logData)
  }

  /**
   * 记录错误日志
   */
  logError(message, error, config) {
    const logData = {
      message,
      error: error.message,
      url: (config && config.url) || '',
      method: (config && config.method) || '',
      timestamp: new Date().toISOString()
    }

    this.log('请求过滤错误', logData, 'error')
  }

  /**
   * 记录日志
   */
  log(message, data, level = 'info') {
    if (!this.config.logging.enabled) return

    const logLevel = this.config.logging.logLevel
    const shouldLog = this.shouldLog(level, logLevel)

    if (!shouldLog) return

    const logMessage = `[HTTP输入过滤] ${message}`

    switch (level) {
      case 'error':
        console.error(logMessage, data)
        break
      case 'warn':
        console.warn(logMessage, data)
        break
      case 'info':
      default:
        console.info(logMessage, data)
        break
    }
  }

  /**
   * 判断是否应该记录日志
   */
  shouldLog(level, configLevel) {
    const levels = { info: 1, warn: 2, error: 3 }
    return levels[level] >= levels[configLevel]
  }

  /**
   * 清理日志数据（移除敏感信息）
   */
  sanitizeForLog(data) {
    if (!data) return data

    if (typeof data === 'string') {
      return data.length > 200 ? data.substring(0, 200) + '...' : data
    }

    if (typeof data === 'object') {
      const sanitized = { ...data }

      // 移除敏感字段
      const sensitiveFields = ['password', 'token', 'secret', 'key']
      sensitiveFields.forEach(field => {
        if (sanitized[field]) {
          sanitized[field] = '***'
        }
      })

      return sanitized
    }

    return data
  }

  /**
   * 获取过滤统计
   */
  getFilterStats() {
    return { ...this.filterStats }
  }

  /**
   * 清除过滤统计
   */
  clearFilterStats() {
    this.filterStats = {
      totalRequests: 0,
      filteredRequests: 0,
      dangerousRequests: 0,
      lastFiltered: null
    }
  }

  /**
   * 更新配置
   */
  updateConfig(newConfig) {
    this.config = { ...this.config, ...newConfig }
  }

  /**
   * 添加排除URL
   */
  addExcludeUrl(pattern) {
    if (pattern instanceof RegExp) {
      this.config.excludeUrls.push(pattern)
    } else {
      this.config.excludeUrls.push(new RegExp(pattern))
    }
  }

  /**
   * 移除排除URL
   */
  removeExcludeUrl(pattern) {
    this.config.excludeUrls = this.config.excludeUrls.filter(p =>
      p.toString() !== pattern.toString()
    )
  }
}

// 创建全局实例
const globalHttpInterceptor = new HttpRequestFilterInterceptor()

/**
 * 创建Axios拦截器
 */
export function createAxiosInterceptors(axios) {
  // 请求拦截器
  axios.interceptors.request.use(
    (config) => globalHttpInterceptor.requestInterceptor(config),
    (error) => globalHttpInterceptor.errorInterceptor(error)
  )

  // 响应拦截器
  axios.interceptors.response.use(
    (response) => globalHttpInterceptor.responseInterceptor(response),
    (error) => globalHttpInterceptor.errorInterceptor(error)
  )

  return {
    request: globalHttpInterceptor.requestInterceptor.bind(globalHttpInterceptor),
    response: globalHttpInterceptor.responseInterceptor.bind(globalHttpInterceptor),
    error: globalHttpInterceptor.errorInterceptor.bind(globalHttpInterceptor)
  }
}

/**
 * 创建Vue Resource拦截器
 */
export function createVueResourceInterceptors(Vue) {
  if (!Vue.http) return

  // 请求拦截器
  Vue.http.interceptors.push((request, next) => {
    globalHttpInterceptor.requestInterceptor(request)
    next((response) => {
      return globalHttpInterceptor.responseInterceptor(response)
    })
  })
}

/**
 * 便捷方法
 */

/**
 * 过滤请求数据
 */
export const filterHttpRequestData = (data, customConfig = {}) => {
  return globalHttpInterceptor.filterRequestData(data)
}

/**
 * 获取HTTP过滤统计
 */
export const getHttpFilterStats = () => {
  return globalHttpInterceptor.getFilterStats()
}

/**
 * 清除HTTP过滤统计
 */
export const clearHttpFilterStats = () => {
  globalHttpInterceptor.clearFilterStats()
}

/**
 * 更新HTTP过滤配置
 */
export const updateHttpFilterConfig = (config) => {
  globalHttpInterceptor.updateConfig(config)
}

/**
 * 添加排除URL
 */
export const addHttpExcludeUrl = (pattern) => {
  globalHttpInterceptor.addExcludeUrl(pattern)
}

/**
 * 移除排除URL
 */
export const removeHttpExcludeUrl = (pattern) => {
  globalHttpInterceptor.removeExcludeUrl(pattern)
}

// 导出全局拦截器实例
export default globalHttpInterceptor

// 导出配置
export { HTTP_FILTER_CONFIG }

